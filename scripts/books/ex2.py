import re,json,html,subprocess
K=['मानसिक शक्ति.djvu','हिन्दुस्थानी शिष्टाचार.djvu','जमसेदजी नसरवानजी ताता का जीवन चरित्र.djvu','कलम, तलवार और त्याग.pdf','बेकन-विचाररत्नावली.djvu','महात्मा शेख़सादी.djvu','विदेशी विद्वान.djvu','चिंतामणि.pdf','मानसरोवर १.pdf','ग़बन.pdf','सेवासदन.djvu','विवेकानंद ग्रंथावली.djvu','Vivekananda - Jnana Yoga, Hindi.djvu','Hind swaraj- MK Gandhi - in Hindi.pdf','अहिल्याबाई होलकर.djvu','राबिन्सन-क्रूसो.djvu']
P={k:{} for k in K};main={};w=buf=None
f=subprocess.Popen(['bzcat','dump.bz2'],stdout=subprocess.PIPE).stdout
def put():
  x=html.unescape(''.join(buf).split('</text>')[0])
  if w[0]=='p':P[w[1]][w[2]]=x
  else:main[w[1]]=x
for l in f:
  if b'<title>' in l:
    t=html.unescape(l.decode().split('<title>')[1].split('</title>')[0]);w=None;buf=None
    m=re.match(r'(?:पृष्ठ|Page):(.+)/(\S+)$',t)
    if m and m[1] in P:w=('p',m[1],m[2].translate(str.maketrans('०१२३४५६७८९','0123456789')))
    elif t.startswith('विषयसूची:') and t[9:].lstrip(':') in P:w=('m',t)
  elif w and buf is None and b'<text' in l:
    l=l.decode();buf=[l.split('>',1)[1]]
    if '</text>' in l:put();w=buf=None
  elif buf is not None:
    l=l.decode();buf.append(l)
    if '</text>' in l:put();w=buf=None
json.dump({'P':P,'m':main},open('hi.json','w'),ensure_ascii=False)
for k in K:
  print('##',k,len(P[k]))
  for t,x in main.items():
    if t.endswith(k):print(' '.join(a for a in x.split('\n') if re.match(r'\|\s*(Author|Translator|Editor|Year|Publisher|Title|लेखक|अनुवादक)',a,re.I))[:400])
