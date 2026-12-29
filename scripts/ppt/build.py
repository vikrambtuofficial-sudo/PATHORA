#!/usr/bin/env python3
"""scripts/ppt/src/*.txt से PPT बनाता है: ppt/pptx, ppt/pdf, ppt/s और ppt/index.json.
चलाना: python3 scripts/ppt/build.py [--check] [id ...]     (बिना id: जिनकी PDF अभी नहीं है वे सब)
चाहिए: python-pptx, Pillow, cairosvg, soffice, pdftoppm; ASSETS में Poppins-*.ttf (fonts/) और @phosphor-icons/core

लिखने का तरीका ("|" = अगला खाना, "~" = हिंदी~English; ~ न हो तो दोनों में वही):
  # id section Icon
  T शीर्षक~Title      S एक लाइन~One line      K खोज के शब्द      R स्रोत~Source
  N बड़ा | छोटा        (3 बार)
  t/k/s/v शीर्षक [| table के column]   फिर "- खाना | खाना ..." और table में चाहें तो "! नोट"
  t = table, k = 4-6 card, s = 3-5 क़दम, v = 2-3 column (शीर्षक | बिंदु | बिंदु ...)
"""
import sys,os,re,json,glob,subprocess,tempfile,shutil,io
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE))
ASSETS=os.environ.get('PPT_ASSETS',HERE+'/assets')
CAT={'start':('1F5B3A','FFB41F','10वीं-12वीं के बाद~After 10th and 12th'),'col':('5A2A83','FF9F55','कॉलेज और कोर्स~College and courses'),
 'job':('0B4A4F','FF8A57','सरकारी नौकरी~Government jobs'),'life':('A8371F','FFC95C','जीवन और पढ़ाई~Life and study'),
 'psc':('6B1D3A','F2A71B','सिविल सेवा~Civil services'),'med':('0A6470','FF8F7E','मेडिकल~Medical'),'def':('37431F','F58A3C','सेना और डिफ़ेंस~Defence'),
 'eng':('2337A8','FFC229','इंजीनियरिंग~Engineering'),'new':('1B1B33','B5F23D','नए कोर्स~New-age courses'),
 'car':('0F4C81','FFB84D','करियर कैसे बनाएँ~Career paths'),'work':('4A3B2A','FFB84D','नौकरी की दिक़्क़तें~Problems at work'),
 'biz':('14532D','FACC15','बिज़नेस और खेती~Business and farming')}
bi=lambda s:tuple(x.strip() for x in (s.split('~',1) if '~' in s else (s,s)))
def parse():
    D=[]
    for f in sorted(glob.glob(HERE+'/src/*.txt')):
        d=None
        for no,l in enumerate(open(f,encoding='utf8'),1):
            l=l.rstrip('\n')
            if not l.strip() or l.startswith('//'):continue
            c,r=l[0],l[1:].strip();w=f'{os.path.basename(f)}:{no}'
            cells=[bi(x) for x in r.split('|')]
            if c=='#':
                a=r.split();assert len(a)==3,w;d=dict(id=a[0],cat=a[1],ic=a[2],w=w,n=[],sl=[]);D.append(d);assert a[1] in CAT,w
            elif c in 'TSR':d[c]=bi(r)
            elif c=='K':d['K']=r
            elif c=='N':assert len(cells)==2,w;d['n'].append(cells)
            elif c in 'tksv':d['sl'].append(dict(k=c,t=cells[0],cols=cells[1:],rows=[],note=None))
            elif c=='-':d['sl'][-1]['rows'].append(cells)
            elif c=='!':d['sl'][-1]['note']=bi(r)
            else:raise SystemExit(f'{w}: {l[:40]}')
    ids=set()
    for d in D:
        w=d['w'];assert d['id'] not in ids,(w,d['id'],'दोबारा');ids.add(d['id'])
        assert re.fullmatch('[a-z0-9-]+',d['id']) and all(k in d for k in 'TSKR') and len(d['n'])==3 and len(d['sl'])==3,(w,d['id'],len(d['n']),len(d['sl']))
        assert all(len(t)<=110 for t in d['T']),w
        assert os.path.exists(icon_path(d['ic'])),(w,'icon',d['ic'])
        for s in d['sl']:
            n=len(s['rows']);lo,hi={'t':(2,7),'k':(4,6),'s':(3,5),'v':(2,3)}[s['k']]
            assert lo<=n<=hi,(w,d['id'],s['k'],n)
            for r in s['rows']:
                if s['k']=='t':assert len(r)==len(s['cols'])>=2,(w,d['id'],r)
                elif s['k'] in 'ks':assert len(r)==2,(w,d['id'],r)
                else:assert 2<=len(r)<=5,(w,d['id'],r)
                assert all(x and y for x,y in r),(w,d['id'],r)
            for x in [s['t']]+[c for r in s['rows'] for c in r]:
                assert not re.search('[\u0900-\u097f]',x[1]),(w,d['id'],'English में हिंदी',x)
    return D
