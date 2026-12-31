import json,re,html,sys
from en import CSS,cover
d=json.load(open('hi3.json'))
B=[('मानसरोवर १.pdf', 'mansarovar-1', 'मानसरोवर, भाग 1', 'मुंशी प्रेमचंद'), ('संग्राम.pdf', 'sangram', 'संग्राम (नाटक)', 'मुंशी प्रेमचंद'), ('प्रेमचंद की सर्वश्रेष्ठ कहानियां.djvu', 'premchand-best', 'प्रेमचंद की सर्वश्रेष्ठ कहानियाँ', 'मुंशी प्रेमचंद'), ('अहंकार.pdf', 'ahankar', 'अहंकार', 'अनातोले फ्रांस, अनुवाद: मुंशी प्रेमचंद'), ('न्याय.pdf', 'nyay', 'न्याय (नाटक)', 'जॉन गाल्सवर्दी, अनुवाद: मुंशी प्रेमचंद'), ('हड़ताल.djvu', 'hartal', 'हड़ताल (नाटक)', 'जॉन गाल्सवर्दी, अनुवाद: मुंशी प्रेमचंद'), ('चाँदी की डिबिया.djvu', 'chandi-ki-dibiya', 'चाँदी की डिबिया (नाटक)', 'जॉन गाल्सवर्दी, अनुवाद: मुंशी प्रेमचंद'), ('छाया.djvu', 'chhaya', 'छाया', 'जयशंकर प्रसाद'), ('जनमेजय का नागयज्ञ.djvu', 'janmejay', 'जनमेजय का नागयज्ञ (नाटक)', 'जयशंकर प्रसाद'), ('कामना.djvu', 'kamna', 'कामना (नाटक)', 'जयशंकर प्रसाद'), ('एक घूँट.djvu', 'ek-ghoont', 'एक घूँट (नाटक)', 'जयशंकर प्रसाद'), ('काव्य और कला तथा अन्य निबन्ध.pdf', 'kavya-aur-kala', 'काव्य और कला तथा अन्य निबंध', 'जयशंकर प्रसाद'), ('अद्भुत आलाप.djvu', 'adbhut-alap', 'अद्भुत आलाप', 'महावीरप्रसाद द्विवेदी'), ('अतीत-स्मृति.pdf', 'atit-smriti', 'अतीत-स्मृति', 'महावीरप्रसाद द्विवेदी'), ('दृश्य-दर्शन.djvu', 'drishya-darshan', 'दृश्य-दर्शन', 'महावीरप्रसाद द्विवेदी'), ('पुरातत्त्व प्रसंग.djvu', 'puratattva', 'पुरातत्त्व प्रसंग', 'महावीरप्रसाद द्विवेदी'), ('प्राचीन चिह्न.djvu', 'prachin-chihn', 'प्राचीन चिह्न', 'महावीरप्रसाद द्विवेदी'), ('रसज्ञ रञ्जन.djvu', 'rasagya-ranjan', 'रसज्ञ रंजन', 'महावीरप्रसाद द्विवेदी'), ('लेखाञ्जलि.djvu', 'lekhanjali', 'लेखांजलि', 'महावीरप्रसाद द्विवेदी'), ('संकलन.djvu', 'sankalan', 'संकलन', 'महावीरप्रसाद द्विवेदी'), ('साहित्यालाप.djvu', 'sahityalap', 'साहित्यालाप', 'महावीरप्रसाद द्विवेदी'), ('प्रियप्रवास.djvu', 'priyapravas', 'प्रियप्रवास', 'अयोध्यासिंह उपाध्याय ‘हरिऔध’'), ('चोखे चौपदे.djvu', 'chokhe-chaupade', 'चोखे चौपदे', 'अयोध्यासिंह उपाध्याय ‘हरिऔध’'), ('विश्व प्रपंच.pdf', 'vishwa-prapanch', 'विश्व-प्रपंच', 'अर्न्स्ट हैकल, अनुवाद: रामचंद्र शुक्ल'), ('कटोरा भर खून.djvu', 'katora-bhar-khoon', 'कटोरा भर ख़ून', 'देवकीनंदन खत्री'), ('राजा भोज का स्वप्ना.pdf', 'raja-bhoj', 'राजा भोज का सपना', 'राजा शिवप्रसाद सितारेहिंद')]
from cuts import CUT
from cuts7 import CUT as C2
CUT=C2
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
        q=html.escape(html.unescape(q).replace('\xa0',' ').strip()).replace('\x04','<br>')
        ps.append(f'<h2>{q}</h2>' if big and len(q)<60 else f'<p style="text-align:center">{q}</p>' if cen else f'<p>{q}</p>')
    open(f'out/{f}.raw','w').write('\n'.join(ps))
    if f in CUT:ps=[x for lo,hi in CUT[f] for x in ps[lo-1:hi]]
    J=[]
    for x in ps:
        if J and x[:3]=='<p>' and J[-1][:3]=='<p>' and len(x)>90 and len(J[-1])>90 and re.search(r'[\u0904-\u0963,-]</p>$',J[-1]) and '<br>' not in x+J[-1]:J[-1]=J[-1][:-4]+' '+x[3:]
        else:J.append(x)
    print('joined paras',len(ps)-len(J));b='\n'.join(J)
    b=re.sub(r'<p style="text-align:center">([०-९( )]{1,8})</p>',r'<h2 style="text-align:center">\1</h2>',b)
    b,nx=re.subn(r'([\u0900-\u0963,])</p>\n<h2 style[^>]*>[०-९]+</h2>\n<p>',r'\1 ',b);print('joined',nx)
    open(f'out/{f}.html','w').write(f'<!doctype html><html lang="hi"><meta charset="utf-8"><title>{t}</title><style>{CSS}body{{font-size:13pt;line-height:1.75}}</style><body>'+cover(t,a,'पूरी किताब। Copyright मुक्त (public domain)।<br>पाठ: हिंदी विकिस्रोत के स्वयंसेवक')+b)
    print(f,len(b),'leftover',left,'latin',re.findall(r'[A-Za-z]{3,}',re.sub('<[^>]*>','',b))[:12],[re.sub('<.*?>','',x) for x in ps if x[:3]=='<h2'][:14])
