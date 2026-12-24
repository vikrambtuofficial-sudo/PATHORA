import re,json
L=open('tb.html',errors='ignore').read().split('\n');cls=sub=None;T={};out=[]
def flush():
    for i,(t,v) in sorted(T.items()):
        if t and v:
            m=re.match(r'textbook\.php\?(\w+)=(\w+)-(\w+)',v)
            if m:out.append((cls,sub,t.strip(),m[1],m[2],m[3]))
            else:bad.append((cls,sub,t,v))
bad=[]
for l in L:
    s=l.strip()
    if s.startswith('//'):continue
    m=re.search(r'tclass\.value==(\d+)\)\s*&&.*?\.text=="([^"]*)"',s)
    if m:flush();T={};cls=int(m[1]);sub=m[2];continue
    m=re.search(r'tbook\.options\[(\d+)\]\.(text|value)\s*=\s*"([^"]*)"',s)
    if m and cls:
        a=T.setdefault(int(m[1]),[None,None]);a[0 if m[2]=='text' else 1]=m[3]
flush();print(len(out),bad[:5]);json.dump(out,open('nc.json','w'),ensure_ascii=False)
from collections import Counter
for c in range(1,13):print(c,Counter(o[1] for o in out if o[0]==c).most_common(40))
print([o for o in out if o[0]==10 and o[1] in('Mathematics','Science','Hindi','Social Science')])
