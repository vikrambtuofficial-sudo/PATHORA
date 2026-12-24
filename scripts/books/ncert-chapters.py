import json,sys
src=open('nv.py').read().split('def one')[0];exec(src)
V=json.load(open('nv.json'));ok=lambda v:isinstance(v,int) and v>1000
B=[(r[3],int(r[5])) for r in R if ok(V[r[3]][0])];part=int(sys.argv[1])
U='https://ncert.nic.in/textbook/pdf/'
odd={k for k,n in B if not ok(V[k][1]) or ok(V[k][2])}
J=[(k,i) for k,n in B for i in range(1,(n+4 if k in odd else n)+1)];J=J[part::4]
with ThreadPoolExecutor(4) as x:G=list(x.map(lambda j:h(U+'%s%02d.pdf'%j),J))
json.dump([[k,i,v] for (k,i),v in zip(J,G)],open(f'nw{part}.json','w'));print(part,len(J),flush=True)
