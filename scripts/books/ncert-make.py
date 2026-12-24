import json,re
R=json.load(open('nf.json'));V=json.load(open('nv.json'));H=dict(l.strip().split(' ',1) for l in open('/home/user/PATHORA/scripts/books/ncert-hi.txt'))
OLD=set('chhn1 ceap1 chap1 ceen1 cemh1 chmh1 deap1 dhap1 eemh1 ehmh1 ehhn1 eeen1 ehap1 eeap1 hehd1 heih1 hemh1 hhmh1 hhsk1 hhvs1 hhdv1 hhbk1 hhsb1 hesc1 hhsc1 hess4 hhss4 hess3 hhss3 hess2'.split())
FIX={'Joyful-Mathematics (English)':'Joyful Mathematics','Math-Mela':'Maths Mela','Looking Around(EVS)':'Looking Around','Our Wonderous World':'Our Wondrous World','Bansuri - I':'Bansuri','It So Happend':'It So Happened','Resource And Development(Geography)':'Resources and Development (Geography)','Our-Pasts-III':'Our Pasts III','Foot Prints Without feet Supp. Reader':'Footprints without Feet','Words and Expressions  2':'Words and Expressions 2','Fundamental of Physical Geography':'Fundamentals of Physical Geography','Pratical Work in Geography':'Practical Work in Geography','India Physical Environment':'India: Physical Environment','Snapshots Suppl.Reader English':'Snapshots','India Constitution at Work':'Indian Constitution at Work','Kaliedoscope':'Kaleidoscope','India -People And Economy':'India: People and Economy','CCT Part-I':'Computers and Communication Technology I','CCT Part-II':'Computers and Communication Technology II','Hand Embroiderer (Addawala)':'Hand Embroiderer (Addawala)','Dairy Farmer Enterpreneur':'Dairy Farmer Entrepreneur','Solanceous Crop Cultivator':'Solanaceous Crop Cultivator'}
ok=lambda v:isinstance(v,int) and v>1000
CH={}
for p in range(4):
    for k,i,z in json.load(open(f'nw{p}.json')):
        if ok(z):CH.setdefault(k,set()).add(i)
S=[];o=[];drop=[]
for c,s,t,k,a,b,lg in R:
    v=V[k];n=int(b)
    if lg!='sa' and k in H:lg='hi'
    if not ok(v[0]):drop.append((c,t,k,v));continue
    n=max(CH[k]);gap=[i for i in range(1,n+1) if i not in CH[k]]
    if gap:drop.append(('gap',k,t,gap))
    s={'Vocational':'Vocational Education','Graphics design':'Graphics Design','New Age Graphics Design':'Graphics Design','Creative Writing & Translation':'Creative Writing and Translation'}.get(s,s)
    if k=='kham1' : c=11
    if c==13:c=11
    if s not in S:S.append(s)
    nm=H[k] if lg in('hi','sa') and k in H else FIX.get(t,t.replace('PART','Part'))
    if lg=='hi' and k not in H:print('no hindi',k,t)
    o.append([c,S.index(s),nm,k,n,lg,1 if ok(v[3]) else 0,round(v[4]/1e6) if ok(v[4]) else 0,1 if k in OLD else 0]+([gap] if gap else []))
print(len(o),'drop',len(drop));[print(' ',d) for d in drop];print(S)
SH={'English':'English','Mathematics':'गणित','Hindi':'हिंदी','Environmental Studies':'पर्यावरण अध्ययन','The World Around Us':'हमारे आस-पास की दुनिया','Arts':'कला','Physical Education and Well Being':'शारीरिक शिक्षा','Vocational Education':'व्यावसायिक शिक्षा','Social Science':'सामाजिक विज्ञान','Sanskrit':'संस्कृत','Science':'विज्ञान','Environmental Education':'पर्यावरण शिक्षा','Skill Education':'कौशल शिक्षा','Health and Physical Education':'स्वास्थ्य और शारीरिक शिक्षा','Accountancy':'लेखाशास्त्र','Business Studies':'व्यवसाय अध्ययन','Chemistry':'रसायन विज्ञान','Biology':'जीव विज्ञान','Home Science':'गृह विज्ञान','Psychology':'मनोविज्ञान','Economics':'अर्थशास्त्र','Geography':'भूगोल','Physics':'भौतिकी','Sociology':'समाजशास्त्र','Political Science':'राजनीति विज्ञान','History':'इतिहास','Heritage Crafts':'हस्तकला','Graphics Design':'ग्राफ़िक डिज़ाइन','Computers and Communication Technology':'कंप्यूटर और संचार','Fine Art':'ललित कला','Creative Writing and Translation':'सृजनात्मक लेखन','Informatics Practices':'Informatics Practices','Biotechnology':'जैव प्रौद्योगिकी','Computer Science':'कंप्यूटर विज्ञान','Knowledge Traditions Practices of India':'भारत की ज्ञान परंपराएँ','Sangeet':'संगीत'}
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
open('/home/user/PATHORA/ncert.js','w').write('// NCERT की अपनी site की सूची से (scripts/books/ncert-*). PDF NCERT के server से ही खुलती हैं।\nexport const NSUB='+J([[s,SH[s]] for s in S])+';\n// [कक्षा, विषय, नाम, code, अध्याय, भाषा, शुरुआती पेज हैं?, पूरी किताब ZIP MB, पुराना संस्करण]\nexport const NBOOKS=[\n'+',\n'.join(J(x) for x in o)+'\n];\n')
