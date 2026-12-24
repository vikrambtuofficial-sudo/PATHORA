import json,ssl,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
C=ssl.create_default_context(cafile='../ca/b.pem');R=json.load(open('nf.json'))
def h(u):
    for i in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,method='HEAD',headers={'User-Agent':'book-reader/1.0'}),timeout=20,context=C)
            t=r.headers.get('content-type') or '';return int(r.headers.get('content-length') or 1) if 'html' not in t else 0
        except urllib.error.HTTPError as e:return -e.code
        except Exception as e:er=e;time.sleep(1.5)
    return 'ERR '+str(er)[:50]
def one(r):
    k,b=r[3],r[5];U='https://ncert.nic.in/textbook/pdf/'
    n=int(b) if b.isdigit() else 0
    return k,[h(U+k+'%02d.pdf'%1),h(U+k+'%02d.pdf'%n) if n else None,h(U+k+'%02d.pdf'%(n+1)),h(U+k+'ps.pdf'),h(U+k+'dd.zip')]
t=time.time()
with ThreadPoolExecutor(8) as x:V=dict(x.map(one,R))
json.dump(V,open('nv.json','w'));ok=lambda v:isinstance(v,int) and v>1000
print(round(time.time()-t),'s','ch1',sum(ok(v[0]) for v in V.values()),'last',sum(ok(v[1]) for v in V.values()),'extra',[(k) for k,v in V.items() if ok(v[2])],'ps',sum(ok(v[3]) for v in V.values()),'zip',sum(ok(v[4]) for v in V.values()))
print('bad',{k:v for k,v in V.items() if not(ok(v[0]) and ok(v[1]))});print('zip GB',sum(v[4] for v in V.values() if ok(v[4]))/1e9)
