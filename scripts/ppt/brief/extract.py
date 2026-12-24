#!/usr/bin/env python3
"""ppt/pptx की English स्लाइड से जानकारी निकालकर JSON (stdout) देता है। चाहिए: python-pptx"""
import json,os,sys
from concurrent.futures import ProcessPoolExecutor
from pptx import Presentation
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
def one(g,hi=False):
    S=list(Presentation(f"{R}/ppt/pptx/{g['id']}.pptx").slides);S=S[:len(S)//2] if hi else S[len(S)//2:];d=dict(id=g['id'],c=g['c'],n=[],sl=[]);left=[]
    for no,s in enumerate(S):
        tx=[];tab=ch=None;ti=''
        for h in s.shapes:
            if h.has_table if hasattr(h,'has_table') else False:tab=[[c.text.strip() for c in r.cells] for r in h.table.rows]
            elif getattr(h,'has_chart',False) and h.has_chart:
                p=h.chart.plots[0];ch=[[str(c),list(p.series[0].values)[i]] for i,c in enumerate(p.categories)]
            elif h.has_text_frame and h.text_frame.text.strip():
                t=' '.join(h.text_frame.text.split())
                if 'Title' in h.name:ti=t;continue
                x,y,w,H=[round(v/12700) for v in(h.left,h.top,h.width,h.height)];r=h.text_frame.paragraphs[0].runs;tx.append((x,y,w,H,bool(r and r[0].font.bold),t))
        foot=[t for t in tx if t[1]>=500];tx=[t for t in tx if t[1]<500]
        if no==0:
            d['t']=ti;d['src']=next((t[5] for t in foot if t[5].startswith(('Source','स्रोत'))),'')
            up=[t for t in tx if t[1]<380];lo=[t for t in tx if t[1]>=380]
            d['tag']=next((t[5] for t in up if t[1]==50),'');d['s']=next((t[5] for t in up if t[1]>50),'')
            for b in lo:
                if b[4]:d['n'].append([b[5],next((t[5] for t in lo if not t[4] and abs(t[0]-b[0])<9),'')])
            continue
        q=dict(t=ti)
        if tab:q.update(k='t',rows=tab,note=' '.join(t[5] for t in tx))
        elif ch:q.update(k='c',rows=ch,unit=' '.join(t[5] for t in tx if not t[4]),note=' '.join(t[5] for t in tx if t[4]))
        else:
            H=[t for t in tx if t[4]];B=[t for t in tx if not t[4]];rows=[];used=set()
            for b in H:
                r=[b[5]]
                for i,t in enumerate(B):
                    if i in used:continue
                    # सबसे पास वाला heading इसी का है?
                    own=min(H,key=lambda h:(t[1]<h[1]-4)*9999+abs(t[0]-h[0])*3+abs(t[1]-h[1]))
                    if own is b:r.append(t[5]);used.add(i)
                rows.append(r)
            st=[r for r in rows if len(r)>1 or not r[0].isdigit()]   # 1 2 3 4 वाले क़दम
            q.update(k='s' if len(st)<len(rows) else 'v' if any(len(r)!=2 for r in rows) else 'k',rows=st);left+=[(no,B[i][5]) for i in range(len(B)) if i not in used]
        d['sl'].append(q)
    return d,left
if __name__=='__main__':
    G=json.load(open(R+'/ppt/index.json'));hi=sys.argv[1:]==['hi']
    with ProcessPoolExecutor() as x:Z=list(x.map(one,G,[hi]*len(G),chunksize=8))
    for d,l in Z:
        if l or len(d['n'])!=3 or not all(b for a,b in d['n']) or any(not q['rows'] or not q['t'] for q in d['sl']) or not d['src']:print('देखें',d['id'],l,d['n'],[(q['k'],len(q['rows'])) for q in d['sl']],file=sys.stderr)
    json.dump([d for d,_ in Z],sys.stdout,ensure_ascii=False)