def icon_path(n):return ASSETS+'/node_modules/@phosphor-icons/core/assets/duotone/'+re.sub(r'(?<!^)(?=[A-Z])','-',n).lower()+'-duotone.svg'
@lru_cache(None)
def font(sz,b):
    from PIL import ImageFont
    return ImageFont.truetype(f"{ASSETS}/fonts/Poppins-{'Bold' if b else 'Regular'}.ttf",sz*4)
def nlines(t,sz,w,b=False):
    f=font(sz,b);n,cur=1,''
    for x in t.split():
        c=(cur+' '+x).strip()
        if f.getlength(c)/4*1.03>w and cur:n+=1;cur=x
        else:cur=c
        if f.getlength(x)/4>w:n+=9
    return n
def fit(texts,sizes,w,h,b=False,lh=1.32):
    for s in sizes:
        if all(nlines(t,s,w,b)*s*lh<=h for t in texts):return s
    BAD.append((texts,sizes[-1],w,h));return sizes[-1]
BAD=[]
def build(d,out):
    import cairosvg
    from pptx import Presentation
    from pptx.util import Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.shapes import MSO_SHAPE as M
    from pptx.enum.text import PP_ALIGN as A,MSO_ANCHOR as V
    from pptx.oxml.ns import qn
    from lxml import etree
    BAD.clear()
    dk,ac,tag=CAT[d['cat']];tag=bi(tag);mix=lambda c,p:''.join('%02X'%round(int(c[i:i+2],16)*p+255*(1-p)) for i in(0,2,4))
    lt=mix(dk,.12) if d['cat'] not in('life',) else 'FFE6DA'
    def lum(c):return sum(int(c[i:i+2],16)*k for i,k in((0,.3),(2,.59),(4,.11)))
    C=lambda h:RGBColor.from_string(h)
    svg=open(icon_path(d['ic'])).read()
    png=lambda c:io.BytesIO(cairosvg.svg2png(svg.replace('currentColor','#'+c).encode(),output_width=500))
    P=Presentation();P.slide_width=Pt(960);P.slide_height=Pt(540);LAY=P.slide_layouts[5]
    P.core_properties.title=d['T'][0];P.core_properties.author='ConsultBaat'
    for l in(0,1):
        g=lambda x:x[l]
        for i in range(4):
            S=P.slides.add_slide(LAY)
            def style(tf,t,sz,col,b=False,al=None,an=V.TOP):
                tf.word_wrap=True;tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0;tf.vertical_anchor=an
                p=tf.paragraphs[0];p.alignment=al or A.LEFT;p.line_spacing=1.0 if sz>=20 else 1.05
                r=p.add_run();r.text=t;r.font.size=Pt(sz);r.font.bold=b;r.font.name='Poppins';r.font.color.rgb=C(col)
                rp=r._r.get_or_add_rPr();rp.set('lang','hi-IN' if l==0 else 'en-IN')
                for k in('a:ea','a:cs'):
                    e=etree.SubElement(rp,qn(k));e.set('typeface','Poppins')
            def text(x,y,w,h,t,sz,col,b=False,al=None,an=V.TOP):style(S.shapes.add_textbox(Pt(x),Pt(y),Pt(w),Pt(h)).text_frame,t,sz,col,b,al,an)
            def shape(k,x,y,w,h,col,r=None):
                s=S.shapes.add_shape(k,Pt(x),Pt(y),Pt(w),Pt(h));s.fill.solid();s.fill.fore_color.rgb=C(col);s.line.fill.background();s.shadow.inherit=False
                if r is not None:s.adjustments[0]=min(.5,r/min(w,h))
                return s
            def title(t,x,y,w,h,sz,col,an):
                p=S.shapes.title;p.left,p.top,p.width,p.height=Pt(x),Pt(y),Pt(w),Pt(h);style(p.text_frame,t,sz,col,True,None,an)
            q=d['sl'][i-1] if i else None;dark=bool(i) and q['k']=='s'
            bgc=lt if i==0 else dk if dark else 'FFFFFF';S.background.fill.solid();S.background.fill.fore_color.rgb=C(bgc)
            foot='FFFFFF' if dark else '55585A'
            RR=M.ROUNDED_RECTANGLE;O=M.OVAL
            if i==0:
                shape(RR,619,40,403,342,dk,28);S.shapes.add_picture(png(ac),Pt(680),Pt(72),Pt(252),Pt(252));shape(O,572,281,108,108,ac)
                for a in range(3):
                    for b in range(5):shape(O,857+b*14.3,328+a*14.3,4,4,ac)
                tw=font(13,True).getlength(g(tag))/4+30;shape(RR,50,50,tw,32,dk,16);text(50,50,tw,32,g(tag),13,'FFFFFF',True,A.CENTER,V.MIDDLE)
                sz=fit([g(d['T'])],(46,42,38,34,30,27),500,168,True,1.28);title(g(d['T']),50,98,512,172,sz,dk,V.TOP)
                text(50,276,500,62,g(d['S']),fit([g(d['S'])],(20,18,16),495,56),dk)
                ns=fit([g(a) for a,_ in d['n']],(29,26,23,20,18),229,42,True);ss=fit([g(b) for _,b in d['n']],(15,14,13),229,42)
                for j,(a,b) in enumerate(d['n']):
                    x=50+j*293.5;shape(RR,x,385,272,108,'FFFFFF',16);text(x+22,397,229,44,g(a),ns,dk,True,None,V.MIDDLE);text(x+22,445,229,43,g(b),ss,'33373A')
            else:
                title(g(q['t']),50,36,763 if not dark else 857,76,fit([g(q['t'])],(32,29,26,23),755,72,True),'FFFFFF' if dark else dk,V.MIDDLE)
                if not dark:shape(O,846,-72,209,209,lt);S.shapes.add_picture(png(dk),Pt(871),Pt(22),Pt(61),Pt(61))
                R=[[g(c) for c in r] for r in q['rows']];n=len(R)
                if q['k']=='t':
                    H=[g(c) for c in q['cols']];nc=len(H);top=126;note=g(q['note']) if q['note'] else None;bot=456 if note else 490
                    need=[max(max(font(17,j==0).getlength(r[j])/4 for r in R),font(16,True).getlength(H[j])/4)+34 for j in range(nc)]
                    need=[min(x,430) for x in need];W=[859*x/sum(need) for x in need];hh=46;rh=min(72,(bot-top-hh)/n)
                    sz=next((s for s in(19,18,17,16,15,14,13) if all(nlines(r[j],s,W[j]-28,j==0)*s*1.25<=rh-6 for r in R for j in range(nc))),None)
                    if not sz:BAD.append((d['id'],'table'));sz=13
                    shape(RR,50,top,859,hh+6,dk,12);x=50
                    hs=fit(H,(17,16,15,14,13),min(W)-20,hh-4,True) if nc>3 else 17
                    tb=S.shapes.add_table(n+1,nc,Pt(50),Pt(top),Pt(859),Pt(hh+rh*n)).table
                    pr=tb._tbl.tblPr
                    for k in('firstRow','bandRow'):pr.set(k,'0')
                    sid=pr.find(qn('a:tableStyleId'))
                    if sid is not None:sid.text='{2D5ABB26-0587-4C30-8999-92F81FD0307C}'
                    for j in range(nc):tb.columns[j].width=Pt(W[j])
                    tb.rows[0].height=Pt(hh)
                    for a in range(n+1):
                        if a:tb.rows[a].height=Pt(rh)
                        for j in range(nc):
                            c=tb.cell(a,j);c.margin_left=c.margin_right=Pt(14);c.margin_top=c.margin_bottom=Pt(2);c.vertical_anchor=V.MIDDLE
                            tf=c.text_frame;t=R[a-1][j] if a else H[j];p=tf.paragraphs[0];tf.word_wrap=True;r=p.add_run();r.text=t
                            r.font.size=Pt(sz if a else hs);r.font.bold=(j==0 or a==0);r.font.name='Poppins';r.font.color.rgb=C('FFFFFF' if a==0 else dk if j==0 else '24282B')
                            rp=r._r.get_or_add_rPr();rp.set('lang','hi-IN' if l==0 else 'en-IN')
                            for k in('a:ea','a:cs'):etree.SubElement(rp,qn(k)).set('typeface','Poppins')
                            if a==0:c.fill.background()
                            else:c.fill.solid();c.fill.fore_color.rgb=C(lt if a%2==0 else 'FFFFFF')
                    if note:text(50,462,859,36,note,fit([note],(16,15,14,13),850,36),dk,True,None,V.MIDDLE)
                elif q['k']=='k':
                    nc=3 if n>4 else 2;rows=2;cw=(859-22*(nc-1))/nc;ch=172;iw=cw-44
                    hs=fit([r[0] for r in R],(21,19,18,17,16),iw-34,48,True);bs=fit([r[1] for r in R],(21,20,19,18,17,16,15,14,13),iw,88)
                    for j,r in enumerate(R):
                        x=50+(j%nc)*(cw+22);y=122+(j//nc)*(ch+18)
                        hot=j==0;shape(RR,x,y,cw,ch,dk if hot else lt,16)
                        shape(O,x+22,y+27,20,20,ac);text(x+52,y+14,iw-30,48,r[0],hs,'FFFFFF' if hot else dk,True,None,V.MIDDLE)
                        text(x+22,y+70,iw,92,r[1],bs,'FFFFFF' if hot else '24282B')
                elif q['k']=='v':
                    cw=(859-22*(n-1))/n;cols=[(dk,'FFFFFF','FFFFFF',ac),(lt,dk,'24282B',dk),(ac,dk if lum(ac)>120 else 'FFFFFF','24282B',dk)]
                    if n==2:cols=[cols[0],cols[1]]
                    iw=cw-74;hs=fit([r[0] for r in R],(23,21,19,17),cw-52,64,True)
                    mx=max(len(r)-1 for r in R)
                    for bs in(21,20,19,18,17,16,15,14):
                        if all(sum(nlines(t,bs,iw)*bs*1.3+13 for t in r[1:])<=246 for r in R):break
                    else:BAD.append((d['id'],'v'))
                    for j,r in enumerate(R):
                        x=50+j*(cw+22);bg,hc,tc,dc=cols[j];shape(RR,x,122,cw,352,bg,18);text(x+26,138,cw-52,66,r[0],hs,hc,True,None,V.MIDDLE);y=218
                        for t in r[1:]:
                            h=nlines(t,bs,iw)*bs*1.3;shape(O,x+26,y+bs*.42,11,11,dc);text(x+50,y,iw+4,h,t,bs,tc);y+=h+13
                else:
                    gap=18;cw=(859-gap*(n-1))/n;iw=cw-34;hs=fit([r[0] for r in R],(20,19,18,17,16,15,14),iw,54,True);bs=fit([r[1] for r in R],(19,18,17,16,15,14,13),iw,128)
                    cx=[50+j*(cw+gap)+cw/2 for j in range(n)];shape(M.RECTANGLE,cx[0],194,cx[-1]-cx[0],4,ac)
                    for j,r in enumerate(R):
                        shape(O,cx[j]-32,164,65,65,ac);text(cx[j]-32,164,65,65,str(j+1),26,dk,True,A.CENTER,V.MIDDLE)
                        x=50+j*(cw+gap);shape(RR,x,251,cw,222,'FFFFFF' if j%2==0 else lt,14);text(x+17,264,iw,56,r[0],hs,dk,True,None,V.MIDDLE);text(x+17,328,iw,136,r[1],bs,'24282B')
            src=(('स्रोत: %s · सामान्य जानकारी, आख़िरी नियम official website पर देखें' if l==0 else 'Source: %s · General guidance, check the official website for current rules')%g(d['R']))
            text(50,505,734,18,src,10,foot);text(799,505,112,18,f'ConsultBaat   {i+1}/4',10,foot if dark else dk,True,A.RIGHT)
    P.save(out+'/'+d['id']+'.pptx');return [(d['id'],b) for b in BAD]
def chunk(a):
    ds,W=a;from PIL import Image
    t=tempfile.mkdtemp(dir=W);bad=[]
    for d in ds:bad+=build(d,t)
    subprocess.run(['soffice','--headless',f'-env:UserInstallation=file://{t}/prof','--convert-to','pdf','--outdir',t]+[f"{t}/{d['id']}.pptx" for d in ds],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for d in ds:
        i=d['id'];subprocess.run(['pdftoppm','-scale-to-x','1000','-scale-to-y','-1','-png',f'{t}/{i}.pdf',f'{t}/{i}'],check=True)
        P=sorted(glob.glob(f'{t}/{i}-*.png'));P=[p for p in P if re.fullmatch(re.escape(i)+r'-\d+\.png',os.path.basename(p))];assert len(P)==8,(i,len(P))
        for n,p in enumerate(P):
            im=Image.open(p).convert('RGB');im.save(f'{ROOT}/ppt/s/{i}-{n+1}.webp',quality=70,method=4)
            if n in(0,4):im.resize((320,180),Image.LANCZOS).save(f'{ROOT}/ppt/s/{i}-t{n//4}.webp',quality=70)
        shutil.copy(f'{t}/{i}.pptx',f'{ROOT}/ppt/pptx/');shutil.copy(f'{t}/{i}.pdf',f'{ROOT}/ppt/pdf/')
    shutil.rmtree(t);return bad
def index(D):
    p=ROOT+'/ppt/index.json';new={d['id'] for d in D};old=[g for g in json.load(open(p,encoding='utf8')) if g['id'] not in new]
    for d in D:
        w=' '.join(x for s in d['sl'] for c in [s['t']]+[c for r in s['rows'] for c in r] for x in c).lower()
        old.append(dict(id=d['id'],c=d['cat'],t=list(d['T'])[::-1],s=list(d['S'])[::-1],k=d['K'],b=' '.join(dict.fromkeys(w.split()))))
    json.dump(old,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print('index',len(old))
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='--check'];D=parse();print('src',len(D))
    if '--check' in sys.argv:sys.exit()
    T=[d for d in D if d['id'] in a] if a else [d for d in D if not os.path.exists(f"{ROOT}/ppt/pdf/{d['id']}.pdf")]
    W=tempfile.mkdtemp();ch=[(T[i:i+8],W) for i in range(0,len(T),8)]
    with ProcessPoolExecutor(4) as ex:
        for b in ex.map(chunk,ch):
            for x in b:print('तंग जगह:',str(x)[:230])
    shutil.rmtree(W);index([d for d in D if os.path.exists(f"{ROOT}/ppt/pdf/{d['id']}.pdf")]);print('बनीं',len(T))
