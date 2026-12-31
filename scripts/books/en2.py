import re,html,os
from en import CSS,cover
B={'2274':('24-hours','How to Live on 24 Hours a Day','Arnold Bennett'),'16317':('public-speaking','The Art of Public Speaking','Dale Carnegie and J. Berg Esenwein'),'368':('acres-of-diamonds','Acres of Diamonds','Russell H. Conwell'),'8581':('money-getting','The Art of Money Getting','P. T. Barnum'),'59844':('getting-rich','The Science of Getting Rich','Wallace D. Wattles'),'935':('self-help','Self-Help','Samuel Smiles'),'2680':('meditations','Meditations','Marcus Aurelius, translated by Meric Casaubon'),'132':('art-of-war','The Art of War','Sun Tzu, translated by Lionel Giles'),'1570':('concentration','The Power of Concentration','Theron Q. Dumont'),'43855':('way-to-wealth','The Way to Wealth','Benjamin Franklin'),'205':('walden','Walden','Henry David Thoreau')}
os.makedirs('out',exist_ok=True)
for n,(f,t,a) in B.items():
  s=open(f'en/pg{n}.html').read();s=re.sub(r'<(style|script)\b.*?</\1>','',s,flags=re.S)
  i=s.find('id="pg-start-separator"');i=s.index('</div>',i)+6;j=s.index('id="pg-end-separator"');j=s.rfind('<div',0,j);k=s.rfind('id="pg-footer"',0,j)
  if k>0:j=s.rfind('<',0,k)
  b=re.sub(r'<img[^>]*>','',s[i:j])
  if n=='132':
    x=b.index('<h2><a id="pref01">');y=b.index('<h2><a id="chap01">');b=b[:x]+b[y:]
    b,q=re.subn(r'<tr>\s*<td>\s*<a href="#pref01".*?</tr>','',b,flags=re.S);assert q==1
  if b.lstrip().startswith('</section>'):b=b.lstrip()[10:]
  open(f'out/{f}.html','w').write(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>{html.escape(t)}</title><style>{CSS}</style><body>'+cover(t,a,'Complete text. Copyright-free (public domain).')+b)
  x=re.sub('<.*?>',' ',b);print(f,len(b),'gutenberg',len(re.findall('gutenberg',x,re.I)),[re.sub(r'\s+',' ',x[max(0,m.start()-50):m.start()+50]) for m in re.finditer('(?i)gutenberg',x)][:3])
