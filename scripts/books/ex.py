import bz2,re,json,html
K=['मानसरोवर १.pdf','मानसरोवर २.pdf','निर्मला.djvu','गो-दान.djvu','सप्तसरोज.djvu','कर्मभूमि.pdf','आकाश -दीप -जयशंकर प्रसाद .pdf','प्रेम-द्वादशी.djvu']
M=('मानसरोवर १','मानसरोवर २','निर्मला','गो-दान','सप्तसरोज','कर्मभूमि','आकाश-दीप','प्रेम-द्वादशी')
want=None;P={k:{} for k in K};main={};t=None;buf=None
with bz2.open('dump.bz2','rt',encoding='utf8') as f:
  for l in f:
    if '<title>' in l:
        t=html.unescape(l.split('<title>')[1].split('</title>')[0]);want=None
        m=re.match(r'(?:पृष्ठ|Page):(.+)/(\S+)$',t)
        if m and m[1] in P:want=('p',m[1],int(m[2]) if m[2].isdigit() else m[2])
        elif t.split('/')[0] in M or (t.startswith('विषयसूची:') and t[9:].lstrip(':') in P):want=('m',t)
    elif want and '<text' in l:
        buf=[l.split('>',1)[1]]
        if '</text>' in l or '/>' in l.split('>')[0]+'>':
            x=''.join(buf).split('</text>')[0];(P[want[1]].__setitem__(want[2],html.unescape(x)) if want[0]=='p' else main.__setitem__(want[1],html.unescape(x)));buf=None;want=None
    elif buf is not None and want:
        buf.append(l)
        if '</text>' in l:
            x=html.unescape(''.join(buf).split('</text>')[0]);(P[want[1]].__setitem__(want[2],x) if want[0]=='p' else main.__setitem__(want[1],x));buf=None;want=None
json.dump({'P':P,'m':main},open('hi.json','w'),ensure_ascii=False)
for k in P:print(k,len(P[k]),sum(map(len,P[k].values())))
print(len(main))
