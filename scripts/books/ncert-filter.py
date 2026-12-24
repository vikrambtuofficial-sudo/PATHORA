import json,re
o=json.load(open('nc.json'));R=[];seen=set();sk=[]
for c,s,t,k,a,b in o:
    g=k[1]
    if s in('Urdu','Punjabi','Santhali','Tamil','Malayalam','Nepali','Kannada','Marathi'):continue
    if s=='Sanskrit':lg='sa'
    elif g=='e':lg='en'
    elif g=='h':lg='hi'
    else:sk.append((c,s,t,k));continue
    if (c,k) in seen:sk.append(('dup',c,t,k));continue
    seen.add((c,k));R.append([c,s,t,k,a,b,lg])
json.dump(R,open('nf.json','w'),ensure_ascii=False);print(len(R))
for r in R:print(*r,sep='|')
print('SKIP',[x for x in sk if x[0]=='dup' or re.search('hindi|english',x[2],re.I) or (x[0]>=9 and x[3][1]!='u')])
