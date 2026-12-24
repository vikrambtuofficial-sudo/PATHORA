"""scripts/tests/*.txt से tests-data.js बनाता है। repo के root से चलाएँ: python3 scripts/tests/build.py"""
import json,re,sys
ids={x['id'] for x in json.load(open('ppt/index.json'))};T=[];t=None;q=None;bad=[];BY={}
sp=lambda s:[x.strip() for x in s.split('|')]
for f in('scripts/tests/1-paths.txt','scripts/tests/2-checks.txt','scripts/tests/3-more.txt','scripts/tests/4-new.txt'):
  for n,l in enumerate(open(f),1):
    l=l.strip()
    if not l:continue
    k,r=l[0],l[1:].strip();p=sp(r)
    if k=='#':
      a=p[0].split()
      if len(a)==1:t=BY[a[0]];continue  # 3-more.txt: उसी टेस्ट में और सवाल
      t={'id':a[0],'c':a[1],'k':a[2],'e':a[3],'t':p[1:3],'w':p[3],'a':[],'q':[]};T.append(t);BY[a[0]]=t
    elif k=='>':
      g=p[4].split();bad+=[(f,n,x) for x in g if x not in ids];t['a'].append([p[0:2],p[2:4],[x for x in g if x in ids]])
    elif k=='?':q=[p,[]];t['q'].append(q);assert len(p)==2,(f,n)
    elif k=='-':q[1].append(p);assert len(p)==2,(f,n)
    elif k in'=!':
      m=re.match(r'(\d) (.*)',p[0]);t['q'].append([[m[2],p[1]],int(m[1])-1]+([1] if k=='!' else []));assert len(p)==2,(f,n)
    else:raise Exception((f,n,l))
for t in T:
  if t['k']=='c':assert len(t['a'])==4 and all(len(q[1])==4 for q in t['q']) and len(t['q'])==10,t['id']
  else:assert len(t['a'])==3 and len(t['q'])==12 and {q[1] for q in t['q']}=={0,1,2},t['id']
assert len({t['id'] for t in T})==len(T)==57,len(T)
print('ppt ids not found:',bad)
open('tests-data.js','w').write('// 57 टेस्ट (scripts/tests/*.txt से, python3 scripts/tests/build.py)\nexport const TESTS=[\n'+',\n'.join(json.dumps(t,ensure_ascii=False,separators=(',',':')) for t in T)+'\n];\n')
# रिपोर्ट के लिए विषय की ठोस जानकारी (PDF वाली adv फ़ाइलों से): पद-वेतन / प्लान / आँकड़े, बड़ी ग़लती, पेरेंट्स का सवाल
import glob
use={x for t in T for a in t['a'] for x in a[2]};A={};c=None
two=lambda s:(lambda a:[a[-1].strip(),a[0].strip()])(s.split('~'))  # [en, hi]
for f in sorted(glob.glob('scripts/ppt/brief/adv/*.txt')):
  for l in open(f):
    l=l.strip()
    if not l or l.startswith('//'):continue
    k,p=l[0],[x.strip() for x in l[2:].split('|')]
    if k=='#':c=A.setdefault(p[0],{'q':[]})
    elif k=='L':c['k']=p[0];c['l']=[[y.partition('=')[::2] for y in two(x)] for x in p[1:]]
    elif k=='Q':c['q'].append([two(x) for x in p])
    elif k=='X':c['x']=two(p[0])
TT={x['id']:x['t'] for x in json.load(open('ppt/index.json'))}
A={k:{**v,'t':TT[k]} for k,v in A.items() if k in use};assert not use-set(A),use-set(A)
open('tests-adv.js','w').write('// टेस्ट रिपोर्ट की विषय-जानकारी (python3 scripts/tests/build.py से बनती है)\nexport const TADV='+json.dumps(A,ensure_ascii=False,separators=(',',':'))+';\n')
