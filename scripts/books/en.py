import re,html
from html.parser import HTMLParser
B={'2518':('hungry-stones','The Hungry Stones and Other Stories','Rabindranath Tagore'),'7164':('gitanjali','Gitanjali','Rabindranath Tagore'),'4507':('as-a-man-thinketh','As a Man Thinketh','James Allen'),'20203':('franklin','Autobiography of Benjamin Franklin','Benjamin Franklin'),'2376':('up-from-slavery','Up from Slavery','Booker T. Washington'),'21':('aesop',"Three Hundred Aesop's Fables",'Aesop, translated by George Fyler Townsend'),'7128':('indian-fairy-tales','Indian Fairy Tales','Joseph Jacobs')}
CSS='@page{size:148mm 210mm;margin:16mm 14mm 18mm}body{font:12.5pt/1.55 "Noto Serif Devanagari","Noto Sans Devanagari",Georgia,serif;color:#111;max-width:none;margin:0}h1.t{font-size:26pt;margin:60mm 0 6mm;text-align:center;line-height:1.25}.a,.s{text-align:center}.cv{page-break-after:always}h1,h2,h3{line-height:1.3;page-break-after:avoid}h2{font-size:17pt;margin:1.6em 0 .6em}img,.pagenum,.pageno,style,script{display:none}a{color:inherit;text-decoration:none}pre{white-space:pre-wrap;font:inherit}'
def cover(t,a,s):return f'<div class="cv"><h1 class="t">{html.escape(t)}</h1><p class="a">{html.escape(a)}</p><p class="s" style="margin-top:60mm;font-size:9.5pt">{s}</p></div>'
if __name__=='__main__':
  import os
  os.makedirs('out',exist_ok=True)
  for n,(f,t,a) in B.items():
    s=open(f'pg{n}.html').read()
    s=re.sub(r'<(style|script)\b.*?</\1>','',s,flags=re.S)
    i=s.find('id="pg-start-separator"');i=s.index('</div>',i)+6
    j=s.index('id="pg-end-separator"');j=s.rfind('<div',0,j)
    k=s.rfind('id="pg-footer"',0,j);
    if k>0:j=s.rfind('<',0,k)
    b=re.sub(r'<img[^>]*>','',s[i:j])
    if b.lstrip().startswith('</section>'):b=b.lstrip()[10:]
    open(f'out/{f}.html','w').write(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>{html.escape(t)}</title><style>{CSS}</style><body>'+cover(t,a,'Complete text. Copyright-free (public domain).')+b)
    print(f,len(b),'gutenberg mentions',len(re.findall('gutenberg',b,re.I)))
