import json,re,html,sys
from en import CSS,cover
d=json.load(open('hi.json'))['P']
B=[('गो-दान.djvu','godan','गोदान','मुंशी प्रेमचंद'),('निर्मला.djvu','nirmala','निर्मला','मुंशी प्रेमचंद'),('कर्मभूमि.pdf','karmabhumi','कर्मभूमि','मुंशी प्रेमचंद'),('सप्तसरोज.djvu','saptsaroj','सप्तसरोज (सात कहानियाँ)','मुंशी प्रेमचंद'),('आकाश -दीप -जयशंकर प्रसाद .pdf','akashdeep','आकाश-दीप (कहानियाँ)','जयशंकर प्रसाद'),('प्रेम-द्वादशी.djvu','prem-dwadashi','प्रेम-द्वादशी (बारह कहानियाँ)','मुंशी प्रेमचंद')]
def tpl(m):
    a=m[1].split('|');n=a[0].strip().lower();pos=[x for x in a[1:] if not re.match(r'\s*[\w ]+=',x)] ;arg=pos[-1] if pos else (a[-1].split('=',1)[-1] if len(a)>1 and re.match(r'\s*1=',a[-1]) else '')
    if re.fullmatch(r'x*-?larger|larger|x*-?larger ?',n):return '\x02'+arg
    if n in('c','center','block center'):return '\n\n\x03'+arg+'\n\n'
    if n in('right','left'):return '\n\n'+(pos[0] if pos else '')+'\n\n'
    if n in('sic','hws','hwe'):return pos[0] if pos else ''
    if n=='border':return pos[0] if pos else ''
    if n in('smaller','small','bold','xx-smaller','x-smaller'):return arg
    return ''
for k,f,t,a in B:
    out='';p=d[k]
    for i in sorted((int(x) for x in p if x.isdigit())):
        x=p[str(i)]
        if 'level="0"' in x:continue
        x=re.sub(r'<noinclude>.*?</noinclude>','',x,flags=re.S).replace('\ufeff','')
        x=re.sub(r'<br\s*/?>\s*','\n' ,x.strip() if not re.match(r'\s*<br',x) else re.sub(r'^\s*<br\s*/?>','',x))
        x=x.strip()
        if not x:continue
        out+=(' ' if out and not re.match(r'\{\{ ?(gap|dhr|c\||center|xx)|<center|<poem',x,re.I) else '\n\n')+x
    s=out
    s=re.sub(r'<poem>(.*?)</poem>',lambda m:'\n\n'+m[1].strip().replace('\n','\x04')+'\n\n',s,flags=re.S)
    s=re.sub(r'\{\{\s*g[ap]{1,2}p?\s*(\|[^{}]*)?(\}\}|\]|@\)\)|(?=[^\s}|a-z]))','\n\n',s,flags=re.I)
    s=re.sub(r'\[\[(?:चित्र|File|Image|श्रेणी|Category)[^\]]*\]\]','',s);s=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',s)
    s=re.sub(r"<ref[^>/]*>(.*?)</ref>",r' [\1]',s,flags=re.S)
    s=re.sub(r'<center>|</center>','\n\n',re.sub(r'<center>(.*?)</center>',r'\n\n'+'\x03'+r'\1\n\n',s,flags=re.S))
    s=re.sub(r"''+",'',s)
    for _ in range(8):
        n=re.sub(r'\{\{((?:(?!\{\{|\}\}).)*)\}\}',tpl,s,flags=re.S)
        if n==s:break
        s=n
    s=re.sub(r'\{\|.*?\n\|\}','',s,flags=re.S);s=re.sub(r'<[^>]{0,200}>','',s)
    left=len(re.findall(r'\{\{|\}\}|\[\[|\]\]',s));s=re.sub(r'\{\{\s*[\w ]*\|?|\}\}|\[\[|\]\]','',s)
    ps=[];
    for q in re.split(r'\n\s*\n',s):
        big='\x02' in q or bool(re.match(r'\s*=+.*=+\s*$',q));cen='\x03' in q;q=re.sub(r'[ \t\n]+',' ',q.replace('\x02','').replace('\x03','')).strip().strip('= ').strip()
        if not q or re.fullmatch(r'[\W_]*',q) and not cen:continue
        q=html.escape(q).replace('\x04','<br>')
        ps.append(f'<h2>{q}</h2>' if big and len(q)<60 else f'<p style="text-align:center">{q}</p>' if cen else f'<p>{q}</p>')
    b='\n'.join(ps)
    b=b.replace('{Gapहोरी','होरी').replace('Thrce checrs','Three cheers').replace('निर्मलापहला परिच्छेद','पहला परिच्छेद')
    cut={'godan':'<p>होरीराम ने','saptsaroj':'<h2>बड़े घरकी बेटी','prem-dwadashi':'<p style="text-align:center">भूमिका','akashdeep':'<h2>आकाश-दीप','karmabhumi':'<h2>निवेदन','nirmala':'परिच्छेद'}[f]
    i=b.rfind(cut) if f=='akashdeep' else b.rfind('<',0,b.index(cut)) if f=='nirmala' else b.index(cut);assert i<9000,(f,i);b=b[i:]
    b=re.sub(r'<p style="text-align:center">([०-९( )]{1,8})</p>',r'<h2 style="text-align:center">\1</h2>',b)
    b,nx=re.subn(r'([\u0900-\u0963,])</p>\n<h2 style[^>]*>[०-९]+</h2>\n<p>',r'\1 ',b);print('joined',nx)
    open(f'out/{f}.html','w').write(f'<!doctype html><html lang="hi"><meta charset="utf-8"><title>{t}</title><style>{CSS}body{{font-size:13pt;line-height:1.75}}</style><body>'+cover(t,a,'पूरी किताब। Copyright मुक्त (public domain)।<br>पाठ: हिंदी विकिस्रोत के स्वयंसेवक')+b)
    print(f,len(b),'leftover',left,'latin',re.findall(r'[A-Za-z]{3,}',re.sub('<[^>]*>','',b))[:12],[re.sub('<.*?>','',x) for x in ps if x[:3]=='<h2'][:14])
