// PPT लाइब्रेरी की खोज: ppt/index.json की गाइड में से छात्र के सवाल से मिलती गाइड ढूँढना (हिंदी, English, Hinglish)
export const PCAT={
  start:['🧭',['After Class 10 & 12','10वीं-12वीं के बाद']],
  col:['🎓',['College & courses','कॉलेज और कोर्स']],
  eng:['⚙️',['Engineering & JEE','इंजीनियरिंग और JEE']],
  med:['🩺',['Medical & NEET','मेडिकल और NEET']],
  psc:['🏛️',['UPSC, RAS & state PCS','UPSC, RAS और राज्य PCS']],
  job:['💼',['Government jobs','सरकारी नौकरी']],
  def:['🎖️',['Army & defence','सेना और डिफ़ेंस']],
  new:['🚀',['New-age courses','नए ज़माने के कोर्स']],
  car:['🧑‍💼',['Career paths','करियर कैसे बनाएँ']],
  work:['🏢',['Problems at work','नौकरी की दिक़्क़तें']],
  biz:['🌾',['Business & farming','बिज़नेस और खेती']],
  life:['🧘',['Life & study problems','जीवन और पढ़ाई']],
};
// बोलचाल के वे शब्द जो गाइड के अपने keywords में नहीं हैं
const MORE={
  'pcm-no-jee':'math maths मैथ मैथ्स मैथमेटिक्स pilot merchant navy engineering',
  'neet-courses':'12 12th bio biology pcb बायो बायोलॉजी nursing paramedical pharmacy नर्सिंग फार्मेसी',
  'neet-pattern':'doctor mbbs डॉक्टर',
  'jee-pattern':'engineer btech iit इंजीनियर',
  'after-10':'10 class 10 subject 10वीं दसवी विषय',
  'commerce-12':'12 12वीं commerce कॉमर्स','arts-12':'12 12वीं art आर्ट ba',
  'after-ba':'graduation ग्रेजुएशन स्नातक','drop-year':'gap',
  'money-study':'garib fee money पैसा फीस','focus':'mobile yaad dhyan ध्यान मोबाइल','job-study':'naukri working',
  'govt-private':'sarkari naukri private सरकारी','teaching':'teaching टीचिंग','rajasthan-jobs':'ldc patwar रीट',
};
export const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\u093c/g,'').normalize('NFC').replace(/\bb\.?\s?tech\b/g,'btech').replace(/\bb\.?\s?sc\b/g,'bsc').replace(/\bb\.?\s?com\b/g,'bcom').replace(/\bb\.\s?a\b\.?/g,'ba').replace(/[|?.,:;()/'"!।+\-]/g,' ').replace(/\s+/g,' ').trim();
const STOP=new Set(norm('ke ki ka ko se me mein hai hain ho hu hoon main mai mera meri mere kya kaise kare karu karun karna chahiye baad ya aur the a an of to for in is i my me what how do can after will be or and with on should get it which paas pass liya lia liye leke option options career sir mam please batao bataiye hello hi course class time best की के का को से में है हैं हो हूँ हूं मैं मेरा मेरी मेरे क्या कैसे करें करूं करूँ करना चाहिए बाद या और कौन सा सी लिए मुझे अब तो भी ही रहा रहे रही पास अगर लिया करियर ऑप्शन ऑप्शंस विकल्प बताओ बताइए सर mujhe mujhko banna banne thank thanks you number marks aaye aaya kiya karna hu haan ji jee-ha नंबर बनना agar kaun kon sa si nahi nahin नहीं').split(' '));
const ALIAS={paise:'paisa',paiso:'paisa',fees:'paisa','फीस':'paisa',taiyari:'preparation',tayari:'preparation',adhyapak:'teacher',apcat:'afcat',rs:'ras',brpsc:'bpsc',bpcs:'bpsc',iitjee:'jee',army:'agniveer',tension:'stress',depression:'stress','टेंशन':'stress','डिप्रेशन':'stress','12वी':'12th','12वीं':'12th','बारहवी':'12th','10वी':'10th','10वीं':'10th','दसवी':'10th',mathematics:'maths',math:'maths','गणित':'maths','मैथ':'maths','नीट':'neet','बीए':'ba','बीएससी':'bsc','बीकॉम':'bcom','बीसीए':'bca','बीटेक':'btech'};
export function prepare(list){
  for(const g of list){g._t=' '+norm(g.t.join(' ')+' '+g.id)+' ';g._k=' '+norm(g.k+' '+(MORE[g.id]||''))+' ';g._b=' '+norm(g.s.join(' ')+' '+(g.b||''))+' '}
  return list;
}
export const words=q=>[...new Set(norm(q).split(' ').map(x=>ALIAS[x]||x))].filter(x=>!STOP.has(x)&&(x.length>1));
export function pptFind(list,q){
  const n=' '+norm(q)+' ',w=words(q);if(!w.length)return [];
  const after=/ baad | after | के बाद | ke bad /.test(n);
  const res=list.map(g=>{let s=0,hit=0,st=0;
    for(const x of w){const k=/^[a-z]{4,}s$/.test(x)?x.slice(0,-1):x;let v=0;
      for(const [f,p] of [[g._t,5],[g._k,4],[g._b,1]]){if(f.includes(' '+x+' '))v=Math.max(v,p);else if(k.length>2&&f.includes(' '+k))v=Math.max(v,p*.6)}
      if(v)hit++;if(v>=2.4)st++;s+=v}
    if(hit&&after&&/ after | के बाद /.test(g._t))s+=2;
    if(hit&&g.c==='start'&&w.some(x=>x==='10th'||x==='12th'))s+=3;
    if(g.pg)s*=.97; // लंबी PDF: बराबरी पर विषय की छोटी guide पहले
    if(g.top&&!g.pg&&s>=4&&st===w.length)s*=1.4; // सबसे ज़रूरी 16 guide पहले
    return {g,sc:s*(.4+.6*hit/w.length)}}).filter(x=>x.sc>1).sort((a,b)=>b.sc-a.sc);
  return res;
}
// छात्र के message पर सुझाव: सिर्फ़ तब जब मेल पक्का हो
export function pptSuggest(list,q){const r=pptFind(list,q);if(!r.length||r[0].sc<3.4)return [];return r.filter(x=>x.sc>=r[0].sc*.55).slice(0,3).map(x=>x.g)}
// ऐप की हर guide (#guide/…) से जुड़ी PPT
export const GUIDE_PPT={stream10:['top-10-stream-test','after-10'],arts10:['top-10-arts','after-10','arts-12'],pcm:['top-10-pcm','after-10','pcm-no-jee','jee-pattern'],pcb:['top-10-pcb','after-10','neet-courses','neet-pattern'],pcmb:['top-10-pcb','top-10-pcm','after-10'],com10:['top-10-commerce','after-10','commerce-12'],iti10:['iti-poly'],
  after12:['top-12-maths','top-12-bio','top-12-commerce','top-12-arts','pcm-no-jee','commerce-12','arts-12','cuet','admission'],bsc:['top-bsc','after-bsc'],bcom:['top-bcom','after-bcom'],ba:['after-ba'],btech:['top-btech','after-btech'],llb:['law'],ballb:['law','after-ba'],paramed:['lab-tech','physio','neet-courses'],nursing:['nurse','norcet','neet-courses'],bca:['top-bca','after-bca','bca-streams','ai-courses'],bba:['top-bba','bba','mba'],pharma:['pharmacist','bpharm-vs-nursing'],teach:['teaching'],creative:['journalism','new-courses'],pgstudy:['after-bsc','after-bcom','after-ba','after-btech'],
  upsc:['upsc-pattern','upsc-books'],bank:['bank-exams','bank-po'],sscrail:['ssc-cgl','ssc-chsl','railway'],defence:['nda','cds','agniveer','airforce','delhi-police'],nda:['nda','ssb'],neetjee:['top-mbbs','top-btech','neet-pattern','jee-pattern'],cacs:['top-12-commerce','ca'],statejob:['rajasthan-jobs','uppcs','mppcs','bpsc'],govt:['govt-private','ssc-cgl','bank-exams','railway'],
  firstjob:['fresher-first-job','interview-tips','resume'],nojob:['resume','govt-private'],workprep:['job-study'],burnout:['work-stress','exam-stress'],failexam:['jee-fail','neet-fail','govt-fail'],parents:['parents'],procrast:['procrastination','focus'],phone:['focus'],stress:['exam-stress','focus'],confuse:['top-10-stream-test','after-10','govt-private'],dropyear:['drop-year'],money:['scholarship','money-problem','money-study'],marriage:['after-marriage','parents'],
  ras:['ras-pattern','ras-books'],rsssb:['rajasthan-jobs'],uppcs:['uppcs'],dsssb:['dsssb','teaching','delhi-police'],asstprof:['professor','ugc-net'],ugcnet:['ugc-net','professor'],reet:['reet','teaching'],govteacher:['teaching','ctet','kvs-nvs'],
  rel:['love-family','breakup'],biz:['start-business','mudra','startup'],agri:['modern-farming','farmer-schemes','organic-farming'],formtips:['form-tips','documents'],boss:['boss'],salary:['salary','promotion'],switch:['job-switch'],transfer:['away-home'],harass:['harassment'],joblost:['job-lost'],confid:['confidence'],lonely:['lonely'],english:['english-fear'],compare:['comparison'],anger:['anger'],timemgmt:['time-table'],breakup:['breakup'],hcs:['hcs'],mudra:['mudra'],online:['online-earn','online-selling'],dairy:['dairy']};
