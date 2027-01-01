import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc as fdoc, collection as fcol, getDoc, getDocs, setDoc, deleteDoc, addDoc, onSnapshot, query, where, orderBy, limitToLast, writeBatch, increment, arrayUnion, Bytes } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { GCAT, GOLD, GUIDES_X, STORIES_X, BOOKCAT, BOOKS, FBOOKS, FAU, FMIX, SCAT, EXAMS } from "./content.js?v=13";
import { PCAT, GUIDE_PPT, prepare, pptFind, pptSuggest, norm, words } from "./ppt.js";
import { TCAT, SCALE, HELP, LV, okAns, enc, cut, order, score, level, report, full, TAG, parseTag, packForm, readForm } from "./tests.js?v=3";

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MK='<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#mk"/></svg>';

/* ---------- भाषा / Language: खुलते ही English, ऊपर से हिंदी चुन सकते हैं ---------- */
let LANG=localStorage.getItem('pathora_lang')==='hi'?'hi':'en';
const T=(en,hi)=>LANG==='hi'?hi:en;
const L=a=>Array.isArray(a)?T(a[0],a[1]):String(a??'');
const LOC=()=>T('en-IN','hi-IN');
function setLang(l){
  LANG=l==='hi'?'hi':'en';localStorage.setItem('pathora_lang',LANG);document.documentElement.lang=LANG;
  staticText();render(true,true);
}

const SVC=[
 {id:'career',ic:'🧭',n:'01',t:'Career Consulting',h:['Career direction','करियर की दिशा'],pts:[['Choosing a career after Class 10 & 12','10वीं और 12वीं के बाद करियर चयन'],['Science, Commerce & Arts explained','Science, Commerce, Arts की जानकारी'],['Colleges and courses','कॉलेज और कोर्स की जानकारी'],['NEET, JEE & other entrance exams','NEET, JEE एवं अन्य प्रवेश परीक्षाओं की जानकारी'],['Govt job preparation (SSC, Banking, Railways)','सरकारी नौकरी की तैयारी (SSC, Banking, Railways)'],['Civil services (UPSC, State PCS)','सिविल सेवा (UPSC, State PCS)']]},
 {id:'education',ic:'🎓',n:'02',t:'Education Consulting',h:['Education options','शिक्षा के विकल्प'],pts:[['College admission guidance','कॉलेज एडमिशन की जानकारी'],['University comparison','यूनिवर्सिटी की तुलना'],['Scholarships & government schemes','स्कॉलरशिप और सरकारी योजनाएँ'],['Studying abroad: the basics','विदेश में पढ़ाई की सामान्य जानकारी']]},
 {id:'life',ic:'🎯',n:'03',t:'Personal Development & Life Guidance',h:['Goals & decisions','लक्ष्य एवं निर्णय'],pts:['Goal setting','Time management','Decision making','Communication skills','Confidence building',['💞 Love & relationship guidance','💞 प्रेम और रिश्तों पर मार्गदर्शन'],['🧘 Wellness: stress, sleep, mental & physical well-being','🧘 Wellness: तनाव, नींद, मानसिक व शारीरिक सेहत']]}
];
const SVCN=Object.fromEntries(SVC.map(s=>[s.id,s.t]));
const CLS=[['Class 9','9वीं'],['Class 10','10वीं'],['Class 11','11वीं'],['Class 12','12वीं'],['Passed Class 12','12वीं पास'],['In graduation','Graduation चल रहा है'],['Graduate','Graduate'],['Working','नौकरी में'],['Other','अन्य']];
const INT=[['Science / Maths','Science / Maths'],['Biology / Medical','Biology / Medical'],['Commerce / Business','Commerce / Business'],['Arts / Humanities','Arts / Humanities'],['Computer / IT','Computer / IT'],['Government jobs','सरकारी नौकरी'],['Defence','Defence'],['Design / Creative','Design / Creative'],['Law','Law'],['Teaching','Teaching'],['Sports','Sports'],['Not decided yet','अभी तय नहीं']];
const ST=[['new',['New','नया']],['contacted',['Contacted','संपर्क किया']],['scheduled',['Session fixed','सेशन तय']],['done',['Session done','सेशन हुआ']],['report',['Report sent','रिपोर्ट भेजी']]];
const STN=k=>L((ST.find(s=>s[0]===k)||[0,k])[1]);
const MODE={online:['Online','ऑनलाइन'],offline:['Offline','ऑफ़लाइन'],any:['Any','कोई भी']};
const CMODE={online:['Online','ऑनलाइन'],offline:['Offline','ऑफ़लाइन'],any:['Online & offline','ऑनलाइन और ऑफ़लाइन']};
/* Consultants के field (field-wise search इन्हीं से होता है) */
const FIELDS=[['eng','⚙️',['Engineering / JEE','Engineering / JEE']],['med','🩺',['Medical / NEET','Medical / NEET']],['govt','🏛️',['Govt jobs (UPSC, SSC, Bank)','सरकारी नौकरी (UPSC, SSC, Bank)']],['com','📊',['Commerce / CA / Business','Commerce / CA / Business']],
 ['arts','📚',['Arts / Humanities','Arts / Humanities']],['it','💻',['Computer / IT','Computer / IT']],['law','⚖️',['Law / CLAT','Law / CLAT']],['def','🎖️',['Defence (NDA, CDS)','Defence (NDA, CDS)']],['design','🎨',['Design / Creative','Design / Creative']],
 ['abroad','✈️',['Study abroad','विदेश में पढ़ाई']],['skill','🛠️',['Skill / Vocational','Skill / Vocational']],['life','🎯',['Life guidance / Motivation','Life Guidance / Motivation']],['love','💞',['Love & relationship','प्रेम और रिश्ते']],['well','🧘',['Wellness','Wellness / सेहत']]];
/* ConsultBaat के विभाग (Categories): हर विभाग में कुछ fields */
const DEPTS=[['edu','🎓',['Education & Career','शिक्षा और करियर'],['Stream, courses, colleges, coaching, career planning','Stream, कोर्स, कॉलेज, Coaching, करियर प्लानिंग'],['eng','med','com','arts','it','design','skill']],
 ['adm','🏫',['Admission & Coaching','Admission और Coaching'],['Entrance exams, coaching, study abroad','प्रवेश परीक्षा, Coaching, विदेश में पढ़ाई'],['eng','med','law','def','abroad']],
 ['gov','🏛️',['Govt Jobs & Civil Services','सरकारी नौकरी और सिविल सेवा'],['SSC, Banking, Railway, UPSC, State PCS, Police, Teaching, Defence','SSC, Banking, Railway, UPSC, State PCS, Police, Teaching, Defence'],['govt','def']],
 ['life','🎯',['Life, Love & Growth','जीवन, प्रेम और विकास'],['Love & relationship, wellness, confidence, goals','प्रेम और रिश्ते, सेहत, आत्मविश्वास, लक्ष्य'],['life','love','well']],
 ['biz','📈',['Business & Professional','Business और Professional'],['Startups, jobs, skills','Startup, नौकरी, skills'],null],
 ['agri','🌾',['Agriculture','कृषि'],['Modern farming, schemes','आधुनिक खेती, सरकारी योजनाएँ'],null]];
const deptOf=k=>DEPTS.find(d=>d[0]===k);
const SUBS={gov:[['govt','📝',['SSC (CGL, CHSL, GD, MTS)','SSC (CGL, CHSL, GD, MTS)']],['govt','🏦',['Banking (IBPS, SBI, RBI)','Banking (IBPS, SBI, RBI)']],['govt','🚆',['Railway (RRB NTPC, Group D)','Railway (RRB NTPC, Group D)']],['govt','🏛️',['UPSC (IAS, IPS)','UPSC (IAS, IPS)']],['govt','🗺️',['State PCS','State PCS']],['govt','👮',['Police','Police']],['govt','👩‍🏫',['Teaching (TET, CTET)','Teaching (TET, CTET)']],['def','🎖️',['Defence (NDA, CDS, Agniveer)','Defence (NDA, CDS, Agniveer)']]],
   life:[['life','🎯',['Life guidance & motivation','जीवन मार्गदर्शन और प्रेरणा']],['love','💞',['Love & relationship','प्रेम और रिश्ते']],['well','🧘',['Wellness: stress, sleep, health','Wellness: तनाव, नींद, सेहत']]]};
const inFilter=(c,f)=>f==='all'||(f.startsWith('d:')?((deptOf(f.slice(2))||[])[4]||[]).some(x=>(c.fields||[]).includes(x)):(c.fields||[]).includes(f));
/* खोज में ये शब्द लिखने पर सही field के experts खुलते हैं */
const FKEYS={eng:'jee iit nit engineer engineering btech b.tech polytechnic gate इंजीनियर इंजीनियरिंग',
 med:'neet doctor mbbs medical nursing pharmacy bams bds bhms aiims डॉक्टर मेडिकल नर्सिंग',
 govt:'upsc ssc bank banking railway rrb ias ips pcs ras police sarkari government govt job cgl chsl tet ctet teacher teaching reet super tet सरकारी नौकरी आईएएस पुलिस बैंक रेलवे शिक्षक टीचर',
 com:'commerce ca cs cma business bcom b.com mba accounts finance कॉमर्स बिज़नेस',
 arts:'arts humanities ba history political psychology sociology literature आर्ट्स',
 it:'computer it software coding programming developer bca mca data ai कंप्यूटर कोडिंग',
 law:'law clat llb lawyer advocate judiciary वकील क़ानून कानून',
 def:'defence defense nda cds army navy airforce air force afcat agniveer सेना फ़ौज फौज',
 design:'design nift nid fashion animation creative interior डिज़ाइन',
 abroad:'abroad foreign ielts toefl gre gmat visa usa uk canada australia germany विदेश',
 skill:'skill vocational iti diploma course job skills स्किल',
 life:'life motivation stress confused guidance career counselling counseling मोटिवेशन तनाव',
 love:'love relationship relation breakup marriage partner girlfriend boyfriend shaadi pyaar pyar rishta प्यार प्रेम रिश्ता शादी',
 well:'wellness stress anxiety depression mental health sleep fitness yoga meditation diet tension तनाव सेहत योग नींद'};
function fieldFromQ(q){
  q=String(q||'').trim().toLowerCase();if(q.length<2)return '';
  for(const f of FIELDS){const words=(FKEYS[f[0]]||'').split(' ').concat(f[2][0].toLowerCase().split(/[\s/(),]+/),f[2][1].split(/[\s/(),]+/)).filter(w=>w.length>1);
    if(words.some(w=>w===q||w.startsWith(q)&&q.length>=3||q.split(/\s+/).includes(w)))return f[0]}
  return '';
}
const consLive=c=>!!c&&(+c.liveUntil||0)>Date.now();
const consById=id=>(cons||[]).find(x=>x.id===id);
// टीम या छात्र का चुना consultant Live हो तो AI जवाब नहीं देता
const helpOnline=c=>teamOnline()||consLive(consById(c?.consId));
function fieldsFromText(t){
  const toks=String(t||'').toLowerCase().split(/[^\p{L}\p{N}.]+/u).filter(x=>x.length>1),out=new Set();
  for(const f of FIELDS){const ws=(FKEYS[f[0]]||'').split(' ').filter(w=>w.length>1);
    if(toks.some(tk=>ws.some(w=>tk===w||(w.length>=4&&tk.startsWith(w))||(tk.length>=4&&w.startsWith(tk)))))out.add(f[0])}
  return out;
}
const FLN=k=>{const f=FIELDS.find(x=>x[0]===k);return f?f[1]+' '+L(f[2]):k};
/* पुराने संदेशों और settings में बचा पुराना नाम; link और email नहीं बदलते */
const OLDB='https://vikrambtuofficial-sudo.github.io/PATHORA/',newB=t=>String(t??'').split(OLDB).join(location.origin+location.pathname.replace(/[^/]*$/,''));
const nb=t=>newB(t).replace(/(^|[^\/\w.@-])(?:pathora|पाथोरा)(?![\w-]*(?:@|\/|\.\w))/gi,'$1ConsultBaat');
const linkify=t=>esc(nb(t)).replace(/https?:\/\/[^\s<]+/g,u=>!u.startsWith('https://')&&!u.startsWith(location.origin)?u:u.startsWith(location.origin+location.pathname+'#')?`<a href="${u.slice(u.indexOf('#'))}">${u.includes('#enquiry')?'📝 '+T('Open the Enquiry form','Enquiry form खोलें'):u.endsWith('#experts')?'👩‍🏫 '+T('Choose an expert','Expert चुनें'):u}</a>`:/^https:\/\/(meet\.jit\.si|meet\.google\.com)\//.test(u)?`<a class="btn s y" style="margin-top:6px" href="${u}" target="_blank" rel="noopener noreferrer">📹 ${T('Join video call','Video Call से जुड़ें')}</a>`:`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const httpsOk=u=>/^https:\/\/\S+$/.test(u||'');
const digits=v=>String(v||'').replace(/\D/g,'').slice(-10);

let appCheck=null,appCheckReady=Promise.resolve(),fbApp=null,db=null,uid=null,me=null,isTeam=false,ready=false,myX=null;
let mine={enq:undefined,rep:undefined,chat:null,sub:null,pay:null,wallet:undefined,intake:undefined},subbed=[];
let reviews={},sessMine=new Set(),site={},cons=null,chat={msgs:null,unsub:null,draft:'',sel:{cat:'',topic:'',kind:'',amt:0,cons:null,want:''}},conQ={f:'all',q:''},planSel=-1;
let team={rows:null,err:null,filter:'all',q:'',tab:'enq',inbox:null,inUnsub:null,cid:null,cmsgs:null,cUnsub:null,wUnsub:null,cwallet:undefined,subs:null,pays:null};
let form={svc:'career',ints:[],pref:null};
let teamAt=0,aiBusy=false;
const teamOnline=()=>Date.now()-teamAt<150000;
const configured=!!(firebaseConfig&&firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith('YOUR_'));
let auth=null;

/* Firestore को छोटे wrapper में रखा है ताकि बाक़ी कोड सरल रहे */
function wrap(s){return {id:s.id,exists:s.exists(),data:()=>s.data()}}
function makeDb(fs){return {
  doc:p=>{const r=fdoc(fs,p);return {get:async()=>wrap(await getDoc(r)),set:(v,m)=>m?setDoc(r,v,{merge:true}):setDoc(r,v),del:()=>deleteDoc(r),onSnapshot:(f,e)=>onSnapshot(r,s=>f(wrap(s)),e)}},
  batch:async ops=>{const b=writeBatch(fs);ops.forEach(([p,v,how])=>how==='set'?b.set(fdoc(fs,p),v,{merge:true}):how==='new'?b.set(fdoc(fs,p),v):how==='del'?b.delete(fdoc(fs,p)):b.update(fdoc(fs,p),v));await b.commit()},
  inc:n=>increment(n),union:v=>arrayUnion(v),
  collection:p=>{const c=fcol(fs,p),W=f=>q=>f({docs:q.docs.map(wrap)});return {
    get:async()=>{const q=await getDocs(c);return {docs:q.docs.map(wrap)}},
    add:v=>addDoc(c,v),
    onSnapshot:(f,e)=>onSnapshot(c,W(f),e),
    whereGet:async(field,val)=>{const q=await getDocs(query(c,where(field,'==',val)));return {docs:q.docs.map(wrap)}},
    last:(field,n,f,e)=>onSnapshot(query(c,orderBy(field),limitToLast(n)),W(f),e),
    whereSnap:(field,val,f,e)=>onSnapshot(query(c,where(field,'==',val)),W(f),e),
    getLast:async(field,n)=>{const q=await getDocs(query(c,orderBy(field),limitToLast(n)));return {docs:q.docs.map(wrap)}}}}
}}

function toast(t,ms){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),ms||2600)}
function fmtD(ms){if(!ms)return'—';const d=new Date(ms);return d.toLocaleDateString(LOC(),{day:'numeric',month:'short',year:'numeric'})}
function fmtDT(v){if(!v)return'—';const d=new Date(v);if(isNaN(d))return esc(v);return d.toLocaleString(LOC(),{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}
function lines(t){return String(t||'').split('\n').map(s=>s.trim()).filter(Boolean)}
function newRid(){const d=new Date(),p=n=>String(n).padStart(2,'0');const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let r='';const c=crypto.getRandomValues(new Uint32Array(5));for(let i=0;i<5;i++)r+=a[c[i]%a.length];return 'PTH-'+String(d.getFullYear()).slice(2)+p(d.getMonth()+1)+p(d.getDate())+'-'+r}
const withTimeout=(p,ms=12000)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
const rupee=n=>'₹'+Number(n||0).toLocaleString('en-IN');

/* ---------- App की गड़बड़ी अपने-आप दर्ज (errs) ----------
   सिर्फ़ तकनीकी पता: file, line, गड़बड़ी का प्रकार, screen का नाम और version। नाम, uid, संदेश या error का text कभी नहीं */
const APPV=127,errSeen=new Set();
function errLog(e,kind){
  try{
    if(!db||!uid||!navigator.onLine||errSeen.size>=5)return;
    const st=String(e&&e.stack||''),m=st.match(/\/([a-z0-9-]{1,30}\.js)(?:\?[^:\s)]*)?:(\d{1,6}):(\d{1,6})/)||[],code=String(e&&e.code||'').toLowerCase();
    const d={v:APPV,f:m[1]||'none',l:+m[2]||0,c:+m[3]||0,k:/^[A-Za-z]{2,24}$/.test(kind||e&&e.name||'')?kind||e.name:'Error',code:/^[a-z0-9/-]{1,40}$/.test(code)?code:'',r:/^[a-z]{0,12}$/.test(route())?route():''};
    if(!m[1]&&!d.code)return; // बाहर की script या extension
    const id=[d.v,d.f.replace('.js',''),d.l,d.c,d.k,d.code.replace(/[^a-z0-9]/g,'')].join('-');if(errSeen.has(id))return;errSeen.add(id);
    db.doc('errs/'+id).set({...d,n:db.inc(1),at:Date.now()},true).catch(()=>{});
  }catch(x){}
}
addEventListener('error',e=>e.error&&errLog(e.error));
addEventListener('unhandledrejection',e=>errLog(e.reason));

/* ---------- connect ---------- */
if(configured){
  const app=fbApp=initializeApp(firebaseConfig);
  // App Check: Firebase AI Logic पर App Check enforce हो तो token ज़रूरी है, वरना AI "App Check token is invalid" देता है
  if(firebaseConfig.appCheckKey)appCheckReady=import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app-check.js')
    .then(m=>appCheck={m,ac:m.initializeAppCheck(app,{provider:firebaseConfig.appCheckEnterprise?new m.ReCaptchaEnterpriseProvider(firebaseConfig.appCheckKey):new m.ReCaptchaV3Provider(firebaseConfig.appCheckKey),isTokenAutoRefreshEnabled:true})})
    .catch(e=>console.warn('App Check',e));
  auth=getAuth(app);auth.languageCode=LANG;
  db=makeDb(getFirestore(app));
  // सबके लिए खुली जानकारी: सेटिंग्स (फ़ोन, UPI, दाम) और Consultants
  db.collection('reviews').onSnapshot(q=>{const R={};q.docs.forEach(d=>{const x=d.data();(R[x.consId]=R[x.consId]||[]).push(x)});Object.values(R).forEach(a=>a.sort((x,y)=>(y.at||0)-(x.at||0)));reviews=R;if(['experts','call'].includes(route()))drawCons();if(route()==='expert')softRender();if(route()==='chat')drawRate()},()=>{});
  db.doc('presence/team').onSnapshot(s=>{teamAt=+(s.exists&&s.data().at)||0;updOnline()},()=>{});
  db.doc('site/settings').onSnapshot(s=>{site=s.exists?s.data():{};setPlay();nav();if(['plans','chat','my','','experts','call','expert'].includes(route()))softRender()},()=>{});
  db.collection('consultants').onSnapshot(q=>{cons=q.docs.map(d=>({id:d.id,...d.data()}));if(route()==='xp'){xStatDraw();if(xp.cid)drawXHead()}if(['experts','call'].includes(route()))drawCons();if(route()==='expert')softRender();if(route()==='chat'){drawFile();drawChatHead()}if(route()==='book')drawFile();if(route()==='')drawHomeCons();if(route()==='team'&&team.tab==='cons')teamBody()},()=>{cons=[]});
  onAuthStateChanged(auth,async u=>{
    subbed.forEach(f=>f());subbed=[];mine={enq:undefined,rep:undefined,chat:null,sub:null,pay:null,wallet:undefined};team.rows=null;stopChat();stopTeamChat();
    sessMine=new Set();me=u;uid=u?u.uid:null;isTeam=false;myX=null;myApp=undefined;if(appMine){appMine();appMine=null}jSel=[];apps=null;if(appsUnsub){appsUnsub();appsUnsub=null}stopXp();
    if(u){try{isTeam=(await db.doc('admins/'+u.uid).get()).exists}catch(e){}
      if(u.email){try{const x=await db.doc('experts/'+u.email.toLowerCase()).get();myX=x.exists?x.data():null}catch(e){}}
      subMine();markUse()}
    ready=true;render();
  });
}else{ready=true}

function subMine(){
  const upd=()=>{if(['my','enquiry','chat',''].includes(route()))softRender()};
  const upP=()=>{if(route()==='plans')softRender()};
  subbed.push(db.doc('enquiries/'+uid).onSnapshot(s=>{mine.enq=s.exists?s.data():null;upd()},()=>{mine.enq=null;upd()}));
  subbed.push(db.doc('reports/'+uid).onSnapshot(s=>{mine.rep=s.exists?s.data():null;upd()},()=>{mine.rep=null;upd()}));
  subbed.push(db.doc('subs/'+uid).onSnapshot(s=>{mine.sub=s.exists?s.data():null;upP()},()=>{mine.sub=null}));
  subbed.push(db.doc('wallet/'+uid).onSnapshot(s=>{mine.wallet=s.exists?s.data():null;nav();if(route()==='chat')drawChatHead();else if(['plans','me'].includes(route())&&!$('#p-utr'))softRender()},()=>{mine.wallet=null}));
  subbed.push(db.doc('intake/'+uid).onSnapshot(s=>{mine.intake=s.exists?s.data():null;if(['chat','book'].includes(route()))drawFile();if(route()==='my')softRender()},()=>{mine.intake=null}));
  subbed.push(db.collection('book').whereSnap('uid',uid,q=>{mine.books=q.docs.map(d=>d.data());if(route()==='chat')drawChatHead()},()=>{mine.books=[]}));
  subbed.push(db.collection('sess').whereSnap('uid',uid,q=>{sessMine=new Set(q.docs.map(d=>d.id))},()=>{}));
  subbed.push(db.doc('payreq/'+uid).onSnapshot(s=>{mine.pay=s.exists?s.data():null;upP()},()=>{mine.pay=null}));
  let first=true;
  subbed.push(db.doc('chats/'+uid).onSnapshot(s=>{
    const old=mine.chat;mine.chat=s.exists?s.data():null;mine.chatOk=true;const c=mine.chat;watchCall(uid,'s');if(chat.ai)setTimeout(tryAi);
    if(!first&&c&&c.lastBy==='t'&&(!old||c.lastAt>(old.lastAt||0))){
      if(route()==='chat'&&!document.hidden)markSeen();else{toast(T('💬 New message from the ConsultBaat team','💬 ConsultBaat टीम का नया संदेश'));notify(T('Message from ConsultBaat','ConsultBaat टीम का संदेश'),nb(c.last))}
    }
    first=false;nav();
    if(c&&c.live&&(!old||!old.live)){toast(T('🔴 The team has joined! Live started','🔴 टीम जुड़ गई! Live शुरू'));notify(T('ConsultBaat: Live started','ConsultBaat: Live शुरू'),L(LIVEN[c.liveKind])||'');liveTick()}
    if(route()==='chat'&&(!old||['open','freeUsed','live','liveReq','paidMin','consId','sessKind','sessAt','sessGo'].some(k=>old[k]!==c?.[k])))drawChatHead();
    if(route()==='chat'&&old?.eRep!==c?.eRep)drawRate();
    if(route()==='')drawSessions();
  },()=>{}));
  subbed.push(db.doc('delreq/'+uid).onSnapshot(s=>{mine.del=s.exists?s.data():null;if(route()==='delete')render(true)},()=>{mine.del=null}));
}
/* सिर्फ़ ज़रूरी हिस्सा दोबारा बनाएँ, ताकि लिखते समय input न मिटे */
let enqHold=false;
function softRender(){
  const a=document.activeElement;
  if(a&&a.matches&&a.matches('input,textarea,select')&&a.id&&a.id!=='cin')return nav();
  const r=route();
  if(r==='enquiry'&&(enqHold||['f-name','f-need','f-ph','f-city'].some(i=>{const e=$('#'+i);return e&&e.value!==e.defaultValue})))return nav(); // भेजते समय और "मिल गई ✅" वाली screen न मिटे
  if(r==='chat'){if($('#chatwrap'))return drawChatHead();}
  render(true);
}
function notify(title,body){
  try{if(!('Notification' in window)||Notification.permission!=='granted'||!document.hidden)return;
    navigator.serviceWorker?.getRegistration().then(g=>g?g.showNotification(title,{body:String(body||'').slice(0,120),icon:'icon-192.png',tag:'pathora-chat'}):new Notification(title,{body}))}catch(e){}
}
async function askNotify(){
  if(!('Notification' in window))return toast(T('This browser does not support notifications','यह browser notification नहीं देता'));
  const p=await Notification.requestPermission();toast(p==='granted'?T('🔔 Notifications on ✓','🔔 Notification चालू ✓'):T('Notification permission not given','Notification की अनुमति नहीं मिली'));render(true);
}
const notifyBtn=()=>('Notification' in window&&Notification.permission==='default')?`<button class="btn s o" data-notify>${T('🔔 Turn on message notifications','🔔 नए संदेश की Notification चालू करें')}</button>`:'';
async function login(){
  if(!configured){toast(T('Fill firebase-config.js first','पहले firebase-config.js भरें'));return}
  try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){if(e.code!=='auth/popup-closed-by-user')toast(T('Login failed, please try again','Login नहीं हो सका, फिर कोशिश करें'))}
}
/* Logout: इस phone से निजी चीज़ें (टेस्ट के जवाब, आख़िरी पेज) हटाएँ और memory साफ़ करने को पेज दोबारा खोलें */
function wipeLocal(){try{Object.keys(localStorage).filter(k=>/^(pTests_|pTestInv_|pStream$|pLast$)/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}}
async function logout(){lockTeam();await signOut(auth);wipeLocal();toast(T('Logged out. Your test results are cleared from this phone.','Logout हो गया। इस phone से आपके टेस्ट के नतीजे भी हट गए।'),2500);
  setTimeout(()=>{history.replaceState(null,'',location.pathname);location.reload()},1300)}
const loginBox=t=>`<div class="panel empty"><div style="font-size:40px">🔐</div><p>${t}</p><button class="btn gbtn" data-login>${T('Login with Google','Google से Login करें')}</button><p class="note" style="margin-top:14px">${T('Login only so that your requests, chats and reports are visible to you alone.','Login सिर्फ़ इसलिए ताकि आपकी Request, Chat और रिपोर्ट सिर्फ़ आपको दिखे।')}</p></div>`;

/* ---------- routing, ऊपर का header और नीचे का tab bar ---------- */
const route=()=>{const r=location.hash.replace('#','').split('/')[0];return r==='consultants'?'experts':r};
const BTABS=[['','🏠',['Home','होम']],['chat','💬',['Chat','Chat']],['call','📞',['Call','Call']],['services','🧭',['Services','सेवाएँ']]];
function nav(){
  const r=route(),c=mine.chat,unread=c&&c.lastBy==='t'&&(c.lastAt||0)>(c.seenS||0);
  const rt=r==='expert'?'experts':r;
  $('#bnav').innerHTML=BTABS.map(([h,i,t])=>`<a href="#${h}" class="${rt===h?'on':''}${h==='chat'&&unread?' dot2':''}"><i>${i}</i><span>${L(t)}</span></a>`).join('');
  $('#bnav').hidden=r==='team'||r==='me'||r==='help';document.body.classList.toggle('noBnav',r==='team'||r==='me'||r==='help');
  $$('button[data-lang]').forEach(b=>b.classList.toggle('on',b.dataset.lang===LANG));
  document.body.classList.toggle('freeMode',FREE());
  const w=$('#wchip');if(w){w.hidden=!uid||FREE()||PLAY;w.querySelector('b').textContent=rupee(mine.wallet?.bal||0)}
  const hv=$('#hav');if(hv){const ini=me?esc(String(me.displayName||me.email||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()):'';
    hv.innerHTML=me?`<span class="ini">${ini}</span>`+(me.photoURL?`<img src="${esc(me.photoURL)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:''):`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="46" r="19" fill="#fff"/><path d="M24 100a36 32 0 0 1 72 0Z" fill="#fff"/></svg>`;
    hv.classList.toggle('pic',!!me)}
}
let backHash='';
function render(soft,force){
  const r=route();nav();
  try{localStorage.setItem('pLast',location.hash)}catch(e){}
  if(r!=='me'&&r!=='help')backHash=location.hash;
  if(!soft){closeEd();enqHold=false}
  if(r!=='chat'){leaveChat();chat.mini=false}
  if(r!=='team')stopTeamChat();
  if(r!=='xp')stopXp();
  const v={free:vFree,ca:vCa,papers:vPapers,freebooks:vFbooks,enquiry:vEnquiry,my:vMy,team:vTeam,experts:vCons,call:vCons,expert:vExpert,chat:vChat,book:vBook,news:vNews,help:vHelp,guides:vGuides,guide:vGuide,n:vNewsItem,ppt:vPpt,stories:vStories,story:vStory,books:vBooks,ncert:vNcert,lg:vLive,ns:vNs,plans:vPlans,services:vServices,me:vMe,report:vReport,xp:vXp,join:vJoin,test:vTest,tests:vTests,t:vTake,delete:vDel}[r]||vHome;
  if(soft&&r==='team'&&!force)return;
  $('#app').innerHTML=(GATED.includes(r)&&configured&&!uid)?vGate(r):v();if(!soft)window.scrollTo(0,0);
  if(r==='team'&&teamOpen()){teamBody();payCount()}
  if(r==='experts'||r==='call')drawCons();
  if(r==='report')drawReport();
  if(r==='')drawHomeCons();
  if(r==='')loadNews();
  document.body.classList.toggle('onHome',r==='');document.body.classList.toggle('callPg',r==='call');document.body.classList.toggle('noInst',r!==''&&r!=='me');document.body.classList.toggle('work',['team','xp','t','test'].includes(r));
  document.body.classList.toggle('sheet',r==='me'||r==='help');document.body.classList.toggle('sheetR',r==='help');
  if(r==='chat')startChat();
  if(r==='book')drawFile();
  if(r==='chat')drawCexp();
  if(r==='news'||r==='n'||['guides','guide','stories','story','books','lg','ns'].includes(r))loadNews();
  if(['','guides','stories','story'].includes(r))drawWp();
  if(r==='story')drawStory();
  if(r==='books')bChip();
  if(r==='ncert')drawNcert();
  if(r==='freebooks'&&!soft){const e=$('#au-'+(location.hash.split('/')[1]||'x').replace(/\W/g,''));if(e)setTimeout(()=>e.scrollIntoView(),60)}
  if(r==='papers')drawPapers();
  if(r==='ca'){drawCa();loadCa()}
  if(r==='xp')xpBody();
  if(r==='test')drawTest();
  if(r==='tests'||r==='t')loadTests().then(()=>{drawTests();drawTake()}).catch(()=>{const E=$('#tslist')||$('#tkbox');if(E)E.innerHTML=tsErr()});
  closeDeck();
  if(r==='ppt'||r==='guide')loadPpt().then(()=>{drawPptLib();drawGuidePpt()}).catch(()=>{const E=$('#pptlist');if(E)E.innerHTML=pptErr()});
  if($('#pin1'))$('#pin1').focus();
}
addEventListener('hashchange',()=>{if(typingNow())document.activeElement.blur();render()}); // पन्ना बदलने से पहले keyboard बंद
if(history.state?.conv)history.replaceState(null,'');
/* फ़ोन का back बटन: पहले खुला panel, फिर chat बंद हो; पेज न छूटे */
const convPush=()=>{if(!history.state?.conv)history.pushState({conv:1},'')};
addEventListener('popstate',()=>{
  if(history.state?.conv||document.body.classList.contains('incall'))return;const r=route(),b=r==='xp'&&xp.cid?$('[data-xback]'):r==='team'&&team.cid?$('[data-convback]'):null;if(!b)return;
  const S=$('#tsendf'),F=$('#tfile.on');if(S?.innerHTML||F){if(S)S.innerHTML='';F?.classList.remove('on');convPush();return}
  b.click();
});
/* keyboard खुलने पर chat बची हुई जगह में ही रहे */
{const V=window.visualViewport,f=()=>{const d=document.documentElement.style;d.setProperty('--vvh',V.height+'px');d.setProperty('--vvt',V.offsetTop+'px');const M=$('.chat.full #msgs');if(M&&document.activeElement?.id==='cin')M.scrollTop=M.scrollHeight};if(V){V.addEventListener('resize',f);V.addEventListener('scroll',f);f()}}
/* iPhone Safari कभी-कभी keyboard बंद होने के बाद या scroll पर नीचे की पट्टी को बीच में अटका देता है।
   पट्टी जहाँ होनी चाहिए वहाँ से कितनी ऊपर है, यह नापकर उसे वापस नीचे रखते हैं। keyboard खुला हो तो कुछ नहीं करते */
const typingNow=()=>{const e=document.activeElement;return !!e&&(e.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)&&!/^(checkbox|radio|button|submit|range|file)$/.test(e.type))};
{const V=window.visualViewport;if(V){const P=document.createElement('i');P.id='vprobe';P.setAttribute('aria-hidden','true');document.body.appendChild(P);let q=0,tm=0;
  const fix=()=>{q=0;const gap=typingNow()||Math.abs(V.scale-1)>.02?0:Math.round(V.offsetTop+V.height-P.getBoundingClientRect().bottom),on=gap>40,d=document.documentElement;
    d.classList.toggle('vfix',on);if(on){d.style.setProperty('--vgap',gap+'px');d.style.setProperty('--vtop',Math.round(V.offsetTop)+'px')}};
  const go=()=>{if(!q)q=requestAnimationFrame(fix);clearTimeout(tm);tm=setTimeout(fix,350)};
  V.addEventListener('resize',go);V.addEventListener('scroll',go);addEventListener('scroll',go,{passive:true});for(const e of ['focusout','focusin','hashchange','pageshow','orientationchange'])addEventListener(e,go)}}
/* index.html के स्थिर हिस्से (footer, install बटन) की भाषा */
function staticText(){
  $('#foot').innerHTML=`<div><b class="en">ConsultBaat</b><br>CAREER • CLARITY • DIRECTION<br><b>Can't see the way? Aao, baat karein.</b><br>Research and Data-based guidance for career, education and life decisions.</div>
  <div style="max-width:520px">${T('ConsultBaat offers guidance and information; the final decision is always the student\'s and the family\'s. Your details are seen only by the ConsultBaat team and used only to contact you. ConsultBaat is a private service. It is not a government app and does not represent any government body. Exam and job information comes from official websites and news; always check it on the official website.','ConsultBaat मार्गदर्शन और जानकारी देता है; अंतिम निर्णय छात्र और परिवार का होता है। आपकी जानकारी सिर्फ़ ConsultBaat टीम देखती है और सिर्फ़ आपसे संपर्क करने के लिए इस्तेमाल होती है। ConsultBaat एक निजी सेवा है। यह सरकारी app नहीं है और किसी सरकारी संस्था से जुड़ा नहीं है। परीक्षा और नौकरी की जानकारी आधिकारिक website और ख़बरों से आती है; उसे आधिकारिक website पर ज़रूर जाँचें।')} <a href="privacy.html">Privacy Policy</a><br>${T('Contact','संपर्क')}: <a href="mailto:indiavikram2000@gmail.com">indiavikram2000@gmail.com</a> · ${T('Delhi','दिल्ली')}</div>`;
  $('#inst').textContent=T('📲 Get app','📲 App डाउनलोड');$('#inst').hidden=isApp();
  $('#wchip').title=T('Wallet','Wallet');$('#hav').title=T('My profile','मेरी Profile');$('#hhelp').title=T('Help & support','मदद और Support');
}

/* ---------- Home (app जैसा) ---------- */
const STEPS=[[['Open ConsultBaat','ConsultBaat खोलें'],['On the app or website.','App या website पर।']],
 [['Choose a category','Category चुनें'],['Education, career, govt jobs, relationship, wellness…','शिक्षा, करियर, सरकारी नौकरी, रिश्ते, सेहत…']],
 [['Choose an expert or tell us your problem','Expert चुनें या अपनी समस्या बताएँ'],['Pick an expert yourself, or ConsultBaat assigns the right one.','ख़ुद expert चुनें, या ConsultBaat सही expert देगा।']],
 [['Chat, call or video','Chat, Call या Video'],['Talk only inside ConsultBaat: safe and private.','सिर्फ़ ConsultBaat के अंदर बात: सुरक्षित और निजी।']],
 [['Get guidance','मार्गदर्शन पाएँ'],['Clear next steps, PPTs, plans and your report.','साफ़ अगले क़दम, PPT, plan और आपकी report।']],
 [['Rate your expert','Expert को rating दें'],['Your feedback keeps quality high.','आपका feedback quality बनाए रखता है।']]];
/* ---------- Session / slot booking: अलग page ---------- */
function vBook(){
  const head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← ${T('Home','होम')}</a><div class="phead"><div><h2>📅 ${T('Book a session','Session Booking')}</h2></div><img src="${UI('booking')}" alt=""></div>
   <p class="note" style="margin:0 0 14px">${T('Choose an expert, then pick a day and time. We confirm in chat.','Expert चुनें, फिर दिन और समय। टीम Chat में पक्का करेगी।')}</p><div id="bcons"></div>`;
  if(configured&&ready&&!uid)return head+loginBox(T('Please login to book a session.','Session book करने के लिए पहले Login करें।'))+`</div></div>`;
  if(uid&&mine.intake!==undefined&&!slotOk(mine.intake)&&!mine.intake?.day)chat.fileEd=true;
  return head+`<div id="cfile"></div></div></div>`;
}
/* ---------- तस्वीरें (img/u) ---------- */
const UI=n=>`img/u/${n}.svg`;
const pastel=bg=>String(bg).split(',').map(c=>c.trim()+'30').join(',');
const GIMG={stream10:'right-direction',nda:'goals',govt:'hiring',after12:'graduation',stress:'mindfulness',rel:'together',biz:'business-plan',agri:'watering-plants',
 kalam:'science',ansar:'studying',marykom:'athletes-training',kalpana:'astronaut',manjhi:'journey',lijjat:'business-shop',kurien:'farming'};
const NIMG={story:'success',job:'hiring',result:'success',admit:'booking',exam:'exam-prep',edu:'education',career:'right-direction',love:'couple',well:'meditation',life:'personal-goals',biz:'startup-life',agri:'farm-girl',all:'newspaper'};
const DIMG={edu:'education',adm:'exam-prep',gov:'job-hunt',love:'couple',well:'meditation',life:'personal-goals',biz:'startup-life',agri:'farm-girl'};
/* ---------- App install: Android पर सीधा, iPhone पर तरीका बताओ; install होने पर छिप जाए ---------- */
const instSet=()=>{try{localStorage.setItem('pInst','1')}catch(e){}};
const inApp=()=>['standalone','minimal-ui','fullscreen'].some(m=>matchMedia(`(display-mode: ${m})`).matches)||navigator.standalone===true||document.referrer.startsWith('android-app://');
function isApp(){return inApp()||localStorage.getItem('pInst')==='1'}
/* App एक बार खुली या phone में मिली, तो browser में भी "Get app" बटन न दिखे */
if(inApp())instSet();
else navigator.getInstalledRelatedApps?.().then(a=>{if(a.length&&!isApp()){instSet();$('#inst').hidden=true;render(true)}}).catch(()=>{});
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function doInstall(){
  if(window._defInst){const d=window._defInst;window._defInst=null;d.prompt();const r=await d.userChoice.catch(()=>null);if(r&&r.outcome==='accepted'){localStorage.setItem('pInst','1');render(true)}return}
  const box=document.createElement('div');box.className='ibox';box.innerHTML=`<div class="panel"><img src="${UI('app-installation')}" alt=""><h3>📲 ${T('Install ConsultBaat','ConsultBaat इंस्टॉल करें')}</h3>
   ${isIOS()?`<ol><li>${T('Open this page in <b>Safari</b>','यह पेज <b>Safari</b> में खोलें')}</li><li>${T('Tap the <b>Share</b> button ⬆️ at the bottom','नीचे <b>Share</b> बटन ⬆️ दबाएँ')}</li><li>${T('Tap <b>Add to Home Screen</b>','<b>Add to Home Screen</b> दबाएँ')}</li></ol>`
   :`<ol><li>${T('Tap the browser menu <b>⋮</b> (top right)','Browser का menu <b>⋮</b> (ऊपर दाएँ) दबाएँ')}</li><li>${T('Tap <b>Install app</b> or <b>Add to Home screen</b>','<b>Install app</b> या <b>Add to Home screen</b> दबाएँ')}</li></ol>`}
   <button class="btn y" style="width:100%" data-iclose>${T('OK','ठीक है')}</button></div>`;
  box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-iclose]'))box.remove()});document.body.appendChild(box);
}
const instBan=()=>isApp()?'':`<button class="iban" data-install><img src="${UI('app-installation')}" alt=""><span><b>${T('Install the ConsultBaat app','ConsultBaat App इंस्टॉल करें')}</b><small>${T('Free · opens in one tap','मुफ़्त · एक tap में खुलेगा')}</small></span><em>📲</em></button>`;
/* ---------- नौकरी व खबरें: news.json हर कुछ घंटे में GitHub Action Google News से अपने-आप बनाता है ---------- */
let news=null,newsF='all';
const NCOV={story:['🌟','#b45309,#fcd34d'],job:['💼','#2f6fdc,#7aa7ff'],result:['🏆','#1f5f3a,#5fae7a'],admit:['🎫','#8a4b12,#e0a050'],exam:['📝','#6b2fa8,#b07ae0'],edu:['🎓','#0f7a7a,#5cc4c4'],career:['🚀','#c2410c,#fb923c'],love:['💞','#be185d,#f9a8d4'],well:['🧘','#0e7490,#67e8f9'],life:['🎯','#7c3aed,#c4b5fd'],biz:['📈','#1e3a8a,#93c5fd'],agri:['🌾','#3f6212,#bef264'],all:['📰','#444,#888']};
const nCov=(c,lbl)=>{const v=NCOV[c]||NCOV.all;return `<div class="ncov pic" style="background:linear-gradient(135deg,${pastel(v[1])})"><img src="${UI(NIMG[c]||NIMG.all)}" alt="" loading="lazy">${lbl?`<span>${lbl}</span>`:''}</div>`};
const nLang=x=>x.g||(/[\u0900-\u097F]/.test(x.t)?'hi':'en');let newsLg='all';
const NCAT={all:['All','सभी'],story:['Success stories','सफलता की कहानियाँ'],job:['Vacancies','भर्ती'],result:['Results','रिज़ल्ट'],admit:['Admit cards','एडमिट कार्ड'],exam:['Exams','परीक्षा'],edu:['Admissions','एडमिशन'],career:['Career','करियर'],love:['Relationships','रिश्ते'],well:['Wellness','सेहत'],life:['Life & growth','जीवन और प्रेरणा'],biz:['Business','Business'],agri:['Agriculture','कृषि']};
function loadNews(force){
  if(news&&!force&&Date.now()-news._at<10*60000)return drawNews();
  fetch('news.json?'+Math.floor(Date.now()/600000)).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{news=newsJoin({...j,_at:Date.now()});drawNews()}).catch(()=>{news=news||{items:[],_at:0,err:1};drawNews()});
}
/* PIB (भारत सरकार) की खबरें app में पूरी खुलती हैं; बाक़ी का सिर्फ़ छोटा brief और link, क्योंकि लेख पर हक़ उसके publisher का है */
const newsJoin=j=>{const g=(j.gov||[]).filter(x=>x&&x.p);j.items=[...g.filter(x=>x.c!=='story'),...(j.items||[])].sort((a,b)=>b.d-a.d);j.stories=[...g.filter(x=>x.c==='story'),...(j.stories||[])];return j};
const nTag=x=>x.p?`<span class="badge nfull">📖 ${T('Read in full here','पूरी यहीं पढ़ें')}</span>`:'';
const NBRIEF={job:['This is about a recruitment. Before applying, check the post, eligibility, age limit, fee and last date.','यह खबर भर्ती के बारे में है। Apply करने से पहले पद, योग्यता, उम्र, फ़ीस और आख़िरी तारीख़ ज़रूर देखें।'],
 result:['This is about a result, merit list or answer key. Keep your roll number ready and see the result only on the official website.','यह खबर result, merit list या answer key के बारे में है। Roll number तैयार रखें और result सिर्फ़ official website पर देखें।'],
 admit:['This is about an admit card. Check your name, photo, exam centre and reporting time on it.','यह खबर admit card के बारे में है। उस पर नाम, photo, परीक्षा केंद्र और पहुँचने का समय जाँच लें।'],
 exam:['This is about an exam. Look for the date, pattern and syllabus.','यह खबर परीक्षा के बारे में है। तारीख़, pattern और syllabus पर ध्यान दें।'],
 edu:['This is about admission or studies. Look for the form dates, eligibility and counselling steps.','यह खबर admission या पढ़ाई के बारे में है। फ़ॉर्म की तारीख़, योग्यता और counselling के चरण देखें।'],
 career:['This is about careers, skills or scholarships.','यह खबर करियर, skill या scholarship के बारे में है।'],
 biz:['This is about business, startups or loan schemes.','यह खबर business, startup या loan योजना के बारे में है।'],
 agri:['This is about farming or schemes for farmers.','यह खबर खेती या किसानों की योजना के बारे में है।'],
 well:['This is about health and wellness. For any illness, ask a doctor.','यह खबर सेहत के बारे में है। बीमारी हो तो डॉक्टर से पूछें।'],
 love:['This is about relationships and family.','यह खबर रिश्तों और परिवार के बारे में है।'],
 life:['This is about life and personal growth.','यह खबर जीवन और आगे बढ़ने के बारे में है।'],
 story:['This is a real person\u2019s success story.','यह किसी की असली सफलता की कहानी है।']};
const nBrief=x=>`<div class="xbox"><b>📝 ${T('In brief','संक्षेप में')}</b><p style="margin:8px 0 0">${NBRIEF[x.c]?L(NBRIEF[x.c])+' ':''}${T(`Published by ${esc(x.s||'a news site')}${x.d?', '+nAgo(x.d):''}.`,`${esc(x.s||'एक news site')} ने ${x.d?nAgo(x.d)+' ':''}छापी।`)}</p></div>`;
const nText=x=>`<div class="ntext" data-pib="${esc(x.p)}"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div><p class="note" style="margin-top:12px">${T('Source','स्रोत')}: ${T('Press Information Bureau (PIB), Government of India','पत्र सूचना कार्यालय (PIB), भारत सरकार')}${x.m?' · '+esc(x.m):''} · <a href="${esc(x.l)}" target="_blank" rel="noopener noreferrer">${T('Original release','मूल विज्ञप्ति')} ↗</a></p>`;
let nFull=null;
function drawText(){
  const E=$('.ntext[data-pib]');if(!E)return;
  const put=()=>{const x=nFull[E.dataset.pib];E.innerHTML=x?x.map(p=>/^\u2022/.test(p)?`<p class="li">${esc(p)}</p>`:`<p>${esc(p)}</p>`).join(''):`<p class="m">${T('The full text is not here. Open the original release below.','पूरा लेख यहाँ नहीं मिला। नीचे से मूल विज्ञप्ति खोलें।')}</p>`};
  if(nFull&&nFull[E.dataset.pib])return put();
  fetch('news-full.json?'+(news&&news.updated||0)).then(q=>q.ok?q.json():Promise.reject(q.status)).then(j=>{nFull=j;if(E.isConnected)put()}).catch(()=>{if(E.isConnected)E.innerHTML=`<p class="m">${T('Could not load. Check your internet.','लोड नहीं हुआ। Internet देखें।')}</p>`});
}
const nid=x=>{let h=7;for(const ch of String(x.l||x.t))h=(h*31+ch.charCodeAt(0))|0;return (h>>>0).toString(36)};
/* परीक्षा पहचानकर official website दिखाओ */
const OFFS=[[/\bupsc\b|यूपीएससी|civil services|सिविल सेवा|\bnda\b|\bcds\b|epfo/i,'UPSC','https://upsc.gov.in'],
 [/\bssc\b|एसएससी|delhi police/i,'SSC','https://ssc.gov.in'],
 [/\bneet\b|नीट/i,'NEET (NTA)','https://neet.nta.nic.in'],
 [/jee adv/i,'JEE Advanced','https://jeeadv.ac.in'],
 [/\bjee\b|जेईई/i,'JEE Main (NTA)','https://jeemain.nta.nic.in'],
 [/\bcuet\b/i,'CUET (NTA)','https://cuet.nta.nic.in'],
 [/ugc.?net|csir.?net|\bnta\b/i,'NTA','https://nta.ac.in'],
 [/\bibps\b/i,'IBPS','https://www.ibps.in'],
 [/\bsbi\b/i,'SBI Careers','https://sbi.co.in/web/careers'],
 [/\brrb\b|railway|रेलवे/i,'Indian Railways','https://indianrailways.gov.in'],
 [/agniveer|अग्निवीर|indian army/i,'Join Indian Army','https://joinindianarmy.nic.in'],
 [/\bnavy\b|नौसेना/i,'Join Indian Navy','https://www.joinindiannavy.gov.in'],
 [/air force|वायुसेना/i,'Indian Air Force (Agnipath Vayu)','https://agnipathvayu.cdac.in'],
 [/\bclat\b/i,'CLAT (Consortium of NLUs)','https://consortiumofnlus.ac.in'],
 [/\bctet\b/i,'CTET','https://ctet.nic.in'],
 [/\bukpsc\b/i,'UKPSC','https://psc.uk.gov.in'],[/\buksssc\b/i,'UKSSSC','https://sssc.uk.gov.in'],
 [/\btnpsc\b/i,'TNPSC','https://www.tnpsc.gov.in'],[/\bbpsc\b/i,'BPSC','https://bpsc.bih.nic.in'],
 [/\buppsc\b/i,'UPPSC','https://uppsc.up.nic.in'],[/\brpsc\b/i,'RPSC','https://rpsc.rajasthan.gov.in'],[/\bhssc\b/i,'HSSC','https://hssc.gov.in']];
const offOf=x=>OFFS.filter(o=>o[0].test(x.t)).slice(0,2);
const nAgo=d=>{const m=Math.max(1,Math.round((Date.now()-d)/60000));return m<60?m+T(' min ago',' मिनट पहले'):m<1440?Math.round(m/60)+T(' h ago',' घंटे पहले'):Math.round(m/1440)+T(' d ago',' दिन पहले')};
function vNewsItem(){
  return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#news">← ${T('All news','सभी खबरें')}</a><div id="nitem"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
}
function drawNewsItem(){
  const E=$('#nitem');if(!E||!news)return;
  const id=decodeURIComponent(location.hash.split('/')[1]||''),all=news.items||[],x=[...all,...(news.guides||[]),...(news.books||[]),...(news.stories||[])].find(i=>nid(i)===id);
  if(!x){E.innerHTML=`<div class="panel empty">${T('This news is no longer available.','यह खबर अब उपलब्ध नहीं है।')} <a href="#news">${T('See latest news →','ताज़ा खबरें देखें →')}</a></div>`;return}
  const off=offOf(x),ok=/^https:\/\//.test(String(x.l||''));
  const rel=all.filter(i=>i!==x&&(off.length?off.some(o=>o[0].test(i.t)):i.c===x.c)).slice(0,5);
  E.innerHTML=`<div class="nbig">${nCov(x.c,L(NCAT[x.c]||NCAT.all))}</div>
   <h2 style="margin:16px 0 6px;line-height:1.35">${esc(x.t)}</h2><p class="m" style="margin:0 0 14px">${esc(x.s||'')}${x.d?' · '+nAgo(x.d):''}</p>
   ${x.p?nText(x):nTag(x)+nBrief(x)}
   <div class="acts2" style="margin-top:14px">${ok&&!x.p?`<a class="btn y" href="${esc(x.l)}" target="_blank" rel="noopener noreferrer">📰 ${T('Read full news','पूरी खबर पढ़ें')} ↗</a>`:''}${off.map(o=>`<a class="btn o" href="${o[2]}" target="_blank" rel="noopener noreferrer">🏛️ ${esc(o[1])} ${T('official website','official website')} ↗</a>`).join('')}</div>
   <p class="note" style="margin-top:14px">${x.p?T('Always confirm dates and eligibility on the official website before you apply.','Apply करने से पहले तारीख़ और योग्यता official website पर ज़रूर जाँचें।'):T('This is a news headline from Google News. Dates, fees and eligibility can change: always confirm on the official website before you apply.','यह Google News से ली गई खबर है। तारीख़, फ़ीस और योग्यता बदल सकती है: apply करने से पहले official website पर ज़रूर जाँचें।')}</p>
   <div class="band" style="margin-top:16px"><div><h2>${T('Need help with this?','इसमें मदद चाहिए?')}</h2><div>${T('Ask a ConsultBaat expert: eligibility, preparation, form filling.','ConsultBaat expert से पूछें: योग्यता, तैयारी, फ़ॉर्म भरना।')}</div></div><a class="btn d" href="#book">📅 ${T('Book a session','Session Booking')}</a></div>
   ${rel.length?`<div class="shead"><h2>${T('Related news','इससे जुड़ी खबरें')}</h2></div><div class="nlist">${rel.map(nRow).join('')}</div>`:''}
   ${ok&&!x.p?`<a class="btn y" style="width:100%;margin-top:18px" href="${esc(x.l)}" target="_blank" rel="noopener noreferrer">📰 ${T('Open the full news','पूरी खबर खोलें')} ↗</a>`:''}`;
  drawText();
}
const nRow=x=>`<a class="panel nitem" href="#n/${nid(x)}">${nCov(x.c,'')}<div class="ntx"><span class="badge">${L(NCAT[x.c]||NCAT.all)}</span>${nTag(x)}<b>${esc(x.t)}</b><span class="m">${esc(x.s||'')}${x.d?' · '+nAgo(x.d):''}</span></div></a>`;
function vNews(){
  return `<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← ${T('Home','होम')}</a><div class="phead"><div><h2>📰 ${T('Latest news','ताज़ा खबरें')}</h2><p class="m" style="margin:0">${T('Updated every hour','हर घंटे नई खबरें')}</p></div><img src="${UI('newspaper')}" alt=""></div>
   <p class="m" style="margin:0 0 12px;display:none">${T('News for every ConsultBaat category: vacancies, forms (like IIT JEE, NEET), results, relationships, wellness, inspiring stories, business and agriculture. Updated automatically from Google News every hour. Always check the official website before applying.','ConsultBaat की हर category की खबरें: भर्ती, फ़ॉर्म (जैसे IIT JEE, NEET), रिज़ल्ट, रिश्ते, सेहत, प्रेरक कहानियाँ, business और कृषि। Google News से हर घंटे अपने-आप। Apply करने से पहले हमेशा official website ज़रूर देखें।')}</p>
   <div class="chips" style="margin-bottom:8px">${[['all',T('Both languages','दोनों भाषा')],['hi','हिंदी'],['en','English']].map(([k,t])=>`<button class="chip ${newsLg===k?'on':''}" data-nlg="${k}">${t}</button>`).join('')}</div>
   <div class="chips" style="margin-bottom:12px">${['full',...Object.keys(NCAT)].map(k=>`<button class="chip ${newsF===k?'on':''}" data-ncat="${k}">${k==='full'?T('📖 Full in app','📖 App में पूरी'):L(NCAT[k])}</button>`).join('')}</div>
   <div id="nlist"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div>
   <div class="band" style="margin-top:20px"><div><h2>${T('Confused which one to apply for?','कौनसी भर्ती चुनें, उलझन है?')}</h2><div>${T('Ask a ConsultBaat expert or ConsultBaat AI in chat.','ConsultBaat expert या ConsultBaat AI से Chat में पूछें।')}</div></div><a class="btn d" href="#chat">💬 ${T('Ask now','अभी पूछें')}</a></div></div></div>`;
}
function drawHomeNews(){
  const H=$('#hnews');if(!H||!news)return;
  const src=(news.items||[]),seen={},it=[];for(const x of src){if((seen[x.c]=(seen[x.c]||0)+1)<=2)it.push(x);if(it.length>=12)break}
  H.innerHTML=it.length?`<div class="shead"><h2>📰 ${T('Latest news','ताज़ा खबरें')}</h2><a href="#news">${T('View all','सभी देखें')}</a></div><div class="hscroll">${it.map(x=>`<a class="panel ncard" href="#n/${nid(x)}">${nCov(x.c,L(NCAT[x.c]))}<div class="gtx"><b>${esc(x.t)}</b><span class="m">${esc(x.s||'')}</span></div></a>`).join('')}</div>`:'';
}
function drawNews(){
  drawHomeNews();drawNewsItem();drawGuideExtras();
  const E=$('#nlist');if(!E||!news)return;
  const it=(news.items||[]).filter(x=>(newsF==='all'||(newsF==='full'?x.p:x.c===newsF))&&(newsLg==='all'||nLang(x)===newsLg));
  const ago=d=>{const m=Math.max(1,Math.round((Date.now()-d)/60000));return m<60?m+T(' min ago',' मिनट पहले'):m<1440?Math.round(m/60)+T(' h ago',' घंटे पहले'):Math.round(m/1440)+T(' d ago',' दिन पहले')};
  const safe=u=>/^https:\/\//.test(String(u||''))?u:'#news';
  E.innerHTML=it.length?`<div class="nlist">${it.slice(0,60).map(nRow).join('')}</div>`
   +(news.updated?`<p class="m" style="margin-top:10px">${T('Updated','अपडेट')}: ${ago(news.updated)}</p>`:'')
   :`<div class="panel empty">${news.err?T('News could not load. Check your internet and try again.','खबरें लोड नहीं हो सकीं। इंटरनेट देखकर फिर कोशिश करें।'):T('No news in this section right now.','इस हिस्से में अभी कोई खबर नहीं है।')}</div>`;
}
/* ---------- मदद और Support (header में दाएँ 🎧) ---------- */
const FAQ=[[['Is my chat private?','क्या मेरी Chat निजी है?'],['Yes. Only you, the ConsultBaat team and the expert you talk to can see it. A paid 1-to-1 chat is deleted for everyone as soon as it ends; only the bill stays. Phone numbers and other contact details are blocked in chat for your safety.','हाँ। इसे सिर्फ़ आप, ConsultBaat टीम और वह expert देख सकते हैं जिनसे आप बात करते हैं। Paid 1-to-1 chat पूरी होते ही सबके पास से हट जाती है; सिर्फ़ बिल रहता है। आपकी सुरक्षा के लिए chat में फ़ोन नंबर और दूसरे contact details बंद हैं।']],
 [['How do I book a session?','Session कैसे book करें?'],['Tap Book Session on Home, choose your day, time and chat / call / video. The team confirms your slot in chat.','Home पर Session Booking दबाएँ, दिन, समय और Chat / Call / Video चुनें। टीम chat में आपका slot पक्का करेगी।']],
 [['Who are the experts?','Experts कौन हैं?'],['Teachers, counsellors and mentors checked by the ConsultBaat team before they join.','शिक्षक, counsellor और mentor, जिन्हें जोड़ने से पहले ConsultBaat टीम जाँचती है।']],
 [['Payment issue or refund?','Payment में दिक्कत या refund?'],['Write to us in Support chat with the date and amount. The team will check and reply.','Support chat में तारीख़ और रक़म लिखकर बताएँ। टीम जाँचकर जवाब देगी।']]];
/* Account delete: user request भेजता है, टीम सारा डेटा मिटाती है (Play Store की शर्त) */
function vDel(){
  const d=mine.del,bal=mine.wallet?.bal||0;
  const head=`<div class="wrap pg" style="max-width:720px"><a class="back" href="#me">← ${T('Settings','Settings')}</a><h2>🗑️ ${T('Delete my account','मेरा Account Delete करें')}</h2>`;
  if(!uid)return head+loginBox(T('Login with the account you want to delete.','जिस account को delete करना है, उसी से Login करें।'))+`<p class="note" style="margin-top:14px"><a href="delete-account.html">${T('Cannot login? See other ways','Login नहीं हो रहा? दूसरे तरीके देखें')}</a></p></div>`;
  if(d?.status==='wiped')return head+`<div class="panel empty">✅ ${T('Your ConsultBaat data has been deleted. Your login will be removed soon.','आपका ConsultBaat डेटा मिटा दिया गया है। आपका login भी जल्द हटा दिया जाएगा।')}</div></div>`;
  if(d)return head+`<div class="panel"><h3>⏳ ${T('Request received','Request मिल गई')}</h3><p>${T('Sent on','भेजी गई')}: <b>${fmtDT(d.at)}</b>. ${T('The team will delete your account and data within 30 days.','टीम 30 दिनों के अंदर आपका account और डेटा मिटा देगी।')}</p><button class="btn o" data-delcancel>${T('Keep my account (cancel request)','Account रहने दें (request रद्द करें)')}</button></div></div>`;
  return head+`<div class="panel"><p><b>${T('What will be deleted','क्या मिटेगा')}</b><br>${T('Your login, enquiry, report, chats, student file, plan, wallet, ratings, feedback and expert application.','आपका login, enquiry, रिपोर्ट, chats, Student File, Plan, Wallet, ratings, feedback और expert application।')}</p>
   <p><b>${T('What we keep','क्या रखा जाएगा')}</b><br>${T('Payment and booking records needed for accounts. Your name is removed from booking records.','हिसाब के लिए ज़रूरी payment और booking के records। Booking records से आपका नाम हटा दिया जाता है।')}</p>
   ${bal>0?`<p class="note" style="border-left:4px solid var(--red)">⚠ ${T(`Your wallet has ${rupee(bal)}. The team will contact you about it before deleting.`,`आपके Wallet में ${rupee(bal)} है। Delete करने से पहले टीम इसके बारे में आपसे संपर्क करेगी।`)}</p>`:''}
   <button class="btn y" data-delreq>${T('Request account deletion','Account delete की request भेजें')}</button></div></div>`;
}
async function sendDel(){
  if(!uid||!confirm(T('Delete your ConsultBaat account and data? This cannot be undone after the team deletes it.','अपना ConsultBaat account और डेटा मिटाएँ? टीम के मिटाने के बाद यह वापस नहीं आएगा।')))return;
  try{await withTimeout(db.doc('delreq/'+uid).set({at:Date.now(),email:String(me?.email||'').toLowerCase(),name:String(meName()),status:'new'}));toast(T('Request sent ✓','Request भेज दी ✓'))}
  catch(e){toast(T('Could not send. Please email us instead.','भेजी नहीं जा सकी। कृपया हमें email करें।'))}
}
async function cancelDel(){
  try{await withTimeout(db.doc('delreq/'+uid).del());toast(T('Cancelled. Your account stays ✓','रद्द हो गई। आपका account रहेगा ✓'))}catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
}
/* टीम: account delete की requests */
function drawDels(){
  const B=$('#tbody');if(!B)return;B.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;
  db.collection('delreq').get().then(q=>{team.dels=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.at||0)-(b.at||0));
    if(route()!=='team'||team.tab!=='del')return;
    B.innerHTML=`<p class="note" style="margin-top:12px">${T('Finish each request within 30 days. If the wallet has money, talk to the person about a refund first.','हर request 30 दिनों के अंदर पूरी करें। Wallet में पैसा हो तो पहले refund की बात करें।')}</p>`+(team.dels.length?`<div class="list" style="margin-top:12px">${team.dels.map(d=>`<div class="panel"><b>${esc(d.name||'')}</b> · ${esc(d.email||'')}<br><span class="m">${fmtDT(d.at)} · ID ${esc(d.id)}</span>${d.status==='wiped'
      ?`<p>✅ ${T('Data deleted. Last step: in Firebase Console → Authentication → Users, search this email, delete the user, then press Done.','डेटा मिट गया। आख़िरी काम: Firebase Console → Authentication → Users में यह email खोजें, user को delete करें, फिर "हो गया" दबाएँ।')}</p><a class="btn s o" target="_blank" rel="noopener" href="https://console.firebase.google.com/project/${esc(firebaseConfig.projectId)}/authentication/users">Firebase Console</a> <button class="btn s y" data-deldone="${esc(d.id)}">${T('Done','हो गया')}</button>`
      :`<div style="margin-top:10px"><button class="btn s y" data-delwipe="${esc(d.id)}">🗑️ ${T('Delete all data','सारा डेटा मिटाएँ')}</button></div>`}</div>`).join('')}</div>`:`<div class="panel empty" style="margin-top:12px">${T('No delete requests.','Delete की कोई request नहीं।')}</div>`)})
  .catch(()=>{B.innerHTML=`<div class="panel empty" style="margin-top:12px">${T('Could not load. Publish the new firestore.rules.','लोड नहीं हुआ। नए firestore.rules Publish करें।')}</div>`});
}
async function wipeUser(id){
  const d=(team.dels||[]).find(x=>x.id===id);if(!d)return;
  try{
    const w=await withTimeout(db.doc('wallet/'+id).get()),bal=w.exists?+w.data().bal||0:0;
    if(!confirm(T(`Permanently delete ALL data of ${d.name} (${d.email})? This cannot be undone.`,`${d.name} (${d.email}) का सारा डेटा हमेशा के लिए मिटाएँ? यह वापस नहीं आएगा।`)+(bal>0?'\n\n⚠ '+T(`Wallet has ${rupee(bal)}. Refund it first.`,`Wallet में ${rupee(bal)} है। पहले refund करें।`):'')))return;
    toast(T('Deleting…','मिटा रहे हैं…'),20000);
    const paths=async(c,q)=>(await q).docs.map(x=>c+'/'+x.id);
    const [fl,ms,cs,rv,ss,bk]=await Promise.all([paths('chats/'+id+'/files',db.collection('chats/'+id+'/files').get()).catch(e=>{if(e.code==='permission-denied')return [];throw e}),paths('chats/'+id+'/msgs',db.collection('chats/'+id+'/msgs').get()),paths('calls/'+id+'/c',db.collection('calls/'+id+'/c').get()),
      paths('reviews',db.collection('reviews').whereGet('uid',id)),paths('sess',db.collection('sess').whereGet('uid',id)),paths('book',db.collection('book').whereGet('uid',id))]);
    const ex=async(c,q)=>paths(c,q).catch(e=>{if(e.code==='permission-denied')return [];throw e});
    const bl=await ex('bills',db.collection('bills').whereGet('uid',id)),fbk=(await paths('feedback',db.collection('feedback').get())).filter(p=>p.startsWith('feedback/'+id+'_')),ch=await db.doc('chats/'+id).get(),cd=ch.exists?ch.data():{};
    const nw=(await ex('bills',db.collection('bills').whereGet('uid',id)).then(()=>db.collection('uses').get()).then(()=>1,()=>0))?['uses/'+id,'appreviews/'+id,...[cd.sessAt,cd.liveAt].filter(Boolean).map(n=>'chats/'+id+'/paid/'+n)]:[];
    const ops=[...nw,...fbk,...fl,...ms,...cs,...rv,...ss,...['chats','calls','enquiries','reports','notes','wallet','subs','payreq','intake','aireps','apply','feedback'].map(c=>c+'/'+id)].map(p=>[p,null,'del']);
    [...bk,...bl].forEach(p=>ops.push([p,{name:'Deleted user'},'set']));
    ops.push(['delreq/'+id,{status:'wiped'},'set']); // सबसे आख़िर में, ताकि बीच में रुके तो request दिखती रहे
    for(let i=0;i<ops.length;i+=400)await db.batch(ops.slice(i,i+400));
    team.rows=null;team.pays=null;team.subs=null;sessSynced=false;syncSess();
    toast(T('All data deleted ✓','सारा डेटा मिट गया ✓'));
  }catch(e){console.warn('wipe',e);toast(T('Not finished. Press the button again.','पूरा नहीं हुआ। बटन फिर से दबाएँ।'),6000)}
  drawDels();
}
async function delDone(id){
  if(!confirm(T('Have you deleted this user in Firebase Console → Authentication?','क्या आपने Firebase Console → Authentication में इस user को delete कर दिया?')))return;
  try{await withTimeout(db.doc('delreq/'+id).del());toast(T('Finished ✓','पूरा हुआ ✓'))}catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
  drawDels();
}
function vHelp(){
  const row=(h,i,t)=>`<a class="li" href="${h}"><i>${i}</i><span>${t}</span><b>›</b></a>`;
  return `<div class="sbar"><a class="sback" href="#" data-sback aria-label="${T('Back','वापस')}">‹</a><h1>${T('Help & support','मदद और Support')}</h1></div><div class="wrap pg sheetpg" style="max-width:720px">
  ${meCard(true)}
  <div class="tiles"><a href="#report"><i>📋</i>${T('My report','मेरी रिपोर्ट')}</a><a href="#my"><i>📄</i>${T('My requests','मेरी Requests')}</a><a href="#plans"><i>👛</i>${T('My wallet','मेरा Wallet')}</a><a href="#chat"><i>🤖</i>${T('ConsultBaat AI assistant','ConsultBaat AI सहायक')}</a></div>
  <a class="panel csup" href="#chat"><i>🎧</i><b>${T('Customer support','Customer Support')}</b><span>›</span></a>
  <div class="sec">${T('ACCOUNT & SETTINGS','ACCOUNT और SETTINGS')}</div><div class="list2">
   ${row('#experts','❤️',T('Our experts','हमारे Experts'))}${row('#me','⚙️',T('Settings','Settings'))}${row('privacy.html','🔒',T('Manage my privacy','मेरी Privacy'))}</div>
  <div class="sec">${T('COMMON QUESTIONS','आम सवाल')}</div>
  <div class="list2">${FAQ.filter(f=>!PLAY||!/wallet|recharge|\bupi\b|₹|paid|payment|price|refund/i.test(JSON.stringify(f))).map(([q,a])=>`<details class="li helpq"><summary>${L(q)}</summary><p>${L(a)}</p></details>`).join('')}</div>
  <div id="arbox">${arBox()}</div>
  ${fbBox()}
  <p class="note" style="margin-top:16px">${T('Email','Email')}: <a href="mailto:indiavikram2000@gmail.com">indiavikram2000@gmail.com</a></p></div>`;
}
/* ConsultBaat का review: टीम "दिखाएँ" दबाए तभी Home पर दिखे */
let arS=0,arL=null,arMine;
const arRow=x=>`<div class="rev"><span class="stars">${'★'.repeat(x.stars)}${'☆'.repeat(5-x.stars)}</span> <b>${esc(x.name||'')}</b>${x.text?`<p>${esc(x.text)}</p>`:''}</div>`;
function loadAr(){if(arL||!db)return;arL=[];db.collection('appreviews').whereGet('ok',true).then(q=>{arL=q.docs.map(d=>d.data()).filter(x=>x.stars>=1&&x.stars<=5).sort((a,b)=>(b.at||0)-(a.at||0));drawAr()}).catch(()=>{})}
function drawAr(){const E=$('#hrev');if(!E)return;loadAr();const a=arL||[],av=a.length?a.reduce((n,x)=>n+x.stars,0)/a.length:0;
  E.innerHTML=`<div class="panel" style="margin-top:18px"><h3 style="margin:0">⭐ ${T('Reviews of ConsultBaat','ConsultBaat के Reviews')}${a.length?` <span class="stars">★ ${av.toFixed(1)} <small>(${a.length})</small></span>`:''}</h3>${a.length?`<div class="revs">${a.slice(0,6).map(arRow).join('')}</div>`:''}<a class="btn s y" href="#help" data-arw style="margin-top:10px">${T('Write a review','अपना Review लिखें')}</a></div>`}
function arBox(){
  if(uid&&arMine===undefined){arMine=null;db.doc('appreviews/'+uid).get().then(s=>{if(s.exists){arMine=s.data();arS=arS||arMine.stars;const t=$('#art');if(t&&!t.value){t.value=arMine.text||'';$$('[data-ars]').forEach(x=>x.classList.toggle('on',+x.dataset.ars<=arS))}}}).catch(()=>{})}
  return `<form class="panel fbbox" id="arf"><h3 style="margin:0">⭐ ${T('Review ConsultBaat','ConsultBaat का Review दें')}</h3><div class="m">${T('Your first name and review can be shown to everyone after the team checks it.','टीम के देखने के बाद आपका पहला नाम और review सबको दिख सकता है।')}</div>
   <div class="rstars">${[1,2,3,4,5].map(n=>`<button type="button" class="${n<=arS?'on':''}" data-ars="${n}" aria-label="${n}">★</button>`).join('')}</div>
   <textarea class="in" id="art" maxlength="400" placeholder="${T('How was ConsultBaat for you?','ConsultBaat आपको कैसा लगा?')}">${esc(arMine?.text||'')}</textarea><button class="btn y" type="submit" style="width:100%">${T('Send review','Review भेजें')}</button></form>`}
async function sendAr(){
  const t=($('#art')?.value||'').trim();
  if(!uid)return toast(T('Please login first','पहले Login करें'));if(!arS)return toast(T('Tap the stars first','पहले stars पर tap करें'));if(hasContact(t))return toast(noContactMsg());
  const v={stars:arS,text:t.slice(0,400),name:String(meName()).split(/\s+/)[0].slice(0,40),at:Date.now(),ok:false};
  try{await withTimeout(db.doc('appreviews/'+uid).set(v));arMine=v;toast(T('Thank you! It will show after a quick check ✓','धन्यवाद! जाँच के बाद दिखेगा ✓'),4000)}catch(e){toast(T('Could not send, try again','भेजा नहीं जा सका, फिर कोशिश करें'))}
}
async function rvSet(id,ok){try{await db.doc('appreviews/'+id).set({ok},true);arL=null;drawFb()}catch(e){toast(T('Could not change','बदल नहीं सका'))}}
/* किसने login किया और किसने app phone में लगाई: सिर्फ़ टीम देखे */
let useUid=null;
function markUse(){
  if(!uid||!db||useUid===uid)return;useUid=uid;const id=uid,app=INPLAY?'play':inApp()?'app':'web',k='pUse_'+id,day=new Date().toISOString().slice(0,10)+app;
  try{if(localStorage.getItem(k)===day)return}catch(e){}
  db.doc('uses/'+id).get().then(s=>{const o=s.exists?s.data():null,now=Date.now();return db.doc('uses/'+id).set({name:String(me?.displayName||'').slice(0,80),email:String(me?.email||'').toLowerCase().slice(0,120),first:o?.first||now,last:now,app:app==='web'&&o?.app||app})}).then(()=>{try{localStorage.setItem(k,day)}catch(e){}}).catch(()=>{});
}
function drawUses(){
  const E=$('#uses');if(!E)return;
  db.collection('uses').get().then(q=>{const a=q.docs.map(d=>d.data()).sort((x,y)=>(y.last||0)-(x.last||0)),n=k=>a.filter(x=>x.app===k).length,day=a.filter(x=>x.last>Date.now()-86400000).length;
    E.innerHTML=`<h3>👥 ${T('Who logged in','किसने Login किया')}</h3><div class="pstats"><div><b>${a.length}</b><span>${T('logged in','ने login किया')}</span></div><div><b>${n('app')}</b><span>${T('app from website','website से app')}</span></div><div><b>${n('play')}</b><span>${T('app from Play Store','Play Store से app')}</span></div><div><b>${day}</b><span>${T('in last 24 hours','पिछले 24 घंटे में')}</span></div></div>
    <p class="m">${T('Counted from the day the new rules were published. People who never log in are not counted.','नई rules publish होने के दिन से गिनती। जो login नहीं करते वे इसमें नहीं आते।')}</p>
    ${a.length?`<details><summary><b>${T('See everyone','सबके नाम देखें')}</b></summary>${a.slice(0,300).map(x=>`<div class="app1"><b>${esc(x.name||'—')}</b> <span class="m">${esc(x.email||'')}</span><br><span class="m">${{app:'📱 App',play:'▶️ Play Store',web:'🌐 Website'}[x.app]||''} · ${T('first','पहली बार')} ${fmtD(x.first)} · ${T('last','आख़िरी बार')} ${fmtDT(x.last)}</span></div>`).join('')}</details>`:''}`})
  .catch(()=>{E.innerHTML=`<h3>👥 ${T('Who logged in','किसने Login किया')}</h3><p class="note">${T('Starts after the new Firestore rules are published.','Firebase में नई Rules publish होने के बाद दिखेगा।')}</p>`})
}
/* Feedback: छात्र अपनी राय भेजें, टीम dashboard के "Feedback" tab में देखे */
function fbBox(){
  return `<form class="panel fbbox" id="fbf"><h3 style="margin:0">💡 ${T('Help us improve ConsultBaat','ConsultBaat को बेहतर बनाने में मदद करें')}</h3><div class="m">${T('Tell us what you like or what we should change. It goes straight to the ConsultBaat team.','बताइए क्या अच्छा लगा या क्या बदलना चाहिए। यह सीधे ConsultBaat टीम तक जाता है।')}</div>
   <textarea class="in" id="fbt" maxlength="1000" placeholder="${T('Start typing here…','यहाँ लिखें…')}"></textarea><button class="btn y" type="submit" style="width:100%">${T('Send feedback','Feedback भेजें')}</button></form>`;
}
async function sendFb(){
  const t=($('#fbt')?.value||'').trim();
  if(!uid)return toast(T('Please login first','पहले Login करें'));
  if(t.length<3)return toast(T('Please write a little more','थोड़ा और लिखें'));
  if(hasContact(t))return toast(noContactMsg());
  try{await withTimeout(db.doc('feedback/'+uid).set({t:t.slice(0,1000),name:meName().slice(0,80),at:Date.now()}));$('#fbt').value='';toast(T('Thank you! Feedback sent ✓','धन्यवाद! Feedback भेज दिया ✓'))}
  catch(e){toast(T('Could not send, try again','भेजा नहीं जा सका, फिर कोशिश करें'))}
}
function drawFb(){
  const B=$('#tbody');if(!B)return;B.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;
  const rvP=db.collection('appreviews').get().then(q=>q.docs.map(d=>({id:d.id,...d.data()})).sort((x,y)=>(y.at||0)-(x.at||0))).catch(()=>[]);
  db.collection('feedback').get().then(async q=>{const rv=await rvP,a=q.docs.map(d=>({id:d.id,...d.data()})).sort((x,y)=>(y.at||0)-(x.at||0));
    if(route()!=='team'||team.tab!=='fb')return;
    B.innerHTML=(rv.length?`<div class="panel" style="margin-top:12px"><h3>⭐ ${T('Reviews of ConsultBaat','ConsultBaat के Reviews')}</h3>${rv.map(x=>`<div style="border-top:1px solid var(--ln);padding:8px 0">${arRow(x)}<button class="btn s ${x.ok?'o':'y'}" data-rv${x.ok?'no':'ok'}="${esc(x.id)}">${x.ok?T('Hide','छिपाएँ'):T('Show to everyone','सबको दिखाएँ')}</button></div>`).join('')}</div>`:'')+(a.length?`<div class="list" style="margin-top:12px">${a.map(f=>`<div class="panel"><b>${esc(f.name||'')}</b> <span class="m">· ${fmtDT(f.at)}</span><p style="margin:6px 0 0;white-space:pre-wrap">${esc(f.t||'')}</p></div>`).join('')}</div>`:`<div class="panel empty" style="margin-top:12px">${T('No feedback yet.','अभी कोई feedback नहीं।')}</div>`)})
  .catch(()=>{B.innerHTML=`<div class="panel empty" style="margin-top:12px">${T('Could not load feedback. Deploy the new firestore.rules (see SETUP.md).','Feedback लोड नहीं हुआ। नए firestore.rules deploy करें (SETUP.md देखें)।')}</div>`});
}
/* ---------- Career Guides: छोटे लेख, रंगीन cover के साथ (Home और #guides) ---------- */
const GUIDES=[
 {id:'stream10',ic:'🧭',bg:'#2f6fdc,#7aa7ff',t:['Which stream after Class 10?','10वीं के बाद कौनसी stream चुनें?'],
  s:['Science, Commerce or Arts: how to decide','Science, Commerce या Arts: फ़ैसला कैसे करें'],
  b:[['Choose by interest and strength, not by what friends pick.','दोस्त क्या ले रहे हैं, इससे नहीं, अपनी रुचि और ताक़त से चुनें।'],
     ['Science (PCM): engineering, defence (NDA technical), IT, research. Science (PCB): medical (NEET), nursing, pharmacy, agriculture.','Science (PCM): engineering, defence (NDA technical), IT, research। Science (PCB): medical (NEET), nursing, pharmacy, कृषि।'],
     ['Commerce: CA, CS, banking, business, B.Com, BBA. Maths with Commerce opens more options.','Commerce: CA, CS, banking, business, B.Com, BBA। Commerce में Maths रखने से और रास्ते खुलते हैं।'],
     ['Arts / Humanities: UPSC and state services, law, teaching, journalism, psychology, design.','Arts / Humanities: UPSC और राज्य सेवाएँ, law, teaching, पत्रकारिता, psychology, design।'],
     ['Government jobs like SSC, Railways, Police and Banking are open to every stream after graduation or 12th.','SSC, Railway, Police, Banking जैसी सरकारी नौकरियाँ हर stream वालों के लिए 12वीं या graduation के बाद खुली हैं।'],
     ['Not sure? Talk to a ConsultBaat expert before you decide.','पक्का नहीं? फ़ैसले से पहले ConsultBaat expert से बात करें।']]},
 {id:'nda',ic:'🎖️',bg:'#1f5f3a,#5fae7a',t:['How to prepare for NDA','NDA की तैयारी कैसे करें'],
  s:['Exam, SSB interview and fitness','परीक्षा, SSB interview और fitness'],
  b:[['NDA is conducted by UPSC twice a year for Army, Navy and Air Force. Check age and education rules in the official notification.','NDA परीक्षा UPSC साल में दो बार Army, Navy और Air Force के लिए कराता है। उम्र और पढ़ाई की शर्तें official notification में ज़रूर देखें।'],
     ['Written exam: Mathematics and General Ability Test (English, GK, Physics, Chemistry, History, Geography).','लिखित परीक्षा: Mathematics और General Ability Test (English, GK, Physics, Chemistry, इतिहास, भूगोल)।'],
     ['After the written exam comes the SSB interview: screening, psychology tests, group tasks and personal interview over about 5 days.','लिखित के बाद SSB interview: screening, psychology test, group task और personal interview, लगभग 5 दिन।'],
     ['Start with NCERT Class 9–12 Maths and Science, read a newspaper daily and practise previous papers.','NCERT 9–12 की Maths और Science से शुरू करें, रोज़ अख़बार पढ़ें और पिछले साल के पेपर हल करें।'],
     ['Fitness matters: running, push-ups and good eyesight. Build the habit early.','Fitness ज़रूरी है: दौड़, push-ups और अच्छी नज़र। आदत पहले से बनाएँ।'],
     ['Our expert has faced the SSB himself. Ask him in chat.','हमारे expert ख़ुद SSB दे चुके हैं। Chat में उनसे पूछें।']]},
 {id:'govt',ic:'🏛️',bg:'#8a4b12,#e0a050',t:['Starting government job preparation','सरकारी नौकरी की तैयारी कहाँ से शुरू करें'],
  s:['SSC, Railway, Banking, Police: a simple plan','SSC, Railway, Banking, Police: आसान plan'],
  b:[['First pick one target (for example SSC CGL or Railway NTPC) and read its official notification: eligibility, syllabus, exam pattern.','पहले एक लक्ष्य चुनें (जैसे SSC CGL या Railway NTPC) और उसका official notification पढ़ें: योग्यता, syllabus, exam pattern।'],
     ['Most exams test four things: Maths (quant), Reasoning, English and General Awareness.','ज़्यादातर परीक्षाएँ चार चीज़ें परखती हैं: Maths (quant), Reasoning, English और General Awareness।'],
     ['Make a daily timetable: 2 hours Maths, 1 hour Reasoning, 1 hour English, 30 minutes current affairs.','रोज़ का timetable बनाएँ: 2 घंटे Maths, 1 घंटा Reasoning, 1 घंटा English, 30 मिनट current affairs।'],
     ['Solve previous year papers and give one mock test every week. Note your mistakes.','पिछले साल के पेपर हल करें और हर हफ़्ते एक mock test दें। अपनी ग़लतियाँ लिखते जाएँ।'],
     ['Coaching is optional. Many crack exams with self-study, free YouTube classes and a good plan.','Coaching ज़रूरी नहीं। बहुत लोग self-study, free YouTube classes और अच्छे plan से पास होते हैं।'],
     ['Check new vacancies in the Latest news section on ConsultBaat Home.','नई भर्तियाँ ConsultBaat Home के "ताज़ा खबरें" हिस्से में देखें।']]},
 {id:'after12',ic:'🎓',bg:'#6b2fa8,#b07ae0',t:['Options after Class 12','12वीं के बाद क्या करें'],
  s:['Courses, entrance exams and jobs','Course, प्रवेश परीक्षा और नौकरी'],
  b:[['Science (PCM): B.Tech via JEE, B.Sc, NDA, merchant navy, polytechnic lateral entry.','Science (PCM): JEE से B.Tech, B.Sc, NDA, merchant navy, polytechnic।'],
     ['Science (PCB): MBBS/BDS via NEET, B.Sc Nursing, B.Pharm, B.Sc Agriculture, paramedical.','Science (PCB): NEET से MBBS/BDS, B.Sc Nursing, B.Pharm, B.Sc Agriculture, paramedical।'],
     ['Commerce: B.Com, BBA, CA Foundation, CS, banking preparation.','Commerce: B.Com, BBA, CA Foundation, CS, banking की तैयारी।'],
     ['Arts: B.A., law (5-year LLB via CLAT), B.Ed later for teaching, journalism, design.','Arts: B.A., law (CLAT से 5 साल का LLB), teaching के लिए बाद में B.Ed, पत्रकारिता, design।'],
     ['CUET is used for admission to many central universities. Check dates early.','कई central universities में admission CUET से होता है। तारीख़ें पहले से देखें।'],
     ['Jobs after 12th: Army Agniveer, Navy SSR/AA, SSC CHSL, Railway Group D and police constable.','12वीं के बाद नौकरी: Army Agniveer, Navy SSR/AA, SSC CHSL, Railway Group D और police constable।']]},
 {id:'stress',ic:'🧘',bg:'#0f7a7a,#5cc4c4',t:['Exam stress and focus','परीक्षा का तनाव और focus'],
  s:['Small habits that help','छोटी आदतें जो मदद करती हैं'],
  b:[['Sleep 7–8 hours. A tired mind remembers less.','7–8 घंटे सोएँ। थका दिमाग़ कम याद रखता है।'],
     ['Study in 45–50 minute blocks with 10 minute breaks. Keep the phone away while studying.','45–50 मिनट पढ़ें, फिर 10 मिनट का break। पढ़ते समय phone दूर रखें।'],
     ['Walk or exercise 20 minutes daily. It reduces stress and improves focus.','रोज़ 20 मिनट टहलें या exercise करें। इससे तनाव कम होता है और focus बढ़ता है।'],
     ['Compare yourself only with your yesterday, not with others.','अपनी तुलना सिर्फ़ अपने कल से करें, दूसरों से नहीं।'],
     ['Talk to family, a friend or a ConsultBaat expert when you feel low. If you ever feel unsafe, call Tele-MANAS 14416 (free, 24x7).','मन भारी लगे तो परिवार, दोस्त या ConsultBaat expert से बात करें। कभी असुरक्षित महसूस हो तो Tele-MANAS 14416 (मुफ़्त, 24x7) पर call करें।']]},
 {id:'rel',ic:'💞',bg:'#be185d,#f9a8d4',t:['Healthy relationships','अच्छे और स्वस्थ रिश्ते'],s:['Love, family and friendship','प्रेम, परिवार और दोस्ती'],
  b:[['Respect, trust and honest talk are the base of every good relationship.','सम्मान, भरोसा और खुलकर बात हर अच्छे रिश्ते की नींव है।'],
     ['Talk calmly when upset. Say how you feel ("I feel…") instead of blaming.','नाराज़ हों तो शांति से बात करें। दोष देने की जगह बताएँ कि आपको कैसा लगा ("मुझे ऐसा लगा…")।'],
     ['A partner who controls your phone, money or friends, or threatens you, is a warning sign.','जो साथी आपका फ़ोन, पैसा या दोस्त control करे, या धमकी दे, वह ख़तरे का संकेत है।'],
     ['Before marriage, talk openly with family about career, money and expectations.','शादी से पहले परिवार के साथ करियर, पैसे और उम्मीदों पर खुलकर बात करें।'],
     ['If you ever feel unsafe, call 112 (emergency). Women can also call the 181 helpline.','कभी असुरक्षित महसूस हो तो 112 (emergency) पर call करें। महिलाएँ 181 helpline पर भी call कर सकती हैं।'],
     ['Confused or hurt? A ConsultBaat relationship expert can listen and guide you privately.','उलझन या दुख में हैं? ConsultBaat का relationship expert निजी तौर पर सुनकर राह दिखा सकता है।']]},
 {id:'biz',ic:'📈',bg:'#1e3a8a,#93c5fd',t:['Starting a small business','छोटा business कैसे शुरू करें'],s:['Idea, registration and loans','Idea, registration और loan'],
  b:[['Start with a problem people around you face, and test your idea small before spending big.','अपने आसपास लोगों की किसी समस्या से शुरू करें, और बड़ा पैसा लगाने से पहले idea को छोटे स्तर पर आज़माएँ।'],
     ['Write a simple plan: what you sell, to whom, at what price, and your monthly costs.','एक आसान plan लिखें: क्या बेचेंगे, किसे, किस दाम पर, और हर महीने का ख़र्च कितना होगा।'],
     ['Small businesses can register for free on the government Udyam portal (MSME).','छोटे business सरकारी Udyam portal (MSME) पर मुफ़्त registration कर सकते हैं।'],
     ['Government schemes like PM Mudra Yojana and PMEGP help with loans. Check details on the official portals or at your bank.','PM मुद्रा योजना और PMEGP जैसी सरकारी योजनाएँ loan में मदद करती हैं। जानकारी official portal या अपने bank से लें।'],
     ['Keep business and personal money separate from day one.','पहले दिन से business और घर का पैसा अलग रखें।']]},
 {id:'agri',ic:'🌾',bg:'#3f6212,#bef264',t:['Modern farming and schemes','आधुनिक खेती और सरकारी योजनाएँ'],s:['More income from your land','अपनी ज़मीन से ज़्यादा कमाई'],
  b:[['Get your soil tested (Soil Health Card) so you use the right fertiliser and save money.','मिट्टी की जाँच (Soil Health Card) कराएँ, ताकि सही खाद डालें और पैसे बचें।'],
     ['PM-KISAN gives eligible farmer families direct income support. Check your status on the official PM-KISAN portal.','PM-KISAN योग्य किसान परिवारों को सीधी आर्थिक मदद देता है। अपना status official PM-KISAN portal पर देखें।'],
     ['Kisan Credit Card (KCC) gives low-interest crop loans through banks.','किसान क्रेडिट कार्ड (KCC) से bank से कम ब्याज पर फ़सल loan मिलता है।'],
     ['Your nearest Krishi Vigyan Kendra (KVK) gives free training on new crops, dairy, poultry and drip irrigation.','नज़दीकी कृषि विज्ञान केंद्र (KVK) नई फ़सल, डेयरी, मुर्गी पालन और drip सिंचाई की मुफ़्त training देता है।'],
     ['Careers in agriculture: B.Sc Agriculture, food processing, agri business and government agriculture officer posts.','कृषि में करियर: B.Sc Agriculture, food processing, agri business और सरकारी कृषि अधिकारी के पद।']]}
];
const gCover=(g,big)=>GIMG[g.id]?`<div class="gcov pic${big?' big':''}" style="background:linear-gradient(135deg,${pastel(g.bg)})"><img src="${UI(GIMG[g.id])}" alt="" loading="lazy"></div>`:`<div class="gcov${big?' big':''}" style="background:linear-gradient(135deg,${g.bg})"><i>${g.ic}</i><b>${esc(L(g.t))}</b></div>`;
const gCard=(g,k='guide')=>`<a class="panel gcard" href="#${k}/${g.id}">${gCover(g)}<div class="gtx"><b>${esc(L(g.t))}</b><span class="m">${k==='story'?'✨ '+T('Inspiring story','प्रेरक कहानी')+' · ':'📚 '+T('Guide','गाइड')+' · '}${esc(L(g.s))}</span></div></a>`;
GUIDES.forEach(g=>{const o=GOLD[g.id];if(o){g.c=o[0];g.k=o[1]}});GUIDES.push(...GUIDES_X);
const GX={stream10:[['Subject combination for your goal','आपके लक्ष्य के लिए विषयों का सही combination'],['Free stream test and a talk with an expert','मुफ़्त stream test और expert से बात']],nda:[['Personal SSB and fitness plan','SSB और fitness का निजी plan'],['Form filling and documents','फ़ॉर्म भरना और documents']],govt:[['Which exam suits your qualification','आपकी योग्यता के हिसाब से कौन-सी परीक्षा'],['A study plan that fits your day','आपकी दिनचर्या के हिसाब से study plan']],after12:[['Best course for your marks and budget','आपके marks और बजट के हिसाब से सबसे अच्छा course'],['College and entrance choices','College और entrance का चुनाव']],stress:[['Private talk with a wellness expert','Wellness expert से निजी बातचीत']],rel:[['Private talk with a relationship expert','Relationship expert से निजी बातचीत']],biz:[['Help with your business plan and loan','Business plan और loan में मदद']],agri:[['Schemes and subsidy for your farm','आपके खेत के लिए योजनाएँ और subsidy']]};
let gFil='all',bCat='*',bMed='all',bQ='',sAll=false,sCat='all';
const gRow=g=>`<a class="panel scard" href="#guide/${g.id}"><span class="sic" style="background:linear-gradient(135deg,${GIMG[g.id]?pastel(g.bg):g.bg})">${GIMG[g.id]?`<img src="${UI(GIMG[g.id])}" alt="" loading="lazy">`:g.ic}</span><div><b>${esc(L(g.t))}</b><span class="m">${esc(L(g.s))}</span></div></a>`;
function guideSec(){
  const list=GUIDES.filter(g=>gFil==='all'||g.c===gFil);
  return `<section id="gsec"><div class="shead"><h2>📚 ${T('Career & life guide','करियर और जीवन गाइड')}</h2><span class="m">${GUIDES.length} ${T('guides','गाइड')}</span></div>
   <div id="glive"></div>
   <div class="chips hs" style="margin:4px 0 12px">${[['all',['📋',['All','सभी']]],...Object.entries(GCAT)].map(([k,[ic,t]])=>`<button class="chip ${gFil===k?'on':''}" data-gfil="${k}">${ic} ${esc(L(t))}</button>`).join('')}</div>
   <div class="glist2">${list.map(gRow).join('')}</div>
   <div id="gnew"></div>
   <div class="band" style="margin-top:16px"><div><h2>${T('Your situation is different','आपकी स्थिति अलग है')}</h2><div>${T('Guides give a basic idea. For a plan made for you, talk to a ConsultBaat expert.','Guide से सिर्फ़ झलक मिलती है। आपके लिए बना plan चाहिए तो ConsultBaat expert से बात करें।')}</div></div><a class="btn d" href="#experts">💬 ${T('Talk now','अभी बात करें')}</a></div></section>`;
}
function storySec(){
  return `<section id="ssec"><div class="shead"><h2>✨ ${T('Inspiring stories','प्रेरक कहानियाँ')}</h2><span class="m" id="scount">${STORIES.length} ${T('stories','कहानियाँ')}</span></div>
   <p class="m" style="margin:-4px 0 12px">${T('New success stories from the news (IIT, NEET, UPSC, jobs…) come first, one after another with stories of great people.','खबरों से आई नई सफलता की कहानियाँ (IIT, NEET, UPSC, नौकरी…) सबसे ऊपर, और उनके बीच-बीच में महान हस्तियों की कहानियाँ।')}</p>
   <div class="chips hs" style="margin-bottom:12px">${[['all',['📋',['All','सभी']]],...Object.entries(SCAT)].map(([k,[ic,t]])=>`<button class="chip ${sCat===k?'on':''}" data-scat="${k}">${ic} ${esc(L(t))}</button>`).join('')}</div>
   <div class="plist" id="smix">${(sCat==='all'?STORIES.slice(0,30):SCAT[sCat][2].split(' ').map(i=>STORIES.find(g=>g.id===i)).filter(Boolean)).map(pCard).join('')}</div><div id="smore"></div></section>`;
}
/* नई (खबरों वाली) कहानियाँ: भाषा के हिसाब से पहले, फिर एक नई, एक महान हस्ती, बारी-बारी */
function storyNews(){const st=(news&&news.stories)||[];const mine=st.filter(x=>(x.g||'en')===LANG),oth=st.filter(x=>(x.g||'en')!==LANG);return [...mine,...oth]}
function storyMix(){
  const n=storyNews(),out=[];const L2=Math.max(n.length,STORIES.length);
  for(let i=0;i<L2;i++){if(n[i])out.push({n:n[i]});if(STORIES[i])out.push({p:STORIES[i]})}
  return out;
}
const nsCard=x=>`<a class="panel pcard3 nw" href="#ns/${nid(x)}"><span class="ph" style="background:linear-gradient(135deg,#fde68a,#fbbf24)"><img class="ill" src="${UI('success')}" alt="" loading="lazy"></span><div><span class="badge">🆕 ${T('New success','नई सफलता')}</span><b>${esc(x.t)}</b><span class="m">${esc(x.s||'')}${x.d?' · '+nAgo(x.d):''}</span></div></a>`;
const mixCard=o=>o.n?nsCard(o.n):pCard(o.p);
function vNs(){return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#stories">← ${T('All stories','सभी कहानियाँ')}</a><div id="nsbox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`}
function drawNs(){
  const E=$('#nsbox');if(!E||!news)return;
  const id=decodeURIComponent(location.hash.split('/')[1]||''),mix=storyMix(),i=mix.findIndex(o=>o.n&&nid(o.n)===id),x=i>=0?mix[i].n:null;
  if(!x){E.innerHTML=`<div class="panel empty">${T('This story is no longer available.','यह कहानी अब उपलब्ध नहीं है।')} <a href="#stories">${T('See all stories →','सभी कहानियाँ देखें →')}</a></div>`;return}
  const nx=mix[i+1]||mix[0],ok=/^https:\/\//.test(String(x.l||''));
  E.innerHTML=`<div class="shero"><span class="ph big" style="background:linear-gradient(135deg,#fde68a,#fbbf24)"><img class="ill" src="${UI('success')}" alt=""></span><div><small>🆕 ${T('New success story','नई सफलता की कहानी')}</small><p style="margin-top:4px">${esc(x.s||'')}${x.d?' · '+nAgo(x.d):''}</p></div></div>
   <h2 style="margin-top:18px;line-height:1.35">${esc(x.t)}</h2>
   ${x.p?nText(x):nTag(x)+nBrief({...x,c:'story'})}
   ${ok&&!x.p?`<a class="btn y" style="width:100%;margin-top:12px" href="${esc(x.l)}" target="_blank" rel="noopener noreferrer">📰 ${T('Read the full story','पूरी कहानी पढ़ें')} ↗</a>`:''}
   <div class="xbox"><b>💡 ${T('You can do it too','आप भी कर सकते हैं')}</b><p style="margin:8px 0 12px">${T('Every success like this starts with the right plan. Talk to a ConsultBaat expert and make yours.','ऐसी हर सफलता सही plan से शुरू होती है। ConsultBaat expert से बात करके अपना plan बनाइए।')}</p>
    <div class="acts2"><a class="btn y" href="#experts">💬 ${T('Talk to an expert','Expert से बात करें')}</a><a class="btn o" href="#book">📅 ${T('Book a session','Session Booking')}</a></div></div>
   ${nx?`<a class="panel scard" style="margin-top:14px" href="${nx.n?'#ns/'+nid(nx.n):'#story/'+nx.p.id}">${nx.n?`<span class="ph" style="background:#fde68a"><img class="ill" src="${UI('success')}" alt=""></span>`:pPhoto(nx.p)}<div><span class="m">${T('Next story','अगली कहानी')} →</span><b>${esc(nx.n?nx.n.t:L(nx.p.s))}</b></div></a>`:''}`;
  drawWp();drawText();
}
/* चुना हुआ बटन पट्टी में दिखता रहे */
const bChip=()=>{const c=$('#bsec .hs .on');if(c)c.parentNode.scrollLeft=c.offsetLeft-c.parentNode.offsetLeft-16};
const bOk=b=>bMed==='all'||(bMed==='hi'?b.m!=='en':b.m!=='hi');
/* किताबों की सूची: खोज लिखी हो तो उसी के नतीजे, नहीं तो चुनी हुई श्रेणी */
function bList(){
  const ok=bOk,W=bQ.toLowerCase().split(/\s+/).filter(Boolean);
  if(W.length){const seen=new Set(),hit=s=>{s=' '+s.toLowerCase();return W.every(w=>w.length<4&&/^[a-z]+$/.test(w)?RegExp('[^a-z]'+w+'(?![a-z])').test(s):s.includes(w))};
    const cn=b=>BOOKCAT[b.c][1].join(' ')+' '+b.c,bs=BOOKS.filter(b=>ok(b)&&hit([b.t,b.h,b.a,...b.w,cn(b)].join(' '))).sort((x,y)=>hit(cn(y))-hit(cn(x))).filter(b=>{const k=(b.t||b.h)+b.a;return !seen.has(k)&&seen.add(k)}),fs=FBOOKS.filter(b=>(bMed==='all'||b.g===bMed)&&hit([b.t,b.a,...b.w,...((FAU.find(a=>a.k===b.s)||{}).t||[])].join(' ')));
    return (bs.length?`<h3 class="subh">🔎 ${T('Books found','मिली हुई किताबें')} <small class="m">(${bs.length})</small></h3><div class="blist">${bs.map(bCard).join('')}</div>`:'')+(fs.length?`<h3 class="subh">🆓 ${T('Free full books','मुफ़्त पूरी किताबें')} <small class="m">(${fs.length})</small></h3><div class="blist">${fs.map(fbCard).join('')}</div>`:'')||`<p class="m">${T('No book found. Try another word, like RAS, JEE, NEET or Premchand.','कोई किताब नहीं मिली। दूसरा शब्द लिखें, जैसे RAS, JEE, NEET या प्रेमचंद।')}</p>`}
  /* '*' = सभी; 'all' = "सबके लिए" वाली श्रेणी। कोई परीक्षा/पड़ाव चुना हो तो पहले उसी की किताबें, उपन्यास नहीं */
  const one=bCat!=='*',school=/^(k1[02]|jee|neet)$/.test(bCat),cats=Object.entries(BOOKCAT).filter(([k])=>!one||bCat===k);
  const list=cats.map(([k,[ic,t]])=>{const bs=BOOKS.filter(b=>b.c===k&&ok(b));return bs.length?`<h3 class="subh">${ic} ${esc(L(t))}${one?` <small class="m">(${bs.length} ${T('books','किताबें')})</small>`:''}</h3><div class="blist">${bs.map(bCard).join('')}</div>`:''}).join('');
  const ncBox=`<a class="panel bcard fb" href="#ncert" style="margin:14px 0"><span class="bk">📘</span><div><b>${T('All NCERT books: Class 1 to 12','NCERT की सभी किताबें: कक्षा 1 से 12')}</b><span class="m">${T('Free PDF of every chapter, in Hindi and English','हर अध्याय की मुफ़्त PDF, हिंदी और English में')}</span><span class="bgo">📖 ${T('Choose your class','अपनी कक्षा चुनें')} →</span></div></a>`;
  return !one?ncBox+fbSec()+list:school?ncBox+list:bCat==='all'?fbSec()+list:list+ncBox;
}
function bookSec(){
  return `<section id="bsec"><div class="shead"><h2>📖 ${T('Books to read','पढ़ने लायक किताबें')}</h2><span class="m">${BOOKS.length} ${T('books','किताबें')}</span></div>
   <p class="m" style="margin:-4px 0 10px">${T('Hand-picked books for each stage of life, with the author\u2019s name. Ask a ConsultBaat expert which one to start with.','ज़िंदगी के हर पड़ाव के लिए चुनी हुई किताबें, लेखक के नाम के साथ। कौन-सी पहले पढ़ें, ConsultBaat expert से पूछें।')}</p>
   <input class="in" id="bq" type="search" autocomplete="off" style="margin-bottom:10px" value="${esc(bQ)}" placeholder="🔍 ${T('Search: RAS, JEE, NEET, Premchand…','खोजें: RAS, JEE, NEET, प्रेमचंद…')}">
   <div class="chips" style="margin-bottom:8px">${[['all',T('Hindi + English','हिंदी + English')],['hi',T('Hindi medium','हिंदी माध्यम')],['en',T('English medium','English माध्यम')]].map(([k,t])=>`<button class="chip ${bMed===k?'on':''}" data-bmed="${k}">${t}</button>`).join('')}</div>
   <div class="chips hs" style="margin-bottom:12px">${[['*',['📚',['All','सभी']]],...Object.entries(BOOKCAT)].map(([k,[ic,t]])=>`<button class="chip ${bCat===k?'on':''}" data-bcat="${k}">${ic} ${esc(L(t))}</button>`).join('')}</div>
   <div id="blst">${bList()}</div>
   <div id="bnew"></div></section>`;
}
/* मुफ़्त किताबें: इनका copyright ख़त्म हो चुका है, इसलिए पूरी PDF app में ही है (books/) */
/* हिंदी न हो तो card पर "सिर्फ़ English"; जिनका हिंदी अनुवाद app में है, वे यहाँ */
const EN_HI={'on-liberty':'स्वाधीनता'};
const fbCard=b=>`<a class="panel bcard fb" href="books/${b.f}.pdf" target="_blank" rel="noopener"><span class="bk">📗</span><div>${b.g==='en'?`<span class="badge" style="margin:0 0 3px;background:#fff0d6;color:#7a3e00;font-weight:700">🔤 ${EN_HI[b.f]?T('English (Hindi also here: ','English (हिंदी में भी है: ')+esc(EN_HI[b.f])+')':T('Only English','सिर्फ़ English')}</span>`:''}<b>${esc(b.t)}</b><span class="au">✍️ ${esc(b.a)}</span><span class="m">${esc(L(b.w))}</span><span class="badge">${b.g==='hi'?'हिंदी':'English'} · ${b.n} ${T('pages','पेज')} · ${b.mb} MB</span><span class="bgo">📖 ${T('Read now','अभी पढ़ें')}</span></div></a>`;
const FBK=[['life','🧭',['Career and life','करियर और जीवन']],['bio','🌟',['Life stories','जीवनियाँ']],['lit','📖',['Stories and literature','कहानियाँ और साहित्य']]];
const fbSec=()=>{const fs=FBOOKS.filter(b=>bMed==='all'||b.g===bMed).sort((x,y)=>LANG==='hi'?(y.g==='hi')-(x.g==='hi'):(y.g==='en')-(x.g==='en'));return `<h3 class="subh">🆓 ${T('Free: read the whole book here','मुफ़्त: पूरी किताब यहीं पढ़ें')} <small class="m">(${fs.length} PDF)</small></h3>${FBK.map(([k,i,t])=>{const x=fs.filter(b=>b.k===k);return x.length?`<h4 class="subh" style="font-size:17px">${i} ${L(t)}</h4><div class="blist">${x.slice(0,8).map(fbCard).join('')}</div>`:''}).join('')}<a class="btn o" style="width:100%;margin-top:10px" href="#freebooks">📚 ${T('See all '+FBOOKS.length+' free books','सभी '+FBOOKS.length+' मुफ़्त किताबें देखें')} →</a>${fxSec()}`};
/* Free Zone → मुफ़्त किताबें: सारी किताबें सीधे, लेखक के क्रम से। बाहर के links यहाँ नहीं, सिर्फ़ #books में (fxSec) */
const fxCard=([t,u,g])=>`<a class="panel bcard fb" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="bk">🌐</span><div><b>${esc(L(t))}</b><span class="m">${esc(new URL(u).hostname.replace('www.',''))}</span>${g?`<span class="badge">${g==='hi'?'हिंदी':'English'}</span>`:''}<span class="bgo">🔗 ${T('Open on that site','उस site पर खोलें')} ↗</span></div></a>`;
const fxSec=()=>`<h3 class="subh">🌐 ${T('Free on other sites','दूसरी site पर मुफ़्त')}</h3><p class="m" style="margin:-4px 0 10px">${T('Nehru, Ambedkar, Gandhi and more. These open outside ConsultBaat; large files can take time.','नेहरू, अंबेडकर, गांधी और बाकी। ये ConsultBaat से बाहर खुलती हैं; बड़ी फ़ाइल में समय लग सकता है।')}</p>${FAU.filter(a=>a.x).map(a=>`<h4 class="subh" style="font-size:17px">${a.i} ${esc(L(a.t))}</h4><div class="blist">${a.x.filter(e=>bMed==='all'||!e[2]||e[2]===bMed).map(fxCard).join('')}</div>`).join('')}`;
const fbOrd=xs=>[...xs].sort((x,y)=>LANG==='hi'?(y.g==='hi')-(x.g==='hi'):0);
let fbQ='';
function fbAll(){
  const W=fbQ.toLowerCase().split(/\s+/).filter(Boolean);
  /* खोज न हो तो English की कुछ किताबें लेखकों के बीच में; वे अपने हिस्से में दोबारा नहीं आतीं */
  const mx=W.length?{}:FMIX,used=Object.values(mx).flat(),mix=k=>mx[k]?`<h3 class="subh">⭐ ${T('Popular in English','English की मशहूर किताबें')}</h3><div class="blist">${mx[k].map(f=>fbCard(FBOOKS.find(b=>b.f===f))).join('')}</div>`:'';
  return mix('')+FAU.map(a=>{const xs=fbOrd(FBOOKS.filter(b=>{if(b.s!==a.k||used.includes(b.f))return false;const s=[b.t,b.a,...b.w,...a.t].join(' ').toLowerCase();return W.every(w=>s.includes(w))}));return xs.length?`<h3 class="subh" style="scroll-margin-top:80px" id="au-${a.k}">${a.i} ${esc(L(a.t))} <small class="m">(${xs.length})</small></h3><div class="blist">${xs.map(fbCard).join('')}</div>${mix(a.k)}`:''}).join('')||`<p class="m">${T('No book found. Try another word.','कोई किताब नहीं मिली। दूसरा शब्द लिखें।')}</p>`;
}
const vFbooks=()=>`<div class="wrap pg" style="max-width:980px"><a class="back" href="#free">← ${T('Free Zone','फ्री ज़ोन')}</a><h2>📚 ${T('Free Books','मुफ़्त किताबें')}</h2><p class="lead">${T(FBOOKS.length+' full books, one after another by author. They open right here as PDF, free of cost.',FBOOKS.length+' पूरी किताबें, लेखक के क्रम से। यहीं PDF में खुलती हैं, बिल्कुल मुफ़्त।')}</p>
   <input class="in" id="fbq" type="search" autocomplete="off" value="${esc(fbQ)}" placeholder="🔍 ${T('Search: Gandhi, Premchand, Gita…','खोजें: गांधी, प्रेमचंद, गोदान, गीता…')}"><div id="fbl">${fbAll()}</div></div>`;
/* NCERT की किताबें उसकी अपनी site पर मुफ़्त हैं (हिंदी + English), पर दोबारा छापने का हक़ सिर्फ़ NCERT का है */
const bLink=b=>/^NCERT$/.test(b.a)?['#ncert/'+(['k12','jee','neet'].includes(b.c)?12:10),T('Read chapter by chapter (PDF)','अध्याय चुनकर पढ़ें (PDF)')]:['https://www.google.com/search?tbm=bks&q='+encodeURIComponent((b.m==='hi'?b.h:b.t||b.h)+' '+b.a),T('See this book','किताब देखें')];
const bCard=b=>{const [bu,bl]=bLink(b),hi=LANG==='hi'||bMed==='hi',t1=hi?(b.h||b.t):(b.t||b.h),t2=hi?(b.h&&b.t?b.t:''):(b.t&&b.h?b.h:'');
  return `<div class="panel bcard"><span class="bk">📕</span><div><b>${esc(t1)}</b>${t2?`<span class="m">${esc(t2)}</span>`:''}<span class="au">✍️ ${esc(b.a)}</span><span class="m">${esc(L(b.w))}</span>${b.m==='both'?`<span class="badge">${T('Hindi & English','हिंदी और English')}</span>`:b.m==='hi'?`<span class="badge">हिंदी</span>`:''}${bu[0]==='#'?`<a class="bgo" href="${bu}">📖 ${bl} →</a>`:`<a class="bgo" href="${esc(bu)}" target="_blank" rel="noopener noreferrer">🔗 ${bl} ↗</a>`}</div></div>`};
/* ---------- NCERT: कक्षा → भाषा → किताब → अध्याय। PDF NCERT के server से ही खुलती है (सूची: ncert.js) ---------- */
let ncM=null;
function vNcert(){return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#books">← ${T('All books','सभी किताबें')}</a><h2>📘 ${T('NCERT books','NCERT की किताबें')}</h2><div id="ncbox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`}
function drawNcert(){
  if(!ncM){import('./ncert.js').then(m=>{ncM=m;if(route()==='ncert')drawNcert()}).catch(()=>{const E=$('#ncbox');if(E)E.innerHTML=`<p class="m">${T('Could not load. Check your internet.','लोड नहीं हुआ। Internet देखें।')}</p>`});return}
  const E=$('#ncbox');if(!E)return;
  const [,c0,l0]=location.hash.split('/'),c=Math.min(12,Math.max(1,+c0||10)),all=ncM.NBOOKS.filter(b=>b[0]===c),lgs=['hi','en','sa'].filter(l=>all.some(b=>b[5]===l)),lg=lgs.includes(l0)?l0:LANG;
  const U='https://ncert.nic.in/textbook/pdf/',LN={hi:'हिंदी',en:'English',sa:'संस्कृत'},A=(f,t,k='')=>`<a class="btn s o ${k}" href="${U+f}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  const bs=all.filter(b=>b[5]===lg);
  E.innerHTML=`<p class="m" style="margin:0 0 8px">${T('Choose class and medium, then tap a book to see its chapters.','कक्षा और माध्यम चुनें, फिर किताब दबाकर अध्याय देखें।')}</p>
   <div class="chips" style="margin-bottom:8px">${Array.from({length:12},(_,i)=>i+1).map(n=>`<a class="chip ${n===c?'on':''}" href="#ncert/${n}/${lg}">${T('Class','कक्षा')} ${n}</a>`).join('')}</div>
   <div class="chips" style="margin-bottom:12px">${lgs.map(l=>`<a class="chip ${l===lg?'on':''}" href="#ncert/${c}/${l}">${LN[l]}</a>`).join('')}</div>
   ${[...new Set(bs.map(b=>b[1]))].map(s=>`<h3 class="subh">${esc(L(ncM.NSUB[s]))}</h3>`+bs.filter(b=>b[1]===s).sort((a,b)=>a[8]-b[8]).map(([,,t,k,n,,ps,zip,old,gap=[]])=>`<details class="panel ncb"><summary><span class="bk">📗</span><span><b>${esc(t)}</b><span class="m">${n-gap.length} ${T('chapters','अध्याय')}${old?' · '+T('old edition','पुराना संस्करण'):''}</span></span></summary><div class="ncc">${ps?A(k+'ps.pdf',T('Contents','विषय-सूची'),'w'):''}${Array.from({length:n},(_,i)=>gap.includes(i+1)?'':A(k+String(i+1).padStart(2,'0')+'.pdf',T('Chapter ','अध्याय ')+(i+1))).join('')}${zip?A(k+'dd.zip','⬇️ '+T('Whole book','पूरी किताब')+` (ZIP, ${zip} MB)`,'w'):''}</div></details>`).join('')).join('')}
   <p class="note" style="margin-top:16px">${T('Source: NCERT (ncert.nic.in). The PDFs open from NCERT\u2019s own server, free of cost, so you always get the latest version.','स्रोत: NCERT (ncert.nic.in)। PDF NCERT के अपने server से मुफ़्त खुलती हैं, इसलिए हमेशा नई वाली मिलती है।')}</p>`;
}
function vGuides(){
  return `<div class="wrap pg" style="max-width:980px"><a class="back" href="#">← ${T('Home','होम')}</a>${guideSec()}</div>`;
}
function vBooks(){return `<div class="wrap pg" style="max-width:980px"><a class="back" href="#">← ${T('Home','होम')}</a>${bookSec()}</div>`}
function vGuide(){
  const id=decodeURIComponent(location.hash.split('/')[1]||''),g=GUIDES.find(x=>x.id===id);
  if(!g)return vGuides();
  const x=g.x||GX[g.id]||[],c=GCAT[g.c];
  return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#guides">← ${T('All guides','सभी Guides')}</a>${gCover(g,1)}
   ${c?`<span class="badge" style="margin-top:14px;display:inline-block">${c[0]} ${esc(L(c[1]))}</span>`:''}
   <h2 style="margin-top:10px">${esc(L(g.t))}</h2><p class="m" style="margin-top:-6px">${esc(L(g.s))}</p>
   <ul class="gul">${g.b.map(x=>`<li>${esc(L(x))}</li>`).join('')}</ul>
   <div class="xbox"><b>🔒 ${T('The full picture, for you: from a ConsultBaat expert','पूरी जानकारी, आपके हिसाब से: ConsultBaat expert से')}</b>
    <ul>${x.map(i=>`<li>✔️ ${esc(L(i))}</li>`).join('')}<li>✔️ ${T('Answers to your own questions, one to one','आपके अपने सवालों के जवाब, आमने-सामने')}</li></ul>
    <div class="acts2"><a class="btn y" href="#experts">💬 ${T('Ask an expert','Expert से पूछें')}</a><a class="btn o" href="#book">📅 ${T('Book a session','Session Booking')}</a></div></div>
   ${g.id==='stream10'||g.c==='st'?`<a class="btn o" style="width:100%;margin-top:10px" href="#test">📝 ${T('Take the free 10-question stream test','10 सवालों का मुफ़्त Stream Test दें')}</a>`:''}
   <div id="gppt"></div><div id="grel"></div>
   <p class="note">${T('This is general guidance. Always check the latest official notification for dates and rules.','यह सामान्य जानकारी है। तारीख़ और नियमों के लिए हमेशा नया official notification देखें।')}</p></div>`;
}
/* ---------- Login के बाद ही: गाइड, live guide, कहानियाँ, किताबें (Home और खबरें सबके लिए खुली) ---------- */
const GATED=['guides','guide','lg','stories','story','ns','books','ncert'];
function vGate(r){
  const M={guides:['📚',['Career & life guide','करियर और जीवन गाइड']],guide:['📚',['Career & life guide','करियर और जीवन गाइड']],lg:['🔴',['Live guide','Live गाइड']],stories:['✨',['Inspiring stories','प्रेरक कहानियाँ']],story:['✨',['Inspiring stories','प्रेरक कहानियाँ']],ns:['✨',['Inspiring stories','प्रेरक कहानियाँ']],books:['📖',['Books to read','पढ़ने लायक किताबें']],ncert:['📘',['NCERT books','NCERT की किताबें']]}[r];
  return `<div class="wrap pg" style="max-width:640px"><a class="back" href="#">← ${T('Home','होम')}</a><h2 style="text-align:center">${M[0]} ${esc(L(M[1]))}</h2>
   ${ready?loginBox(T('Please login to open this. It is free and takes one tap with Google.','इसे खोलने के लिए पहले Login करें। यह मुफ़्त है और Google से एक tap में हो जाता है।')):`<p class="m" style="text-align:center">${T('Loading…','लोड हो रहा है…')}</p>`}</div>`;
}
/* ---------- खबरों से अपने-आप बनने वाले guides: किसी परीक्षा का फ़ॉर्म / admit card / result आया तो ---------- */
const LGK={form:['📝',['How to apply: form & documents','फ़ॉर्म कैसे भरें, कौन-से documents']],admit:['🎫',['Admit card: what to do','Admit card: क्या करें']],result:['🏆',['Result out: next steps','Result आया: आगे क्या']]};
function liveGuides(){
  if(!news||!news.items)return [];
  const lim=Date.now()-21*864e5,m=new Map();
  for(const x of news.items){
    if(x.d&&x.d<lim)continue;const kind=x.c==='admit'?'admit':x.c==='result'?'result':['job','edu','exam'].includes(x.c)?'form':'';if(!kind)continue;
    const e=EXAMS.find(e=>new RegExp(e[1],'i').test(x.t));if(!e)continue;
    const id=e[0]+'.'+kind;if(!m.has(id))m.set(id,{id,e,kind,items:[]});m.get(id).items.push(x);
  }
  return [...m.values()].sort((a,b)=>(b.items[0].d||0)-(a.items[0].d||0));
}
const lgTitle=l=>`${l.e[2]} · ${L(LGK[l.kind][1])}`;
const lgCard=l=>`<a class="panel gcard lgc" href="#lg/${l.id}"><div class="gcov" style="background:linear-gradient(135deg,${l.kind==='form'?'#b91c1c,#f87171':l.kind==='admit'?'#8a4b12,#e0a050':'#1f5f3a,#5fae7a'})"><i>${LGK[l.kind][0]}</i><span class="live">● LIVE</span><b>${esc(l.e[2])}</b></div><div class="gtx"><b>${esc(lgTitle(l))}</b><span class="m">🆕 ${esc(l.items[0].t)}</span></div></a>`;
function vLive(){return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#guides">← ${T('All guides','सभी Guides')}</a><div id="lgbox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`}
function drawLive(){
  const E=$('#lgbox');if(!E||!news)return;
  const id=decodeURIComponent(location.hash.split('/')[1]||''),l=liveGuides().find(x=>x.id===id);
  if(!l){E.innerHTML=`<div class="panel empty">${T('This update is no longer live.','यह update अब live नहीं है।')} <a href="#guides">${T('See all guides →','सभी guides देखें →')}</a></div>`;return}
  const P={form:[['Read the official notification first: eligibility, age limit, fee and last date.','सबसे पहले official notification पढ़ें: योग्यता, उम्र सीमा, fee और आख़िरी तारीख़।'],['Usually needed: photo and signature (in the given size), 10th certificate for date of birth, education certificates, ID proof, and category / EWS / domicile certificate if it applies.','आम तौर पर लगते हैं: photo और signature (दिए गए size में), जन्मतिथि के लिए 10वीं का प्रमाणपत्र, पढ़ाई के प्रमाणपत्र, पहचान पत्र, और लागू हो तो category / EWS / निवास प्रमाणपत्र।'],['Apply only on the official website. Do not wait for the last day.','सिर्फ़ official website पर apply करें। आख़िरी दिन का इंतज़ार न करें।']],
   admit:[['Download the admit card only from the official website.','Admit card सिर्फ़ official website से download करें।'],['Keep your registration number and date of birth / password ready.','Registration number और जन्मतिथि / password तैयार रखें।'],['Check your name, photo, centre and timing. Carry a valid photo ID.','नाम, photo, केंद्र और समय जाँच लें। मान्य photo ID साथ रखें।']],
   result:[['Check the result only on the official website.','Result सिर्फ़ official website पर देखें।'],['Keep your roll number ready and save a copy of the result.','Roll number तैयार रखें और result की copy सँभालकर रखें।'],['Next steps usually include cut-off, document verification or counselling.','आगे आम तौर पर cut-off, document verification या counselling होती है।']]}[l.kind];
  const X={form:[['Filling the form with you, step by step','आपके साथ step-by-step फ़ॉर्म भरवाना'],['Checking category, documents and photo size before payment','Payment से पहले category, documents और photo size की जाँच'],['Whether you are eligible, and a preparation plan','आप योग्य हैं या नहीं, और तैयारी का plan']],
   admit:[['Last-days revision and exam-day plan','आख़िरी दिनों का revision और परीक्षा वाले दिन का plan'],['Help if there is a mistake in the admit card','Admit card में ग़लती हो तो मदद']],
   result:[['Understanding your score and the next stage','आपका score और अगला चरण समझना'],['Counselling, choice filling and documents','Counselling, choice filling और documents'],['What to do if you did not clear it','न निकला तो आगे क्या करें']]}[l.kind];
  E.innerHTML=`<div class="gcov big" style="background:linear-gradient(135deg,${l.kind==='form'?'#b91c1c,#f87171':l.kind==='admit'?'#8a4b12,#e0a050':'#1f5f3a,#5fae7a'})"><i>${LGK[l.kind][0]}</i><span class="live">● LIVE</span><b>${esc(l.e[2])}</b></div>
   <h2 style="margin-top:16px">${esc(lgTitle(l))}</h2><p class="m" style="margin-top:-6px">${esc(L(l.e[4]))}</p>
   <h3 class="subh">🆕 ${T('Latest updates','ताज़ा updates')}</h3><div class="nlist">${l.items.slice(0,4).map(nRow).join('')}</div>
   <h3 class="subh">📌 ${T('Basic points','मुख्य बातें')}</h3><ul class="gul">${P.map(x=>`<li>${esc(L(x))}</li>`).join('')}</ul>
   <div class="xbox"><b>🔒 ${T('One small mistake can cancel a form. Let a ConsultBaat expert help:','एक छोटी ग़लती से फ़ॉर्म रद्द हो सकता है। ConsultBaat expert मदद करेगा:')}</b><ul>${X.map(i=>`<li>✔️ ${esc(L(i))}</li>`).join('')}</ul>
    <div class="acts2"><a class="btn y" href="#experts">💬 ${T('Get help now','अभी मदद लें')}</a><a class="btn o" href="#book">📅 ${T('Book a session','Session Booking')}</a></div></div>
   ${l.e[3]?`<a class="btn o" style="width:100%;margin-top:12px" href="${l.e[3]}" target="_blank" rel="noopener noreferrer">🏛️ ${esc(l.e[2])} ${T('official website','official website')} ↗</a>`:''}
   <p class="note">${T('Made automatically from news headlines. Dates and rules can change: always confirm on the official website.','यह खबरों से अपने-आप बना है। तारीख़ और नियम बदल सकते हैं: हमेशा official website पर पक्का करें।')}</p>`;
}
/* ---------- खबरों वाले हिस्से: guide / story / books पेज और Home पर ---------- */
const aRow=(x,ic)=>`<a class="panel arow" href="#n/${nid(x)}"><i>${ic}</i><div><b>${esc(x.t)}</b><span class="m">${esc(x.s||'')}${x.d?' · '+nAgo(x.d):''}</span></div></a>`;
function drawGuideExtras(){
  if(!news)return;
  const lg=liveGuides(),st=news.stories||[],gd=news.guides||[],bk=news.books||[];
  const H1=$('#hlive');if(H1)H1.innerHTML=lg.slice(0,6).map(lgCard).join('');
  const mix=storyMix();
  const H2=$('#hstories');if(H2&&st.length){H2.innerHTML=mix.slice(0,14).map(mixCard).join('');drawWp()}
  const SM=$('#smix');if(SM&&st.length&&sCat==='all'){const lim=sAll?mix.length:30;SM.innerHTML=mix.slice(0,lim).map(mixCard).join('');$('#smore').innerHTML=mix.length>lim?`<button class="btn o" style="width:100%;margin-top:10px" data-smore>${T('Show more stories','और कहानियाँ दिखाएँ')} (${mix.length-lim})</button>`:'';drawWp()}
  const G1=$('#glive');if(G1)G1.innerHTML=lg.length?`<h3 class="subh">🔴 ${T('Live now: forms, admit cards, results','अभी Live: फ़ॉर्म, admit card, result')}</h3><div class="hscroll">${lg.slice(0,12).map(lgCard).join('')}</div>`:'';
  const G2=$('#gnew');if(G2){const it=gd.filter(x=>gFil==='all'||x.k===gFil).slice(0,10);G2.innerHTML=it.length?`<h3 class="subh">🆕 ${T('Latest guidance from the news','खबरों से ताज़ा guidance')} <small class="m">(${T('updates by itself','अपने-आप अपडेट')})</small></h3><div class="alist">${it.map(x=>aRow(x,'💡')).join('')}</div>`:''}
  const SC=$('#scount');if(SC)SC.textContent=(STORIES.length+st.length)+' '+T('stories','कहानियाँ');
  const B1=$('#bnew');if(B1)B1.innerHTML=bk.length?`<h3 class="subh">🆕 ${T('Book news','किताबों की ताज़ा खबरें')}</h3><div class="alist">${bk.slice(0,8).map(x=>aRow(x,'📖')).join('')}</div>`:'';
  const R=$('#grel');if(R){const g=GUIDES.find(x=>x.id===decodeURIComponent(location.hash.split('/')[1]||''));if(g&&g.k){const re=new RegExp(g.k,'i'),li=lg.filter(l=>l.items.some(i=>re.test(i.t))),it=[...(news.items||[]),...gd].filter(i=>re.test(i.t)).slice(0,5);
    R.innerHTML=(li.length?`<h3 class="subh">🔴 ${T('Live now','अभी Live')}</h3><div class="hscroll">${li.slice(0,6).map(lgCard).join('')}</div>`:'')+(it.length?`<h3 class="subh">📰 ${T('Related latest news','इससे जुड़ी ताज़ा खबरें')}</h3><div class="nlist">${it.map(nRow).join('')}</div>`:'')}}
  drawLive();drawNs();
}
/* ---------- हस्तियों की फ़ोटो: Wikipedia से (browser में cache) ---------- */
const WPK='pWp2';let wpC=null;
function wpCache(){if(!wpC){try{wpC=JSON.parse(localStorage.getItem(WPK)||'{}')}catch(e){wpC={}}}return wpC}
let wpBusy=false;
function drawWp(){
  const els=$$('img[data-wp]');if(!els.length)return;const c=wpCache();
  const put=(w,u)=>$$(`img[data-wp="${w}"]`).forEach(i=>{if(u){i.src=u;i.hidden=false;i.parentElement.classList.add('has')}});
  const need=[];for(const w of new Set(els.map(e=>e.dataset.wp))){const v=c[w];if(v&&Date.now()-v.at<30*864e5)put(w,v.u);else need.push(w)}
  if(!need.length||wpBusy)return;wpBusy=true;
  const q=new URLSearchParams({action:'query',format:'json',origin:'*',prop:'pageimages',piprop:'thumbnail',pithumbsize:'400',redirects:'1',titles:need.slice(0,50).map(w=>w.replace(/_/g,' ')).join('|')});
  fetch('https://en.wikipedia.org/w/api.php?'+q).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{
    const Q=j.query||{},fw=t=>{for(const n of Q.normalized||[])if(n.from===t)t=n.to;for(const n of Q.redirects||[])if(n.from===t)t=n.to;return t};
    const pages=Object.values(Q.pages||{});
    for(const w of need.slice(0,50)){const t=fw(w.replace(/_/g,' ')),pg=pages.find(p=>p.title===t),u=pg&&pg.thumbnail?pg.thumbnail.source:'';c[w]={u,at:Date.now()};put(w,u)}
    try{localStorage.setItem(WPK,JSON.stringify(c))}catch(e){}
  }).catch(()=>{}).finally(()=>{wpBusy=false;if(need.length>50)drawWp()});
}
/* पूरी कहानी app के अंदर ही: stories-more.js से */
let moreSt=null;
const drawStory=()=>(moreSt||(moreSt=import('./stories-more.js?v=2').then(m=>m.MORE_STORY).catch(e=>{moreSt=null;throw e}))).then(M=>{const E=$('#smtx');if(E)E.innerHTML=(M[E.dataset.s]||[]).map(x=>`<p style="line-height:1.7">${esc(L(x))}</p>`).join('')}).catch(()=>{const E=$('#smtx');if(E)E.innerHTML=`<p class="m">${T('Could not load the full story. Check the internet.','पूरी कहानी नहीं खुली। Internet देखें।')}</p>`});
const SOLD={kalam:['A._P._J._Abdul_Kalam',['Missile scientist and 11th President of India (1931–2015)','मिसाइल वैज्ञानिक और भारत के 11वें राष्ट्रपति (1931–2015)']],ansar:['',['Became an IAS officer at 21 in his first attempt','पहले ही प्रयास में 21 साल की उम्र में IAS बने']],marykom:['Mary_Kom',['Six-time world boxing champion and Olympic medallist','छह बार की विश्व मुक्केबाज़ी चैंपियन और ओलंपिक पदक विजेता']],kalpana:['Kalpana_Chawla',['First woman of Indian origin in space (1962–2003)','अंतरिक्ष में जाने वाली भारतीय मूल की पहली महिला (1962–2003)']],manjhi:['Dashrath_Manjhi',['"Mountain Man" who carved a road through a hill in Bihar','"माउंटेन मैन", जिन्होंने बिहार में पहाड़ काटकर रास्ता बनाया']],lijjat:['',['A women-run cooperative started in Mumbai in 1959','1959 में मुंबई में शुरू हुई महिलाओं की सहकारी संस्था']],kurien:['Verghese_Kurien',['Father of the White Revolution and of Amul','श्वेत क्रांति और Amul के जनक']]};
const pPhoto=(g,big)=>{const w=g.w??(SOLD[g.id]||[])[0];return `<span class="ph${big?' big':''}" style="background:linear-gradient(135deg,${GIMG[g.id]?pastel(g.bg):g.bg})">${GIMG[g.id]?`<img class="ill" src="${UI(GIMG[g.id])}" alt="" loading="lazy">`:`<i>${g.ic}</i>`}${w?`<img class="wp" data-wp="${esc(w)}"${big?' data-big="1"':''} alt="${esc(L(g.s))}" hidden referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span>`};
const pIntro=g=>g.i||(SOLD[g.id]||[])[1]||g.s;
const pCard=g=>`<a class="panel pcard3" href="#story/${g.id}">${pPhoto(g)}<div><b>${esc(L(g.s))}</b><span class="intro">${esc(L(pIntro(g)))}</span><span class="m">“${esc(L(g.t))}”</span></div></a>`;
/* ---------- प्रेरक कहानियाँ (Home पर नीचे छोटा हिस्सा, #stories) ---------- */
const STORIES=[
 {id:'kalam',ic:'🚀',bg:'#1e3a8a,#60a5fa',t:['From newspaper boy to President','अख़बार बेचने वाले से राष्ट्रपति तक'],s:['Dr. A.P.J. Abdul Kalam','डॉ. ए.पी.जे. अब्दुल कलाम'],
  b:[['Kalam grew up in a modest family in Rameswaram, Tamil Nadu. As a boy he sold newspapers to help his family.','कलाम रामेश्वरम (तमिलनाडु) के एक साधारण परिवार में पले। बचपन में परिवार की मदद के लिए अख़बार बेचते थे।'],
     ['He studied hard, became an aerospace scientist and led India\'s satellite launch vehicle and missile programmes.','उन्होंने मेहनत से पढ़ाई की, aerospace वैज्ञानिक बने और भारत के satellite launch vehicle और missile कार्यक्रमों का नेतृत्व किया।'],
     ['He became the 11th President of India (2002–2007) and was loved as the "People\'s President".','वे भारत के 11वें राष्ट्रपति (2002–2007) बने और "जनता के राष्ट्रपति" कहलाए।']],
  l:['Your background does not decide your future. Your effort does.','आपकी पृष्ठभूमि आपका भविष्य तय नहीं करती, आपकी मेहनत करती है।']},
 {id:'ansar',ic:'📚',bg:'#7c2d12,#f59e0b',t:['Auto driver\'s son who cleared UPSC at 21','21 साल में UPSC पास करने वाला ऑटो चालक का बेटा'],s:['Ansar Shaikh, IAS','अंसार शेख़, IAS'],
  b:[['Ansar grew up in Jalna, Maharashtra. His father drove an auto-rickshaw and money was always short.','अंसार जालना (महाराष्ट्र) में पले। पिता ऑटो-रिक्शा चलाते थे और घर में पैसों की हमेशा तंगी रहती थी।'],
     ['Relatives wanted him to leave school and start working, but he kept studying and moved to Pune for UPSC preparation.','रिश्तेदार चाहते थे कि वे पढ़ाई छोड़कर काम करें, पर उन्होंने पढ़ाई जारी रखी और UPSC की तैयारी के लिए पुणे गए।'],
     ['In 2015, at about 21, he cleared the Civil Services exam on his first attempt and became an IAS officer.','2015 में, लगभग 21 साल की उम्र में, उन्होंने पहले ही प्रयास में Civil Services परीक्षा पास की और IAS अधिकारी बने।']],
  l:['Hard times are not a reason to stop. They can be the reason to start.','मुश्किल हालात रुकने की वजह नहीं, शुरू करने की वजह बन सकते हैं।']},
 {id:'marykom',ic:'🥊',bg:'#9d174d,#f472b6',t:['A farmer\'s daughter who became world champion','किसान की बेटी जो विश्व चैंपियन बनी'],s:['M.C. Mary Kom','एम.सी. मैरी कॉम'],
  b:[['Mary Kom comes from a farming family in Manipur and helped her parents in the fields as a child.','मैरी कॉम मणिपुर के एक किसान परिवार से हैं और बचपन में खेतों में माता-पिता का हाथ बँटाती थीं।'],
     ['She started boxing at a time when few girls did, often without telling her family at first.','उन्होंने तब boxing शुरू की जब बहुत कम लड़कियाँ ऐसा करती थीं, शुरुआत में अक्सर घरवालों को बताए बिना।'],
     ['She became a six-time world champion and won an Olympic bronze medal at London 2012, even after becoming a mother.','वे छह बार विश्व चैंपियन बनीं और माँ बनने के बाद भी London 2012 Olympics में कांस्य पदक जीता।']],
  l:['Do not let others decide what is "right" for you. Prove it with your work.','दूसरों को यह तय मत करने दीजिए कि आपके लिए क्या "सही" है। अपने काम से साबित कीजिए।']},
 {id:'kalpana',ic:'🛰️',bg:'#312e81,#a78bfa',t:['From Karnal to space','करनाल से अंतरिक्ष तक'],s:['Kalpana Chawla','कल्पना चावला'],
  b:[['Kalpana Chawla grew up in Karnal, Haryana, and dreamed of flying from childhood.','कल्पना चावला करनाल (हरियाणा) में पलीं और बचपन से उड़ने का सपना देखती थीं।'],
     ['She studied aeronautical engineering in Chandigarh, then went to the USA for higher studies and joined NASA.','उन्होंने चंडीगढ़ से aeronautical engineering पढ़ी, फिर आगे की पढ़ाई के लिए अमेरिका गईं और NASA से जुड़ीं।'],
     ['In 1997 she became the first woman of Indian origin to go to space.','1997 में वे अंतरिक्ष जाने वाली भारतीय मूल की पहली महिला बनीं।']],
  l:['Big dreams from small towns are possible. Start with the next step.','छोटे शहर से बड़े सपने पूरे हो सकते हैं। बस अगला क़दम उठाइए।']},
 {id:'manjhi',ic:'⛰️',bg:'#365314,#a3e635',t:['The man who cut through a mountain','पहाड़ काटकर रास्ता बनाने वाला इंसान'],s:['Dashrath Manjhi','दशरथ मांझी'],
  b:[['Dashrath Manjhi was a labourer in a village near Gaya, Bihar. A hill stood between his village and the nearest town.','दशरथ मांझी गया (बिहार) के पास एक गाँव के मज़दूर थे। उनके गाँव और नज़दीकी शहर के बीच एक पहाड़ था।'],
     ['After his wife could not get timely treatment, he decided no one else should suffer like that.','पत्नी को समय पर इलाज न मिल पाने के बाद उन्होंने ठाना कि किसी और के साथ ऐसा न हो।'],
     ['With only a hammer and chisel, he worked for about 22 years and carved a road through the hill.','सिर्फ़ हथौड़ी और छेनी से, लगभग 22 साल मेहनत करके उन्होंने पहाड़ काटकर रास्ता बना दिया।']],
  l:['Small effort every day can move mountains.','रोज़ की छोटी मेहनत पहाड़ भी हिला सकती है।']},
 {id:'lijjat',ic:'🫓',bg:'#9a3412,#fdba74',t:['Seven women, ₹80 and a big dream','सात महिलाएँ, ₹80 और एक बड़ा सपना'],s:['Shri Mahila Griha Udyog Lijjat Papad','श्री महिला गृह उद्योग लिज्जत पापड़'],
  b:[['In 1959, seven women in Mumbai started making papad on a rooftop with about ₹80 borrowed money.','1959 में मुंबई की सात महिलाओं ने लगभग ₹80 उधार लेकर एक छत पर पापड़ बनाना शुरू किया।'],
     ['They kept quality high and shared the profit among all the women members.','उन्होंने quality ऊँची रखी और मुनाफ़ा सभी महिला सदस्यों में बाँटा।'],
     ['Lijjat grew into a large cooperative that gives work and income to tens of thousands of women across India.','लिज्जत एक बड़ी सहकारी संस्था बन गई, जो देशभर में हज़ारों महिलाओं को काम और कमाई देती है।']],
  l:['You do not need big money to start. Start small, work honestly and grow together.','शुरुआत के लिए बड़ा पैसा नहीं चाहिए। छोटे से शुरू करें, ईमानदारी से काम करें और साथ मिलकर बढ़ें।']},
 {id:'kurien',ic:'🥛',bg:'#1d4ed8,#bae6fd',t:['The man who made India the top milk producer','भारत को दूध में नंबर 1 बनाने वाले'],s:['Dr. Verghese Kurien, "Milkman of India"','डॉ. वर्गीज़ कुरियन, "Milkman of India"'],
  b:[['Verghese Kurien, an engineer, came to Anand in Gujarat and joined the small dairy cooperative of local farmers.','इंजीनियर वर्गीज़ कुरियन गुजरात के आणंद आए और वहाँ के किसानों की छोटी डेयरी सहकारी संस्था से जुड़े।'],
     ['He helped build Amul, owned by the farmers themselves, and led Operation Flood across the country.','उन्होंने किसानों की अपनी संस्था Amul को बनाने में मदद की और देशभर में Operation Flood का नेतृत्व किया।'],
     ['India went on to become the world\'s largest milk producer, and millions of small farmers earned more.','भारत दुनिया का सबसे बड़ा दूध उत्पादक बना, और लाखों छोटे किसानों की कमाई बढ़ी।']],
  l:['When people join hands, even small farmers can build something huge.','जब लोग हाथ मिलाते हैं, तो छोटे किसान भी कुछ बहुत बड़ा बना सकते हैं।']}
];
STORIES.push(...STORIES_X);
/* हर हिस्से से बारी-बारी, ताकि नई और अलग-अलग क्षेत्र की कहानियाँ ऊपर दिखें */
{const q=Object.values(SCAT).map(x=>x[2].split(' ')),o=[];for(let i=0;i<30;i++)for(const x of q)if(x[i])o.push(x[i]);const at=g=>{const i=o.indexOf(g.id);return i<0?999:i};STORIES.sort((a,b)=>at(a)-at(b))}
const sCard=g=>`<a class="panel scard" href="#story/${g.id}"><span class="sic" style="background:linear-gradient(135deg,${GIMG[g.id]?pastel(g.bg):g.bg})">${GIMG[g.id]?`<img src="${UI(GIMG[g.id])}" alt="" loading="lazy">`:g.ic}</span><div><b>${esc(L(g.t))}</b><span class="m">${esc(L(g.s))}</span></div></a>`;
function vStories(){
  return `<div class="wrap pg" style="max-width:980px"><a class="back" href="#">← ${T('Home','होम')}</a>${storySec()}</div>`;
}
function vStory(){
  const g=STORIES.find(x=>x.id===decodeURIComponent(location.hash.split('/')[1]||''));
  if(!g)return vStories();
  const i=STORIES.indexOf(g),nx=STORIES[(i+1)%STORIES.length];
  return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#stories">← ${T('All stories','सभी कहानियाँ')}</a>
   <div class="shero">${pPhoto(g,1)}<div><small>✨ ${T('Inspiring story','प्रेरक कहानी')}</small><h2>${esc(L(g.s))}</h2><p>${esc(L(pIntro(g)))}</p></div></div>
   <h2 style="margin-top:18px">${esc(L(g.t))}</h2>
   ${g.b.map(x=>`<p style="line-height:1.7">${esc(L(x))}</p>`).join('')}
   <div id="smtx" data-s="${esc(g.id)}"></div>
   <div class="note">💡 <b>${T('Lesson for you','आपके लिए सीख')}:</b> ${esc(L(g.l))}</div>
   ${FAU.some(a=>a.k===g.id)?`<a class="btn o" style="width:100%;margin-top:12px" href="${FBOOKS.some(b=>b.s===g.id)?'#freebooks/'+g.id:'#books'}">📚 ${T('Free books','मुफ़्त किताबें')}: ${esc(L(FAU.find(a=>a.k===g.id).t))}</a>`:''}
   <a class="panel scard" style="margin-top:14px" href="#story/${nx.id}">${pPhoto(nx)}<div><span class="m">${T('Next story','अगली कहानी')} →</span><b>${esc(L(nx.s))}</b></div></a>
   <div class="acts2" style="margin-top:14px"><a class="btn y" href="#experts">💬 ${T('Talk to an expert','Expert से बात करें')}</a><a class="btn o" href="#stories">✨ ${T('More stories','और कहानियाँ')}</a></div></div>`;
}
/* ---------- Stream चयन Test (10वीं के बाद), #test ; Expert/टीम चैट से live भेज सकते हैं ---------- */
const ST_INV='📝 Stream Test';
/* Chat में button वाला संदेश: शुरुआत से पहचाना जाता है, इसलिए ये शब्द न बदलें */
const BK_INV='📅 Session Booking',EQ_INV='📋 Enquiry Form';
const SINFO={
 M:{c:'#2563eb',n:['Science (Maths): PCM','साइंस (गणित): PCM'],j:['Engineering, computers, defence, architecture, research','इंजीनियरिंग, कंप्यूटर, डिफ़ेंस, आर्किटेक्चर, रिसर्च'],
  ok:['Comfortable with about 70%+ in both Maths and Science','गणित व विज्ञान दोनों में लगभग 70%+'],w:['Class 11 maths is much harder than Class 10; JEE needs 6–8 hours of study a day','11वीं का गणित 10वीं से काफ़ी कठिन होता है; JEE के लिए रोज़ 6–8 घंटे पढ़ाई']},
 B:{c:'#16a34a',n:['Science (Bio): PCB','साइंस (बायो): PCB'],j:['Doctor, nursing, pharmacy, biotech, agriculture','डॉक्टर, नर्सिंग, फ़ार्मेसी, बायोटेक, कृषि'],
  ok:['About 70%+ in Science and a good memory','विज्ञान में लगभग 70%+, याद करने की अच्छी क्षमता'],w:['NEET is very competitive; plan a Plan B (nursing, pharmacy, BSc) early','NEET में बहुत प्रतियोगिता; Plan B (नर्सिंग, फ़ार्मेसी, BSc) पहले से सोचें']},
 C:{c:'#f59e0b',n:['Commerce','कॉमर्स'],j:['CA, banking, business, BBA, finance','CA, बैंकिंग, बिज़नेस, BBA, फ़ाइनेंस'],
  ok:['With 60%+ in Maths, take Commerce with Maths','गणित में 60%+ हो तो गणित के साथ कॉमर्स लें'],w:['Maths helps a lot for CA and finance','CA/फ़ाइनेंस के लिए गणित बहुत मदद करता है']},
 A:{c:'#9333ea',n:['Arts / Humanities','आर्ट्स / ह्यूमैनिटीज़'],j:['IAS-IPS, lawyer, teacher, journalist, design','IAS-IPS, वकील, शिक्षक, पत्रकार, डिज़ाइन'],
  ok:['Good marks in languages and social science','भाषा और सामाजिक विज्ञान में अच्छे अंक'],w:['Not a stream for weak students: excellent for UPSC, law and design','कमज़ोर बच्चों की स्ट्रीम नहीं: UPSC, क़ानून, डिज़ाइन के लिए बेहतरीन']}};
const q_=(e,h,o)=>({q:[e,h],o:o.map(([k,oe,oh])=>({k,t:[oe,oh]}))});
const STQ=[
 q_('What do you enjoy most in your free time?','खाली समय में आपको सबसे ज़्यादा क्या करना अच्छा लगता है?',[['M','Opening up a mobile or machine to understand it, coding or making games','मोबाइल/मशीन खोलकर समझना, कोडिंग या गेम बनाना'],['B','Reading about plants, animals or the human body','पेड़-पौधे, जानवर या मानव शरीर के बारे में पढ़ना'],['A','Reading stories and books, debating, drawing or music','कहानी-किताबें पढ़ना, बहस करना, ड्रॉइंग या संगीत'],['C','Keeping money accounts, helping in a shop or business','पैसों का हिसाब, दुकान/बिज़नेस में हाथ बँटाना']]),
 q_('Which subject did you like most and find easy in Class 10?','10वीं में कौन-सा विषय सबसे पसंद और आसान लगा?',[['B','The biology / chemistry part of science','विज्ञान का जीव-विज्ञान/रसायन वाला भाग'],['M','Maths','गणित'],['C','Economics in social science, and everyday money sums','सामाजिक विज्ञान में अर्थशास्त्र, और रोज़ के हिसाब वाले सवाल'],['A','History, political science, Hindi / English','इतिहास, राजनीति विज्ञान, हिंदी/अंग्रेज़ी']]),
 q_('Sitting 1–2 hours to solve long, hard maths problems…','गणित के लंबे, कठिन सवाल 1–2 घंटे बैठकर हल करना…',[['A','I prefer to stay away from maths','मुझे गणित से दूर रहना पसंद है'],['M','Is fun, I like the challenge','मज़ा आता है, चुनौती अच्छी लगती है'],['C','I like percentage, interest, profit-loss sums','प्रतिशत, ब्याज, लाभ-हानि वाले सवाल पसंद हैं'],['B','Is okay, but I prefer subjects I understand and remember','ठीक है, पर समझकर याद करने वाले विषय ज़्यादा पसंद']]),
 q_('How do you see yourself 10–12 years from now?','10–12 साल बाद आप खुद को किस रूप में देखते हैं?',[['C','CA, bank officer, business owner or manager','CA, बैंक अधिकारी, बिज़नेस मालिक या मैनेजर'],['A','IAS/IPS, lawyer, teacher, journalist or designer','IAS/IPS, वकील, शिक्षक, पत्रकार या डिज़ाइनर'],['M','Engineer, software developer, pilot or army officer','इंजीनियर, सॉफ़्टवेयर डेवलपर, पायलट या आर्मी ऑफ़िसर'],['B','Doctor, nurse, pharmacist or scientist','डॉक्टर, नर्स, फ़ार्मासिस्ट या वैज्ञानिक']]),
 q_('What do you watch most on YouTube / TV?','यूट्यूब/टीवी पर आप सबसे ज़्यादा क्या देखते हैं?',[['B','Health, nature and animal documentaries','स्वास्थ्य, प्रकृति, जानवरों की डॉक्यूमेंट्री'],['M','Gadgets, rockets / space, technology','गैजेट, रॉकेट/स्पेस, टेक्नोलॉजी'],['A','News, history, films, art','समाचार, इतिहास, फ़िल्में, कला'],['C','Share market, business, startup stories','शेयर बाज़ार, बिज़नेस, स्टार्टअप की कहानियाँ']]),
 q_('Which job would you take in a school project?','स्कूल प्रोजेक्ट में आप कौन-सा काम लेना चाहेंगे?',[['C','Running a fair stall and keeping the cost-income account','मेले का स्टॉल चलाना, खर्च-कमाई का हिसाब रखना'],['A','A speech, play, poster or writing an article','भाषण, नाटक, पोस्टर या लेख लिखना'],['B','Lab experiments, growing plants, a model of the body','लैब प्रयोग, पौधे उगाना, शरीर का मॉडल'],['M','Making a circuit, robot or machine model','सर्किट, रोबोट या मशीन का मॉडल बनाना']]),
 q_('Which way of studying suits you best?','पढ़ाई का कौन-सा तरीका आपको सबसे ठीक लगता है?',[['M','Understanding formulas and logic to solve problems','फ़ॉर्मूले और लॉजिक समझकर सवाल हल करना'],['B','Remembering many names, diagrams and processes','बहुत सारे नाम, चित्र, प्रक्रियाएँ याद रखना'],['A','Writing my own opinion, arguments and ideas','अपनी राय, तर्क और विचार लिखना'],['C','Learning rules, laws and ways of accounting','नियम-क़ानून और हिसाब के तरीके सीखना']]),
 q_('Which long preparation are you ready for?','लंबी तैयारी के लिए आप किसके लिए तैयार हैं?',[['C','A professional course like CA Foundation along with Class 12','12वीं के साथ CA फ़ाउंडेशन जैसा प्रोफ़ेशनल कोर्स'],['M','2 years of coaching for an exam like JEE','2 साल JEE जैसी परीक्षा की कोचिंग'],['A','Preparing for govt jobs / UPSC along with graduation','ग्रेजुएशन के साथ सरकारी नौकरी/UPSC की तैयारी'],['B','Steady NEET preparation, then 5.5 years of study','NEET की लगातार तैयारी, फिर 5.5 साल की पढ़ाई']]),
 q_('How would you like to help someone?','किसी की मदद आप किस तरह करना पसंद करेंगे?',[['B','By caring for a sick or injured person','बीमार या घायल की देखभाल करके'],['A','By speaking up for their rights or teaching them','उसके हक़ के लिए बोलकर या उसे पढ़ाकर'],['C','By advising them to save money or grow their business','पैसे बचाने/कारोबार बढ़ाने की सलाह देकर'],['M','By fixing a broken thing or making an app / method for it','टूटी चीज़ ठीक करके या उसके लिए ऐप/तरीका बनाकर']]),
 q_('What is usually your role in a group of friends?','दोस्तों के ग्रुप में आपकी भूमिका अक्सर क्या होती है?',[['M','The one who finds the technical solution','समस्या का तकनीकी हल निकालने वाला'],['C','The one who handles accounts and planning','हिसाब और प्लानिंग संभालने वाला'],['A','The one who explains and leads','बोलकर समझाने वाला, लीडर'],['B','The one who observes carefully, careful and patient','ध्यान से देखने वाला, सावधान और धैर्यवान']])];
const ST_FAQ=[[['Does only Science make a good career?','क्या साइंस लेने से ही अच्छा करियर बनता है?'],['No. In the 2024 UPSC selections 29% were from humanities, and commerce graduates\' employability in 2026 was 62.8%, above science (61%). The right stream is the one the child can stick with and work hard in.','नहीं। 2024 के UPSC चयन में 29% उम्मीदवार ह्यूमैनिटीज़ से थे, और कॉमर्स ग्रेजुएट की रोज़गार-योग्यता 2026 में 62.8% रही, जो साइंस (61%) से ज़्यादा है। सही स्ट्रीम वही है जिसमें बच्चा टिक कर मेहनत कर सके।']],
 [['My child says friends are taking Science, so they will too?','बच्चा कहता है दोस्त साइंस ले रहे हैं, तो वह भी लेगा?'],['Most children who fall behind in Class 11 chose the stream because of friends. Show the test score and the child\'s goal, and let them decide.','दोस्तों की वजह से चुनी स्ट्रीम में 11वीं में सबसे ज़्यादा बच्चे पिछड़ते हैं। टेस्ट के अंक और बच्चे का लक्ष्य दिखाकर उसे खुद फ़ैसला करने दें।']],
 [['Can the stream be changed later?','क्या बाद में स्ट्रीम बदली जा सकती है?'],['Yes. A science student can do commerce / arts courses (BCom, BA, BBA, LLB) after Class 12. But an arts / commerce student cannot later become an engineer or doctor, so decide on science carefully.','हाँ। साइंस वाला 12वीं के बाद कॉमर्स/आर्ट्स के कोर्स (BCom, BA, BBA, LLB) कर सकता है। पर आर्ट्स/कॉमर्स वाला बाद में इंजीनियरिंग या डॉक्टर नहीं बन सकता, इसलिए साइंस का फ़ैसला सोच-समझकर लें।']],
 [['How accurate is this test?','यह टेस्ट कितना पक्का है?'],['It is a simple tool to know interest, not a psychological exam. Read the result together with marks, the child\'s wish and the family\'s situation.','यह रुचि जानने का सरल टूल है, मनोवैज्ञानिक परीक्षा नहीं। इसके नतीजे को अंक, बच्चे की इच्छा और परिवार की स्थिति के साथ मिलाकर देखें।']]];
const KH=['क','ख','ग','घ'];
let tst={step:'intro',i:0,ans:[],m:'',s:'',inv:false,sent:false};
const stLast=()=>{try{return JSON.parse(localStorage.getItem('pStream')||'null')}catch(e){return null}};
function stScore(ans){const sc={M:0,B:0,C:0,A:0};ans.forEach((a,i)=>{const o=STQ[i]?.o[a];if(o)sc[o.k]++});return sc}
function stRead(sc){
  const N=STQ.length,ar=Object.entries(sc).sort((a,b)=>b[1]-a[1]),[k1,n1]=ar[0],[k2,n2]=ar[1],strong=Math.ceil(N/2);
  if(n1>=strong)return {top:k1,ks:[k1],t:T(`Strong sign: ${L(SINFO[k1].n)} (${n1} of ${N} answers).`,`मज़बूत संकेत: ${L(SINFO[k1].n)} (${N} में से ${n1} जवाब)।`)};
  if(sc.M>=3&&sc.M<=4&&sc.B>=3&&sc.B<=4)return {top:'MB',ks:['M','B'],t:T('Maths and Bio are both 3–4: consider PCMB (Maths + Bio). Both paths stay open, but the study load is higher.','M और B दोनों 3–4: PCMB (गणित + बायो) पर विचार करें। दोनों रास्ते खुले रहते हैं, पर पढ़ाई का बोझ ज़्यादा।')};
  if(n1===n2)return {top:k1+k2,ks:[k1,k2],t:T(`Two streams are equal (${L(SINFO[k1].n)} and ${L(SINFO[k2].n)}): decide with Class 10 marks and the child's goal.`,`दो स्ट्रीम बराबर (${L(SINFO[k1].n)} और ${L(SINFO[k2].n)}): 10वीं के अंकों और बच्चे के लक्ष्य से तय करें।`)};
  if(n1<=3)return {top:'X',ks:[k1],t:T('The scores are scattered: let the child meet 2–3 people from different careers, then take the test again.','अंक बिखरे हुए हैं: बच्चे को 2–3 करियर के लोगों से मिलवाएँ, फिर दोबारा टेस्ट लें।')};
  return {top:k1,ks:[k1],t:T(`Leaning towards ${L(SINFO[k1].n)}. Check it with Class 10 marks.`,`झुकाव ${L(SINFO[k1].n)} की तरफ़ है। 10वीं के अंकों से मिलाकर देखें।`)};
}
function stMarks(k,m,s){
  if(m===''&&s==='')return '';m=+m;s=+s;
  const good=k==='M'?(m>=70&&s>=70):k==='B'?s>=70:k==='C'?true:true;
  const extra=k==='C'&&m>=60?T(' Take Commerce with Maths.',' गणित के साथ कॉमर्स लें।'):'';
  return good?`✅ ${T('Your marks suit this stream.','आपके अंक इस स्ट्रीम के लिए ठीक हैं।')}${extra}`:`⚠️ ${T('This stream usually needs','इस स्ट्रीम के लिए आमतौर पर')}: ${L(SINFO[k].ok)}. ${T('It will need extra effort: talk to an expert.','ज़्यादा मेहनत लगेगी: expert से बात करें।')}`;
}
function stMsg(r){
  const sc=stScore(r.ans),rd=stRead(sc),ks=rd.ks.map(k=>L(SINFO[k].n)).join(' + ');
  return [`📊 ${T('Stream Test result','Stream Test नतीजा')}: ${ks}`,
   `M ${sc.M} · B ${sc.B} · C ${sc.C} · A ${sc.A}`,
   (r.m!==''||r.s!=='')?`${T('Class 10','10वीं')}: ${T('Maths','गणित')} ${r.m||'—'}% · ${T('Science','विज्ञान')} ${r.s||'—'}%`:'',
   `${T('Answers','जवाब')}: ${r.ans.map(a=>KH[a]).join(' ')}`,rd.t].filter(Boolean).join('\n').slice(0,1000);
}
const stCanSend=()=>!!(uid&&mine.chat&&chatActive(mine.chat));
async function stSend(r){
  if(!stCanSend())return toast(T('Open a chat session to send the result to your expert','नतीजा expert को भेजने के लिए चैट सेशन चालू करें'),3500);
  try{await pushMsg(uid,'s',stMsg(r));tst.sent=true;toast(T('Result sent to your expert ✓','नतीजा आपके expert को भेज दिया ✓'));drawTest()}
  catch(e){toast(T('Could not send. Is your session open?','नहीं भेज सके। क्या आपका सेशन चालू है?'),3500)}
}
function vTest(){return `<div class="wrap pg st" style="max-width:640px"><a class="back" href="#">← ${T('Home','होम')}</a><div id="stbox"></div></div>`}
function drawTest(){
  const B=$('#stbox');if(!B)return;const N=STQ.length;
  // Test सिर्फ़ Login के बाद
  if(configured&&!ready){B.innerHTML=`<p class="m">${T('Loading…','लोड हो रहा है…')}</p>`;return}
  if(configured&&!uid){B.innerHTML=`<div class="stintro"><img src="${UI('right-direction')}" alt="" style="max-width:220px;width:60%;display:block;margin:0 auto 10px"><h2 style="text-align:center">📝 ${T('Which stream after Class 10?','10वीं के बाद कौन-सी stream?')}</h2><p class="m" style="text-align:center">${T('10 questions · result at once · free','10 सवाल · तुरंत नतीजा · मुफ़्त')}</p></div>`+loginBox(T('Please login to take the free stream test. After the test you can send your result to a ConsultBaat expert for guidance.','मुफ़्त Stream Test देने के लिए पहले Login करें। Test के बाद आप अपना नतीजा ConsultBaat expert को भेजकर मार्गदर्शन ले सकते हैं।'));return}
  if(tst.step==='q'){
    const q=STQ[tst.i],cur=tst.ans[tst.i];
    B.innerHTML=`<div class="stbar"><span>${T('Question','सवाल')} ${tst.i+1}/${N}</span><i style="width:${Math.round(tst.i/N*100)}%"></i></div>
     <h2 class="stq">${esc(L(q.q))}</h2><div class="stopts">${q.o.map((o,j)=>`<button class="stopt${cur===j?' on':''}" data-st="o${j}"><b>${KH[j]}</b><span>${esc(L(o.t))}</span></button>`).join('')}</div>
     <div class="acts2" style="margin-top:14px">${tst.i?`<button class="btn s o" data-st="back">← ${T('Previous','पिछला')}</button>`:''}<button class="btn s o" data-st="quit">✕ ${T('Stop','रोकें')}</button></div>
     <p class="note">${T('Choose what you really like, not what "should" look good.','जो सच में पसंद है वह चुनें, जो "अच्छा लगना चाहिए" वह नहीं।')}</p>`;return;
  }
  if(tst.step==='marks'){
    B.innerHTML=`<div class="stbar"><span>${T('Almost done','बस हो गया')}</span><i style="width:100%"></i></div><h2 class="stq">${T('Class 10 marks (optional)','10वीं के अंक (ज़रूरी नहीं)')}</h2>
     <div class="form"><div><label class="f" for="st-m">${T('Maths %','गणित %')}</label><input class="in" id="st-m" inputmode="numeric" maxlength="3" value="${esc(tst.m)}"></div>
     <div><label class="f" for="st-s">${T('Science %','विज्ञान %')}</label><input class="in" id="st-s" inputmode="numeric" maxlength="3" value="${esc(tst.s)}"></div></div>
     <div class="acts2" style="margin-top:14px"><button class="btn y" data-st="res">✅ ${T('See result','नतीजा देखें')}</button><button class="btn s o" data-st="skip">${T('Skip','छोड़ें')}</button></div>`;return;
  }
  if(tst.step==='res'){
    const r=stLast()||{ans:tst.ans,m:tst.m,s:tst.s},sc=stScore(r.ans),rd=stRead(sc),k=rd.ks[0],I=SINFO[k],mx=Math.max(1,...Object.values(sc));
    B.innerHTML=`<div class="stres" style="--c:${I.c}"><small>${T('Your stream','आपकी स्ट्रीम')}</small><h2>${rd.ks.map(x=>esc(L(SINFO[x].n))).join(' + ')}</h2><p>${esc(L(I.j))}</p></div>
     <p class="stread">${esc(rd.t)}</p>
     <div class="stbars">${Object.keys(SINFO).map(x=>`<div><span>${esc(L(SINFO[x].n))}</span><i><em style="width:${sc[x]/mx*100}%;background:${SINFO[x].c}"></em></i><b>${sc[x]}</b></div>`).join('')}</div>
     ${rd.ks.map(x=>`<div class="panel sttip"><b>${esc(L(SINFO[x].n))}</b><div>📘 ${esc(L(SINFO[x].ok))}</div><div>⚠️ ${esc(L(SINFO[x].w))}</div>${stMarks(x,r.m??'',r.s??'')?`<div class="stmk">${stMarks(x,r.m??'',r.s??'')}</div>`:''}</div>`).join('')}
     ${tst.sent?`<p class="stok">✅ ${T('Sent to your expert in chat','चैट में आपके expert को भेज दिया')}</p>`:stCanSend()?`<button class="btn y" style="width:100%;margin:6px 0" data-st="send">📤 ${T('Send result to my expert','नतीजा मेरे expert को भेजें')}</button>`:''}
     <div class="acts2" style="margin-top:10px">${tst.sent||stCanSend()?`<a class="btn o" href="#chat">💬 ${T('Back to chat','चैट पर वापस')}</a>`:`<a class="btn y" href="#experts">💬 ${T('Talk to an expert','Expert से बात करें')}</a><a class="btn o" href="#book">📅 ${T('Book a session','Session Booking')}</a>`}<button class="btn s o" data-st="again">🔁 ${T('Take again','दोबारा दें')}</button></div>
     <details class="panel stfaq"><summary><b>👨‍👩‍👧 ${T('Parents often ask','पेरेंट्स अक्सर पूछते हैं')}</b></summary>${ST_FAQ.map(([q,a])=>`<p><b>${esc(L(q))}</b><br>${esc(L(a))}</p>`).join('')}</details>
     <p class="note">${T('This is a guidance tool; the final decision belongs to the family.','यह मार्गदर्शन टूल है, अंतिम फ़ैसला परिवार का है।')}</p>`;return;
  }
  const last=stLast();
  B.innerHTML=`<div class="stint"><img src="${UI('right-direction')}" alt=""><div><small>${T('FREE · 10 questions · 10 min','मुफ़्त · 10 सवाल · 10 मिनट')}</small><h2>${T('Which stream after Class 10?','10वीं के बाद कौन-सी स्ट्रीम?')}</h2></div></div>
   <div class="stfour">${Object.values(SINFO).map(I=>`<div style="--c:${I.c}"><b>${esc(L(I.n))}</b><span>${esc(L(I.j))}</span></div>`).join('')}</div>
   <ul class="gul"><li>${T('Pick one option in each question.','हर सवाल में एक विकल्प चुनें।')}</li><li>${T('The child answers honestly, parents do not tell the answers.','बच्चा खुद, ईमानदारी से जवाब दे, माता-पिता बीच में न बताएँ।')}</li></ul>
   <button class="btn y" style="width:100%;font-size:18px" data-st="start">▶️ ${T('Start the test','टेस्ट शुरू करें')}</button>
   ${last?`<button class="btn s o" style="width:100%;margin-top:10px" data-st="last">📊 ${T('See my last result','मेरा पिछला नतीजा देखें')}</button>`:''}`;
}
function stClick(a){
  const N=STQ.length;
  if(a==='start'||a==='again'){tst={step:'q',i:0,ans:[],m:'',s:'',inv:a==='again'&&tst.inv,sent:false};if(location.hash!=='#test')location.hash='test';else drawTest();scrollTo(0,0);return}
  if(a==='last'){tst.step='res';drawTest();return}
  if(a==='quit'){tst.step='intro';drawTest();return}
  if(a==='back'){if(tst.i)tst.i--;drawTest();return}
  if(a[0]==='o'){tst.ans[tst.i]=+a.slice(1);drawTest();setTimeout(()=>{if(tst.i<N-1)tst.i++;else tst.step='marks';drawTest();scrollTo(0,0)},220);return}
  if(a==='res'||a==='skip'){
    const cl=v=>{v=String(v||'').replace(/\D/g,'');return v===''?'':String(Math.min(100,+v))};
    tst.m=a==='skip'?'':cl($('#st-m')?.value);tst.s=a==='skip'?'':cl($('#st-s')?.value);
    const r={ans:tst.ans.slice(0,N),m:tst.m,s:tst.s,at:Date.now()};localStorage.setItem('pStream',JSON.stringify(r));
    tst.step='res';tst.sent=false;drawTest();scrollTo(0,0);if(tst.inv&&stCanSend())stSend(r);return}
  if(a==='send'){const r=stLast();if(r)stSend(r);return}
  if(a==='inv'){tst.inv=true;tst={...tst,step:'q',i:0,ans:[],sent:false};location.hash='test';return}
  if(a==='push'){stInvite();return}
}
async function stInvite(){
  const side=route()==='xp'?'e':'t',cid=side==='e'?xp.cid:team.cid;if(!cid)return;
  if(!ttOpenFor(cid,side))return;
  try{await pushMsg(cid,side,`${ST_INV}: 10वीं के बाद कौन-सी स्ट्रीम? अभी यह 10 सवालों का टेस्ट दें, नतीजा यहीं मेरे पास आ जाएगा।\nWhich stream after Class 10? Please take this 10-question test now; your result will come to me here.`);toast(T('Test sent ✓ The result will appear in this chat.','Test भेज दिया ✓ नतीजा इसी चैट में आएगा।'),3500)}
  catch(e){toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}
}

/* ---------- 57 टेस्ट: छात्र #tests / #t/<id>; expert और टीम chat से भेजें, नतीजे की रिपोर्ट chat में ---------- */
let TS=null,tsP=null,ttUi={q:'',c:'all'},tk={id:null},ttBusy=false;
const loadTests=()=>tsP||(tsP=Promise.all([import('./tests-data.js?v=3'),loadTadv()]).then(([m])=>{prepare(m.TESTS.map(t=>t.g={t,id:t.id,k:t.w}).map(g=>Object.assign(g,{T:g.t,t:g.t.t,s:[],b:'',c:g.t.c})));return TS=m.TESTS}).catch(e=>{tsP=null;throw e}));
const tsErr=()=>`<div class="empty">${T('Could not load the tests. Check the internet and open this again.','टेस्ट नहीं खुले। Internet देखें और दोबारा खोलें।')}</div>`;
const tById=id=>(TS||[]).find(x=>x.id===id);
const tFind=q=>pptFind(TS.map(t=>t.g),q).map(x=>x.g.T);
const tkKey=()=>'pTests_'+(uid||'');
const tkSaved=()=>{try{return JSON.parse(localStorage.getItem(tkKey())||'{}')||{}}catch(e){return {}}};
const tkSave=(id,v)=>{const o=tkSaved();o[id]=v;try{localStorage.setItem(tkKey(),JSON.stringify(o))}catch(e){}};
function ttOpenFor(cid,side){
  const c=((side==='e'?xp.inbox:team.inbox)||[]).find(x=>x.id===cid)||{};
  if(isOpen(c)||c.live)return true;
  toast(side==='e'?T('This student has no open session.','इस छात्र का कोई सेशन चालू नहीं है।'):T('Open the session first (🔓 button). Without it the student cannot send the result.','पहले सेशन खोलें (🔓 बटन)। उसके बिना छात्र नतीजा नहीं भेज सकता।'),5000);return false;
}
const vTests=()=>{
  const h=`<div class="wrap pg" style="max-width:860px"><a class="back" href="#">← ${T('Home','होम')}</a><h2>🧩 ${T('Free Career and Life Tests','मुफ़्त करियर और लाइफ़ टेस्ट')}</h2>`;
  if(!ready)return h+`<p class="m">${T('Loading…','लोड हो रहा है…')}</p></div>`;
  if(configured&&!uid)return h+loginBox(T('Login once and every test is free.','एक बार Login करें, सारे टेस्ट मुफ़्त हैं।'))+'</div>';
  return h+`<p class="lead">${canPpt()?T('To send one, open the student\u2019s chat and tap "Send a test". Here you can try them yourself.','भेजने के लिए छात्र की chat खोलें और "Test भेजें" दबाएँ। यहाँ आप ख़ुद देकर देख सकते हैं।'):T('Choose any test. You get the full report at once, free.','कोई भी टेस्ट चुनें। पूरी रिपोर्ट तुरंत और मुफ़्त मिलेगी।')}</p>${ttPanel()}${canPpt()?'':bookBox()}</div>`;
};
/* guide / टेस्ट के बाद: और मदद के लिए expert के साथ 1-to-1 सेशन */
const bookBox=()=>`<div class="panel" style="margin-top:18px;text-align:center"><b>${T('Need more help?','और मदद चाहिए?')}</b><p style="margin:6px 0 12px">${T('Book a 1-to-1 session with our expert.','हमारे expert के साथ 1-to-1 सेशन बुक करें।')}</p><a class="btn y" href="#book">📅 ${T('Book a 1-to-1 session','1-to-1 सेशन बुक करें')}</a></div>`;
const ttPanel=()=>`<input class="in" id="ttq" type="search" autocomplete="off" value="${esc(ttUi.q)}" placeholder="${T('Search: after 12th, stress, part-time, NEET…','खोजें: 12वीं के बाद, तनाव, part-time, NEET…')}"><div class="chips hs" id="ttcats" style="margin:10px 0"></div><div id="tslist"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div>`;
const ttMeta=t=>t.id==='stream'?T('10 questions','10 सवाल'):`${t.q.length} ${T('questions','सवाल')}`;
const ST_T={id:'stream',c:'path',e:'📝',t:['Which stream after Class 10?','10वीं के बाद कौन-सी स्ट्रीम?']};
function ttRow(t){
  const send=!!pptConv();
  return `<div class="ttr"><i>${t.e}</i><div><b>${esc(L(t.t))}</b><span class="m">${ttMeta(t)}</span>${send&&t.q?`<details><summary>${T('See the questions','सवाल देखें')}</summary><ol>${t.q.map(q=>`<li>${esc(L(q[0]))}</li>`).join('')}</ol></details>`:''}</div>${send?`<button type="button" class="btn s y" data-tt="send|${t.id}">📤 ${T('Send','भेजें')}</button>`:`<a class="btn s y" href="#${t.id==='stream'?'test':'t/'+t.id}">${T('Start','शुरू')}</a>`}</div>`;
}
function drawTests(){
  const E=$('#tslist'),C=$('#ttcats');if(!E||!C||!TS)return;
  const all=[ST_T,...TS],ok=t=>ttUi.c==='all'||t.c===ttUi.c,q=ttUi.q.trim();
  C.innerHTML=[['all',['🧩',['All','सभी']]],...Object.entries(TCAT)].map(([k,[ic,t]])=>`<button type="button" class="chip ${ttUi.c===k?'on':''}" data-tt="cat|${k}">${ic} ${esc(L(t))} (${all.filter(x=>k==='all'||x.c===k).length})</button>`).join('');
  if(q){const r=tFind(q).filter(ok);if(/stream|स्ट्रीम|10/i.test(q)&&ok(ST_T))r.unshift(ST_T);E.innerHTML=r.length?r.map(ttRow).join(''):`<div class="empty">${T('No test found. Try another word or pick a section.','कोई टेस्ट नहीं मिला। दूसरा शब्द लिखें या section चुनें।')}</div>`;return}
  E.innerHTML=Object.entries(TCAT).filter(([k])=>ttUi.c==='all'||ttUi.c===k).map(([k,[ic,t]])=>`<h3 class="subh">${ic} ${esc(L(t))}</h3>${all.filter(x=>x.c===k).map(ttRow).join('')}`).join('');
}
function ttOpen(){
  const E=$('#tsendf');if(!E)return;if($('#ttq')){E.innerHTML='';return}
  ttUi={q:'',c:'all'};
  E.innerHTML=`<div class="panel pptbox"><div class="ppth"><b>📝 ${T('Choose a test and send it','टेस्ट चुनें और भेजें')}</b><button type="button" class="btn s o" data-tt="open">✖ ${T('Close','बंद करें')}</button></div><p class="m" style="margin:0 0 10px">${T('The student can take it in Hindi or English. The report comes to this chat by itself.','छात्र हिंदी या English में दे सकता है। रिपोर्ट अपने-आप इसी chat में आएगी।')}</p>${ttPanel()}</div>`;
  loadTests().then(drawTests).catch(()=>{const x=$('#tslist');if(x)x.innerHTML=tsErr()});E.scrollIntoView({block:'nearest',behavior:'smooth'});
}
async function ttSend(id){
  if(ttBusy)return;const side=route()==='xp'?'e':'t',cid=pptConv();if(!cid)return;
  if(id==='stream'){await stInvite();if($('#ttq'))$('#tsendf').innerHTML='';return}
  const t=tById(id);if(!t||!ttOpenFor(cid,side))return;ttBusy=true;if($('#ttq'))$('#tsendf').innerHTML='';toast(T('Sending…','भेज रहे हैं…'),9000);
  try{await withTimeout(pushMsg(cid,side,`📝 ${t.t[1]}\n${t.t[0]}\n\nकृपया यह ${t.q.length} सवालों का छोटा टेस्ट दें (हिंदी या English)। आपके जवाब और नतीजा यहीं मेरे पास आएँगे।\nPlease take this short ${t.q.length}-question test (Hindi or English). Your answers and result will come to me here.\n[test:${id}]`));
    toast(T('Test sent ✓ The report will appear in this chat.','टेस्ट भेज दिया ✓ रिपोर्ट इसी chat में आएगी।'),3500)}
  catch(e){toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}finally{ttBusy=false}
}
/* इस छात्र की सारी टेस्ट रिपोर्ट, chat के ऊपर एक जगह */
function drawReg(arr){
  const E=$('#treg');if(!E)return;const r=arr.map(m=>[m,m.by==='s'&&parseTag(m.t)]).filter(([,g])=>g&&g.k==='result').reverse();
  if(!r.length||!TS){E.innerHTML='';return}
  const op=E.querySelector('details')?.open;
  E.innerHTML=`<details class="treg"${op?' open':''}><summary>📋 ${T('Test reports','टेस्ट रिपोर्ट')} (${r.length})</summary>${r.map(([m,g])=>{const t=tById(g.id);if(!t||!okAns(t,g.a))return '';const R=report(t,g.a,readForm(g.t),L);return `<div><button type="button" data-tt="go|${m.at}"><b>${R.alert.length?'🚨 ':''}${t.e} ${esc(L(t.t))}</b><span>${esc(R.gist[0])}</span><small>${fmtDT(m.at)}</small></button></div>`}).join('')}</details>`;
}
async function ttFull(id){
  if(ttBusy)return;const side=route()==='xp'?'e':'t',cid=pptConv(),t=tById(id);if(!cid||!t||!ttOpenFor(cid,side))return;ttBusy=true;
  try{await withTimeout(pushMsg(cid,side,`🔓 आपकी पूरी रिपोर्ट खुल गई: ${t.t[1]}\nYour full report is open: ${t.t[0]}\n[full:${id}]`));toast(T('Full report opened for the student ✓','छात्र के लिए पूरी रिपोर्ट खुल गई ✓'),3500)}
  catch(e){toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}finally{ttBusy=false}
}
function ttBub(g,m,side){
  if(g.k==='full')return linkify(g.t)+(side==='s'&&m.by!=='s'?`<button class="btn y stinv" data-tt="res|${g.id}">📋 ${T('See my full report','मेरी पूरी रिपोर्ट देखें')}</button>`:'');
  if(g.k==='test'){const s=side==='s'&&m.by!=='s',v=s&&tkSaved()[g.id];return linkify(g.t)+(s?`<button class="btn y stinv" data-tt="${v?'res':'inv'}|${g.id}">${v&&!v.sent?'📤 '+T('Send my result','मेरा नतीजा भेजें'):v?'📋 '+T('See my report','मेरी रिपोर्ट देखें'):'📝 '+T('Start the test','टेस्ट शुरू करें')}</button>`:'')}
  const t=tById(g.id);if(side==='s'&&m.by==='s')return linkify(g.t)+`<button class="btn y stinv" data-tt="res|${g.id}">📋 ${T('See my report','मेरी रिपोर्ट देखें')}</button>`;
  if(side==='s'||m.by!=='s'||!t||!okAns(t,g.a))return linkify(g.t);
  return ttReport(t,g.a,readForm(g.t),m.at);
}
const li=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
function ttReport(t,a,f,at){
  t=cut(t,a);
  const R=report(t,a,f,L),e=esc,cid=pptConv(),K=(team.files||{})[cid]||{},nm=((route()==='xp'?xp.inbox:team.inbox)||[]).find(x=>x.id===cid)?.name;
  const bio=[[T('Name','नाम'),route()==='xp'?String(nm||'').split(/\s+/)[0]:nm],[T('Class / work','कक्षा / काम'),f.c],[T('Marks','अंक'),f.m],[T('Place','जगह'),f.p||K.city],[T('Goal','लक्ष्य'),f.g||K.goal]].filter(x=>x[1]);
  return `<div class="rpt" id="rp${at}"><h4>📋 ${T('Test report','टेस्ट रिपोर्ट')}: ${e(L(t.t))}</h4>
   ${R.alert.length?`<div class="ral"><b>🚨 ${T('Talk about this first','पहले इस पर बात करें')}</b>${li(R.alert.map(i=>`${e(L(t.q[i][0]))}: <b>${e(L(SCALE[+a[i]]))}</b>`))}${e(L(HELP))}</div>`:''}
   <p><b>${e(R.gist.join(' '))}</b></p>
   <details data-rq="r${at}"${rqOpen.has('r'+at)?' open':''}><summary>📖 ${T('See what to say to the student','छात्र से क्या कहना है, देखें')}</summary>
   ${bio.length?`<h5>👤 ${T('Student','छात्र')}</h5><dl>${bio.map(([k,v])=>`<dt>${k}</dt><dd>${e(v)}</dd>`).join('')}</dl>`:''}${f.w?`<p class="rw">💬 “${e(f.w)}”</p>`:''}
   <h5>📊 ${T('Result','नतीजा')}</h5>${ttBars(t,R)}
   <h5>🔎 ${T('What you can assume','आप क्या अनुमान लगा सकते हैं')}</h5>${li(R.guess.map(e))}
   <div class="rsg"><h5>✅ ${T('Suggest this','आप यह suggest करें')}</h5>${li(R.sug.map(([x,y])=>`<b>${e(x)}</b>: ${e(y)}`))}</div>
   <h5>❓ ${T('Ask next','आगे यह पूछें')}</h5>${li(R.ask.map(e))}</details>
   <p class="stok">✅ ${T('The student can already see the full report','छात्र को पूरी रिपोर्ट पहले से दिखती है')}</p>
   <details><summary>📄 ${T('Full report','पूरी रिपोर्ट')}</summary>${repFull(t,a,f,at)}</details>
   <details data-rq="${at}"${rqOpen.has(String(at))?' open':''}><summary>${T('All questions and answers','सारे सवाल और जवाब')} (${t.q.length})</summary><ol>${t.q.map((q,i)=>`<li>${e(L(q[0]))}<br><b>→ ${e(L(t.k==='c'?q[1][a.charCodeAt(i)-97]:SCALE[+a[i]]))}</b></li>`).join('')}</ol></details>
   <small>${T('A guide for the talk, not a diagnosis or a final decision.','यह बातचीत के लिए मदद है, बीमारी की जाँच या अंतिम फ़ैसला नहीं।')}</small></div>`;
}
const rqOpen=new Set();document.addEventListener('toggle',e=>{const k=e.target.dataset?.rq;if(k)e.target.open?rqOpen.add(k):rqOpen.delete(k)},true);
const ttBars=(t,R)=>`<div class="stbars">${t.a.map((x,i)=>`<div><span>${esc(L(x[0]))}</span><i><em style="width:${R.pct[i]}%;background:${t.k==='c'?(i===R.rank[0]?'#4338ca':'#a5b4fc'):['#16a34a','#f59e0b','#dc2626'][level(R.pct[i])]}"></em></i><b>${t.k==='c'?R.n[i]:R.pct[i]+'%'}</b></div>`).join('')}</div>${t.k==='r'?`<p class="m" style="margin:0 0 8px">${T('Higher % means more difficulty.','ज़्यादा % मतलब ज़्यादा दिक़्क़त।')}</p>`:''}`;
/* छात्र का टेस्ट */
const vTake=()=>`<div class="wrap pg st" style="max-width:640px"><a class="back" href="#${tk.inv?'chat':'tests'}">← ${tk.inv?T('Back to chat','चैट पर वापस'):T('All tests','सभी टेस्ट')}</a><div id="tkbox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
/* पूरी रिपोर्ट: छात्र के नतीजे में और expert की रिपोर्ट के अंदर एक जैसी */
let TADV=null;const loadTadv=()=>TADV?Promise.resolve():import('./tests-adv.js?v=3').then(m=>{TADV=m.TADV}).catch(()=>{});
const TKT={c:['Posts and pay','पद और कमाई'],p:['What to do when','कब क्या करें'],n:['Key numbers','ज़रूरी आँकड़े'],m:['Money','पैसे का हिसाब']};
function repFull(t,a,f,at,old){
  const F=full(t,a,f,L,TADV,old),e=esc,c=t.k==='c';
  const info=i=>`<div class="rin"><b>${e(i.t)}</b><b class="rk">${e(L(TKT[i.k]))}</b><dl>${i.l.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl><p class="rbad">⚠️ <b>${T('Biggest mistake','सबसे बड़ी ग़लती')}:</b> ${e(i.x)}</p></div>`;
  return `${F.sure?`<p class="rsure s${F.conf}">${e(F.sure)}</p>`:''}${F.was?`<p class="rsure s1">🔁 ${e(F.was)}</p>`:''}
   ${F.why.length?`<h5>🔎 ${T('Why this result: your own answers','यह नतीजा क्यों: आपके अपने जवाब')}</h5><ul>${F.why.slice(0,5).map(([q,x])=>`<li>${e(q)} <b>→ ${e(x)}</b></li>`).join('')}</ul>`:''}
   ${F.areas.map((x,j)=>`<div class="rar"><h5>${c?(j?'🥈 '+T('Second option','दूसरा विकल्प'):'🥇 '+T('First option','पहला विकल्प')):LV[x.lv][2]+' '+T('Work on this','इस पर काम करें')}: ${e(x.name)} <small>${x.pct}%</small></h5><p>${e(x.tip)}</p>${F.safe?'':x.info.map(info).join('')}${!F.safe&&x.info[0]?`<details><summary>${T('Common questions','अक्सर पूछे सवाल')}</summary>${x.info.flatMap(i=>i.q).slice(0,3).map(([q,z])=>`<p><b>${e(q)}</b><br>${e(z)}</p>`).join('')}</details>`:''}</div>`).join('')}
   <h5>🗓️ ${T('Your 30-day plan','आपका 30 दिन का प्लान')}</h5><ol class="rpl">${F.plan.map(([w,d])=>`<li><b>${w}</b>${e(d)}</li>`).join('')}</ol>
   <div class="rsg"><h5>👨‍👩‍👧 ${T('For parents','माता-पिता के लिए')}</h5><p>${e(F.home)}</p></div>
   <p class="m rnt">${T('Amounts are rough estimates and vary by city, college and skill. Check the official notice before applying.','रक़म मोटा अनुमान है; शहर, कॉलेज और हुनर से बदलती है। फ़ॉर्म भरने से पहले आधिकारिक सूचना देखें।')}</p>`;
}
/* नया नतीजा (h:1): छात्र को क्या सही है (लगभग 70%) दिखता है; कैसे करना है expert chat से खोलता है। ख़तरे या गंभीर तनाव में कुछ नहीं छिपता */
const fullGiven=(arr,id)=>(arr||[]).some(m=>{if(m.by!=='t'&&m.by!=='e')return false;const g=parseTag(m.t);return !!g&&g.k==='full'&&g.id===id});
const tkOpenFull=()=>{const o=tkSaved();Object.keys(o).forEach(id=>{if(o[id].h&&!o[id].full&&fullGiven(chat.msgs,id))tkSave(id,{...o[id],full:1})})};
const tkFromChat=id=>{for(const m of [...(chat.msgs||[])].reverse()){const g=m.by==='s'&&parseTag(m.t),t=g&&g.k==='result'&&g.id===id&&tById(id);if(t&&okAns(t,g.a)){tkSave(id,{a:g.a,f:readForm(g.t),at:m.at,sent:1,h:1});return true}}return false};
const tkLang=()=>`<div class="tkl"><button type="button" class="chip ${LANG==='hi'?'on':''}" data-lang="hi">हिंदी</button><button type="button" class="chip ${LANG==='en'?'on':''}" data-lang="en">English</button></div>`;
function drawTake(){
  const B=$('#tkbox');if(!B||!TS)return;if(!ready)return;
  const id=location.hash.split('/')[1]||'',t=tById(id);
  if(!t){B.innerHTML=`<div class="panel empty">${T('This test was not found.','यह टेस्ट नहीं मिला।')} </div>`;return}
  if(configured&&!uid){B.innerHTML=`<h2>${t.e} ${esc(L(t.t))}</h2>`+loginBox(T('Please login to take the test.','टेस्ट देने के लिए पहले Login करें।'));return}
  if(tk.id!==id||tk.u!==uid)tk={id,u:uid,step:'intro',i:0,a:'',f:{},inv:false};
  const N=t.q.length,sv=tkSaved()[id];
  if(tk.step==='q'){
    const q=t.q[tk.i],cur=tk.a[tk.i],op=t.k==='c'?order(tk.i).map(o=>['abcd'[o],L(q[1][o])]):SCALE.map((s,o)=>[String(o),L(s)]);
    B.innerHTML=tkLang()+`<div class="stbar"><span>${tk.i+1} / ${N}</span><i style="width:${(tk.i+1)/N*100}%"></i></div>${t.k==='r'?`<p class="m">${T('How often is this true for you?','यह आपके साथ कितनी बार होता है?')}</p>`:''}<h2 class="stq">${esc(L(q[0]))}</h2>
     <div class="stopts">${op.map(([k,x],j)=>`<button type="button" class="stopt${cur===k?' on':''}" data-tt="o|${k}"><b>${LANG==='hi'?KH[j]:'ABCD'[j]}</b><span>${esc(x)}</span></button>`).join('')}</div>
     <div class="acts2" style="margin-top:14px">${tk.i?`<button type="button" class="btn s o" data-tt="back">← ${T('Previous','पिछला')}</button>`:''}<a class="btn s o" href="#${tk.inv?'chat':'tests'}">✕ ${T('Stop','रोकें')}</a></div>`;return}
  if(tk.step==='f'){
    const F=(k,l,ph,m)=>`<div><label class="f" for="tk-${k}">${l}</label><input class="in" id="tk-${k}" maxlength="${m}" placeholder="${ph}" value="${esc(tk.f[k]||'')}"></div>`;
    B.innerHTML=tkLang()+`<h2 class="stq">${T('A little about you','थोड़ा अपने बारे में')}</h2><p class="m">${T('Optional, but your expert can help better.','ज़रूरी नहीं, पर इससे expert बेहतर मदद कर पाएँगे।')}</p><div class="form">${F('c',T('Class or work now','अभी कक्षा या काम'),T('For example: 12th PCM, BA 2nd year, shop job','जैसे: 12वीं PCM, BA 2nd year, दुकान में नौकरी'),60)}${F('m',T('Last marks or result','पिछले अंक या नतीजा'),T('For example: 72%','जैसे: 72%'),40)}${F('p',T('City and state','शहर और राज्य'),'',50)}${F('g',T('Your goal','आपका लक्ष्य'),'',80)}
     <div style="grid-column:1/-1"><label class="f" for="tk-w">${T('Your problem in your own words','अपनी समस्या अपने शब्दों में')}</label><textarea class="in" id="tk-w" maxlength="300">${esc(tk.f.w||'')}</textarea></div></div><button type="button" class="btn y" style="width:100%;margin-top:14px" data-tt="done">✅ ${T('See result','नतीजा देखें')}${tk.inv?' · '+T('send to expert','expert को भेजें'):''}</button>`;return}
  if(tk.step==='res'&&sv&&okAns(t,sv.a)){
    const R=report(t,sv.a,sv.f||{},L),vf=sv.f||{},vb=[[T('Class / work','कक्षा / काम'),vf.c],[T('Marks','अंक'),vf.m],[T('Place','जगह'),vf.p],[T('Goal','लक्ष्य'),vf.g],[T('Date','तारीख़'),fmtD(sv.at)]].filter(x=>x[1]);
    B.innerHTML=`<div class="noprint">${tkLang()}</div>${R.alert.length?`<div class="ral">🤝 <b>${T('You are not alone.','आप अकेले नहीं हैं।')}</b> ${esc(L(HELP))}</div>`:''}<div class="stres" style="--c:${t.k==='c'?'#4338ca':['#15803d','#b45309','#b91c1c'][level(R.all)]}"><small>${esc(L(t.t))}</small><h2>${esc(t.k==='c'?L(t.a[R.rank[0]][0]):L(LV[level(R.all)]))}</h2></div>
     <p class="stread">${esc(R.gist[0])}</p>${ttBars(t,R)}<div class="panel rpt rpfull"><div class="rph"><b>${T('ConsultBaat personal report','ConsultBaat व्यक्तिगत रिपोर्ट')}</b><span>${vb.map(([k,v])=>`${k}: <b>${esc(v)}</b>`).join(' · ')}</span></div>${repFull(t,sv.a,vf,sv.at,sv.old)}<details><summary>${T('All my answers','मेरे सारे जवाब')} (${R.t.q.length})</summary><ol>${R.t.q.map((q,i)=>`<li>${esc(L(q[0]))}<br><b>→ ${esc(L(t.k==='c'?q[1][sv.a.charCodeAt(i)-97]:SCALE[+sv.a[i]]))}</b></li>`).join('')}</ol></details></div>
     <div class="noprint">
     ${sv.sent?`<p class="stok">✅ ${T('Sent to your expert in chat','चैट में आपके expert को भेज दिया')}</p><a class="btn y" style="width:100%" href="#chat">💬 ${T('Back to chat','चैट पर वापस')}</a>`:stCanSend()?`<button type="button" class="btn y" style="width:100%;margin:6px 0" data-tt="sendres">📤 ${T('Send result to my expert','नतीजा मेरे expert को भेजें')}</button>`:`<p class="note">${T('Your result is saved on this phone. Start a chat with an expert and send it from here.','नतीजा इस phone में सेव है। Expert से chat शुरू करें और यहीं से भेजें।')}</p><a class="btn y" style="width:100%" href="#experts">💬 ${T('Talk to an expert','Expert से बात करें')}</a>`}
     <div class="acts2" style="margin-top:10px"><button type="button" class="btn s o" data-tt="start">🔁 ${T('Take again','दोबारा दें')}</button></div>${canPpt()?'':bookBox()}</div>
     <p class="note">${T('This is guidance, not a diagnosis or a final decision.','यह मार्गदर्शन है, बीमारी की जाँच या अंतिम फ़ैसला नहीं।')}</p>`;return}
  B.innerHTML=tkLang()+`<h2>${t.e} ${esc(L(t.t))}</h2><ul class="gul"><li>${N} ${T('questions, result at once','सवाल, तुरंत नतीजा')}</li><li>${T('The full report with a 30-day plan is free.','30 दिन के प्लान वाली पूरी रिपोर्ट मुफ़्त है।')}</li><li>${T('There is no right or wrong answer. Choose what is true for you.','कोई जवाब सही या गलत नहीं। जो आपके लिए सच है, वही चुनें।')}</li><li>${tk.inv?T('Your answers and result go to the ConsultBaat team and your expert by themselves.','आपके जवाब और नतीजा अपने-आप ConsultBaat टीम और आपके expert के पास जाएँगे।'):T('Nobody sees the result until you send it.','जब तक आप न भेजें, नतीजा कोई नहीं देखता।')}</li></ul>
   <button type="button" class="btn y" style="width:100%;font-size:18px" data-tt="start">▶️ ${T('Start the test','टेस्ट शुरू करें')}</button>${sv?`<button type="button" class="btn s o" style="width:100%;margin-top:10px" data-tt="last">📊 ${T('See my last result','मेरा पिछला नतीजा देखें')}</button>`:''}`;
}
const tkForm=()=>{['c','m','p','g','w'].forEach(k=>{const e=$('#tk-'+k);if(e)tk.f[k]=e.value.replace(/\s+/g,' ').trim()})};
async function tkSend(id){
  const t=tById(id),v=tkSaved()[id];if(!t||!v||ttBusy)return;
  if(!stCanSend())return toast(T('Open a chat session to send the result to your expert','नतीजा expert को भेजने के लिए चैट सेशन चालू करें'),3500);
  const R=report(t,v.a,v.f||{},L);ttBusy=true;
  try{await withTimeout(pushMsg(uid,'s',`📊 ${T('Test result','टेस्ट का नतीजा')}: ${L(t.t)}\n${R.gist[0]}\n${packForm(v.f||{})}`.trim().slice(0,950)+`\n[result:${id}:${enc(v.a)}]`));tkSave(id,{...v,sent:1});repTest(t,{a0:v.a});Promise.resolve(afterTest(t,R)).catch(()=>{});toast(T('Result sent to your expert ✓','नतीजा आपके expert को भेज दिया ✓'))}
  catch(e){toast(T('Could not send. Is your session open?','नहीं भेज सके। क्या आपका सेशन चालू है?'),3500)}finally{ttBusy=false;drawTake()}
}
function ttClick(v){
  const [a,x]=v.split('|'),t=tById(tk.id);
  if(a==='open')return ttOpen();if(a==='cat'){ttUi.c=x;return drawTests()}if(a==='send')return ttSend(x);
  if(a==='go'){const e=$('#rp'+x);if(e)e.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(a==='full')return ttFull(x);
  if(a==='inv'||a==='res'){if(x==='stream')return stClick('inv');if(a==='res'&&!tkSaved()[x]){tkFromChat(x);tkOpenFull()}tk={id:x,u:uid,step:a==='res'?'res':'intro',i:0,a:'',f:{},inv:true};location.hash='t/'+x;return}
  if(!t)return;
  if(a==='start')tk={...tk,step:'q',i:0,a:'',f:tkSaved()[tk.id]?.f||tk.f||{}};
  else if(a==='last')tk.step='res';
  else if(a==='back'){if(tk.i)tk.i--}
  else if(a==='o'){if(tk.wait)return;tk.a=tk.a.slice(0,tk.i)+x+tk.a.slice(tk.i+1);tk.wait=1;drawTake();const me=tk;setTimeout(()=>{me.wait=0;if(me!==tk)return;if(tk.i<t.q.length-1)tk.i++;else tk.step='f';drawTake();scrollTo(0,0)},180);return}
  else if(a==='done'){tkForm();if(hasContact(packForm(tk.f)))return toast(noContactMsg());{const p=tkSaved()[tk.id];tkSave(tk.id,{a:tk.a,f:tk.f,at:Date.now(),sent:0,h:1,...(p?.full||p&&!p.h?{full:1}:{}),...(p?.a&&p.a!==tk.a?{old:p.a}:p?.old?{old:p.old}:{})})};tk.step='res';drawTake();scrollTo(0,0);if(tk.inv&&stCanSend())tkSend(tk.id);return}
  else if(a==='sendres')return tkSend(tk.id);
  drawTake();scrollTo(0,0);
}

/* मेरी रिपोर्ट: छात्र के सवाल + टेस्ट + AI से बातचीत के आधार पर अपने-आप */
function vReport(){
  const head=`<div class="pg"><div class="wrap" style="max-width:760px"><a class="back noprint" href="#me">← ${T('Back','वापस')}</a><h2>📋 ${T('My report','मेरी रिपोर्ट')}</h2>`;
  if(!ready)return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!db||!uid)return head+loginBox(T('Login to see your report.','अपनी रिपोर्ट देखने के लिए Login करें।'))+'</div></div>';
  return head+`<div id="myrep"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div><p class="noprint" style="margin-top:16px"><a href="#my">📄 ${T('Reports and requests from the ConsultBaat team →','ConsultBaat टीम की Report और मेरी Requests →')}</a></p></div></div>`;
}
async function drawReport(){
  if(!uid||!db||!$('#myrep'))return;const u=uid;let M=[];
  try{const [m]=await withTimeout(Promise.all([getMsgs(),loadTests(),loadPpt().catch(()=>{})]),15000);M=m.filter(x=>(x.at||0)>chatDelAt())}
  catch(e){const E=$('#myrep');if(E)E.innerHTML=`<div class="panel empty">${T('Could not load. Check the internet and open this again.','नहीं खुली। Internet देखें और दोबारा खोलें।')}</div>`;return}
  const E=$('#myrep');if(!E||uid!==u)return;
  const own=M.filter(isMine).pop()||M.filter(m=>m.by==='ai'&&String(m.t).startsWith('📋')).pop(),hm=M.filter(m=>m.by==='ai'&&parseHelp(m.t)).pop(),h=hm&&parseHelp(hm.t);
  const tr={};for(const m of M){const g=m.by==='s'&&parseTag(m.t);if(g&&g.k==='result'&&tById(g.id)&&okAns(tById(g.id),g.a))tr[g.id]={a:g.a,f:readForm(g.t),at:m.at}}
  const sv=tkSaved();for(const id in sv){const t=tById(id);if(t&&okAns(t,sv[id].a)&&(sv[id].at||0)>=(tr[id]?.at||0))tr[id]={a:sv[id].a,f:sv[id].f||{},at:sv[id].at}}
  const Ts=Object.entries(tr).sort((a,b)=>b[1].at-a[1].at).slice(0,8),Qs=M.filter(m=>m.by==='s'&&!parseTag(m.t)&&!m.file&&!RISK.test(m.t)&&String(m.t).trim().split(/\s+/).length>2).slice(-8);
  if(!own&&!Ts.length&&!Qs.length){E.innerHTML=`<div class="panel empty"><div style="font-size:40px">📋</div><p>${T('Your report is made by itself from your questions and your tests.','आपकी रिपोर्ट आपके सवालों और टेस्ट से अपने-आप बनती है।')}</p><a class="btn y" href="#chat">🤖 ${T('Talk to ConsultBaat AI','ConsultBaat AI से बात करें')}</a> <a class="btn o" href="#tests">🧩 ${T('Take a free test','मुफ़्त टेस्ट दें')}</a></div>`;return}
  const li=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`,ow=own&&String(own.t).replace(MYTAG,'').split('\n').slice(1).join('\n').split('✅')[0].trim();
  E.innerHTML=`<div class="rep"><div class="hd">${MK}<div style="flex:1"><b class="en" style="letter-spacing:.12em">ConsultBaat</b><div style="font-size:14px;opacity:.8">${esc(meName())}</div></div><div style="font-size:14px">${fmtD(Math.max(own?.at||0,Ts[0]?.[1].at||0,Qs.at(-1)?.at||0))}</div></div><div class="bd">
   ${ow?`<h4>${T('About you','आपके बारे में')}</h4>${li(ow.split('\n').map(x=>x.replace(/^•\s*/,'').trim()).filter(Boolean).map(x=>esc(x).replace(/^([^:]{2,40}):/,'<b>$1:</b>')))}`:`<p class="note" style="margin-top:14px">${T('Talk a little more with ConsultBaat AI and your full report will be written here.','ConsultBaat AI से थोड़ी और बात करें, आपकी पूरी रिपोर्ट यहीं लिखी जाएगी।')} <a href="#chat">🤖 Chat</a></p>`}
   ${Ts.length?`<h4>${T('What your tests say','आपके टेस्ट क्या कहते हैं')}</h4>`+Ts.map(([id,v])=>{const t=tById(id),r=report(t,v.a,v.f,L),F=full(t,v.a,v.f,L,TADV),x=F.areas[0];return `<div style="margin:0 0 18px"><b>${t.e} ${esc(L(t.t))}</b> <small class="m">${fmtD(v.at)}</small><p style="margin:4px 0 8px">${esc(r.gist[0])}</p>${ttBars(t,r)}${r.alert.length?`<p>🤝 ${esc(L(HELP))}</p>`:x?`<p>👉 ${esc(x.tip)}</p>`:''}<button type="button" class="btn s o noprint" data-tt="res|${id}">📄 ${T('Full test report and 30-day plan','टेस्ट की पूरी रिपोर्ट और 30 दिन का प्लान')}</button></div>`}).join(''):''}
   ${Qs.length?`<h4>${T('What you asked','आपने जो पूछा')}</h4>${li(Qs.map(m=>esc(String(m.t).slice(0,160))))}`:''}
   <p style="margin-top:18px;font-size:14px;color:var(--mut)">${T('Made automatically from your chat and tests, for guidance only. AI can be wrong: check official dates, fees and rules, and talk to your family and an expert before deciding.','यह आपकी बातचीत और टेस्ट से अपने-आप बनी है, सिर्फ़ मार्गदर्शन के लिए। AI से ग़लती हो सकती है: तारीख़, फीस और नियम आधिकारिक जगह जाँचें, और फ़ैसले से पहले परिवार और expert से बात करें।')}</p></div></div>
   ${h&&(h.p.length||h.x.length||h.b.length)?`<div class="panel noprint" style="margin-top:14px"><b>🎯 ${T('Chosen for you','आपके लिए चुना गया')}</b>${helpBub({...h,t:'',r:false},'s')}</div>`:''}
   <div class="noprint" style="margin-top:14px"><button class="btn d" data-print>${T('Print / save as PDF','प्रिंट / PDF करें')}</button></div>`;
}
/* मुफ़्त चीज़ों का फ़ोल्डर: Enquiry, Guide और टेस्ट एक जगह */
function vFree(){
  const A=[['#enquiry','📝',['Free Enquiry','मुफ़्त Enquiry'],['Write your question, our team will reply','अपना सवाल लिखें, हमारी टीम जवाब देगी']],['#ppt','📊',['Free Guides','मुफ़्त Guide'],['PPT and PDF on exams, courses and jobs','परीक्षा, course और नौकरी की PPT और PDF']],['#tests','🧩',['Free Career and Life Tests','मुफ़्त करियर और लाइफ़ टेस्ट'],['Tests on stream, career, govt jobs, study, stress, family and work','Stream, करियर, सरकारी नौकरी, पढ़ाई, तनाव, परिवार और काम से जुड़े टेस्ट']],['#ca','📰',['Daily Current Affairs','डेली करंट अफेयर्स'],['Daily, weekly and monthly PDF for UPSC, PCS, SSC and more','रोज़, हफ़्ते और महीने की PDF: UPSC, PCS, SSC और बाकी परीक्षाएँ']],['#papers','🗂️',['Previous Year Papers','पुराने साल के पेपर'],['JEE, NEET, UPSC, RAS, RSMSSB, other PCS and more','JEE, NEET, UPSC, RAS, RSMSSB, बाकी PCS और अन्य परीक्षाएँ']],['#freebooks','📚',['Free Books','मुफ़्त किताबें'],[FBOOKS.length+' full books: Gandhi, Ambedkar, Premchand, Tagore and more',FBOOKS.length+' पूरी किताबें: गांधी, अंबेडकर, प्रेमचंद, टैगोर और बाकी']]];
  return `<div class="pg"><div class="wrap"><a class="back" href="#">← ${T('Home','होम')}</a><h2>🎁 ${T('Free Zone','फ्री ज़ोन')}</h2><p class="lead">${T('Everything here is free.','यहाँ सब कुछ मुफ़्त है।')}</p>
  <div class="fzone">${A.map(([h,i,t,d])=>`<a href="${h}"><i>${i}</i><span><b>${L(t)}</b><small>${L(d)}</small></span><em>→</em></a>`).join('')}</div></div></div>`;
}
/* ---------- पुराने पेपर: फ़ोल्डर → Prelims/Mains → साल। PDF आयोग की अपनी site से खुलती है (UPSC की सूची: papers.js) ---------- */
let ppM=null;
const RR='https://rajras.in/wp-content/uploads/',RP='https://rpsc.rajasthan.gov.in/Static/PreviousQuestionPaper/';
const JA='https://jeeadv.ac.in/past_qps/';
const PPF=[['jee','⚙️',['JEE Main and Advanced','JEE Main और Advanced'],['After 12th: engineering. JEE Advanced papers from 2007 to 2026','12वीं के बाद: Engineering। JEE Advanced के 2007 से 2026 के पेपर']],['neet','🩺',['NEET UG','NEET UG'],['After 12th: MBBS, BDS and other medical courses','12वीं के बाद: MBBS, BDS और बाकी medical course']],['upsc','🇮🇳',['UPSC Civil Services','UPSC सिविल सेवा'],['Prelims GS, CSAT and Mains, 2016 to 2026','Prelims GS, CSAT और Mains, 2016 से 2026']],['ras','🏜️',['RAS (Rajasthan)','RAS (राजस्थान)'],['Prelims and Mains','Prelims और Mains']],
 ['rsmssb','📝',['RSMSSB / RSSB (Rajasthan)','RSMSSB / RSSB (राजस्थान)'],['Teacher recruitment, CET, Patwar, VDO, LDC and more','शिक्षक भर्ती, CET, Patwar, VDO, LDC और बाकी']],['uppsc','🏛️',['UPPSC (Uttar Pradesh)','UPPSC (उत्तर प्रदेश)'],['Official website of the commission','आयोग की आधिकारिक website']],['bpsc','🏛️',['BPSC (Bihar)','BPSC (बिहार)'],['Question booklets on the commission’s website','आयोग की website पर Question Booklets']],['mppsc','🏛️',['MPPSC (Madhya Pradesh)','MPPSC (मध्य प्रदेश)'],['Official website of the commission','आयोग की आधिकारिक website']],
 ['hpsc','🌾',['HPSC / HCS (Haryana)','HPSC / HCS (हरियाणा)'],['HCS papers on the commission’s website','आयोग की website पर HCS के पेपर']],['other','📁',['Other exams','अन्य परीक्षाएँ'],['NDA, CDS, CAPF, Engineering, Medical, Forest and SSC','NDA, CDS, CAPF, Engineering, Medical, Forest और SSC']]];
const PPO=[['nda','NDA'],['cds','CDS'],['capf','CAPF'],['ese','Engineering (ESE)'],['cms','Medical (CMS)'],['ifs','Forest (IFoS)'],['ies','IES / ISS'],['geo','Geo-Scientist'],['ssc','SSC']];
function vPapers(){const f=PPF.find(x=>x[0]===location.hash.split('/')[1]);
  return `<div class="wrap pg" style="max-width:760px"><a class="back" href="${f?'#papers':'#free'}">← ${f?T('All exams','सभी परीक्षाएँ'):T('Free Zone','फ्री ज़ोन')}</a><h2>${f?f[1]+' '+L(f[2]):'🗂️ '+T('Previous Year Papers','पुराने साल के पेपर')}</h2><div id="ppbox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`}
function drawPapers(){
  const E=$('#ppbox');if(!E)return;const [,f,s0]=location.hash.split('/');
  if(!PPF.some(x=>x[0]===f)){E.innerHTML=`<p class="lead">${T('Real papers of JEE, NEET, UPSC, PCS and other exams. Free.','JEE, NEET, UPSC, PCS और अन्य परीक्षाओं के असली पेपर। मुफ़्त।')}</p><div class="fzone">${PPF.map(([k,i,t,d])=>`<a href="#papers/${k}"><i>${i}</i><span><b>${L(t)}</b><small>${L(d)}</small></span><em>→</em></a>`).join('')}</div>`;return}
  const A=(u,t,k='')=>`<a class="btn s o ${k}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">📄 ${esc(t)}</a>`,chips=(ls,s)=>`<div class="chips" style="margin-bottom:12px">${ls.map(([k,t])=>`<a class="chip ${k===s?'on':''}" href="#papers/${f}/${k}">${t}</a>`).join('')}</div>`;
  const row=(h,b,m='')=>`<div class="panel" style="padding:13px 16px;margin:0 0 8px"><b style="font-size:17px">${h}</b>${m?`<span class="m" style="display:block">${m}</span>`:''}<span class="cab">${b}</span></div>`,note=t=>`<p class="note" style="margin-top:16px">${t}</p>`;
  const site=(t,u,b)=>row(t[0],A(u,b),t[1]),UN=note(T('Source: Union Public Service Commission (upsc.gov.in). The PDFs open from UPSC’s own website, free. Some are large scans, so they may take a little time.','स्रोत: संघ लोक सेवा आयोग (upsc.gov.in)। PDF UPSC की अपनी website से मुफ़्त खुलती हैं। कुछ बड़ी scan files हैं, खुलने में थोड़ा समय लग सकता है।'));
  const go=T('Open official website','आधिकारिक website खोलें'),old=T('Look for “Question Paper” or “Answer Key” on the website.','Website पर “Question Paper” या “Answer Key” देखें।');
  if(f==='hpsc'){E.innerHTML=site([T('HCS (Ex. Br.) Prelims','HCS (Ex. Br.) Prelims'),T('General Studies and CSAT papers of 2023, 2022, 2021 and older years are in the list on that page.','2023, 2022, 2021 और उससे पुराने साल के General Studies और CSAT के पेपर उस पन्ने की सूची में हैं।')],'https://hpsc.gov.in/en-us/Previous-Question-Papers',T('Open HPSC papers','HPSC के पेपर खोलें'))+note(T('Source: Haryana Public Service Commission (hpsc.gov.in). The papers open from the commission’s own website, free.','स्रोत: हरियाणा लोक सेवा आयोग (hpsc.gov.in)। पेपर आयोग की अपनी website से मुफ़्त खुलते हैं।'));return}
  const way=(h,m,s)=>row(h,`<ol style="margin:4px 0 0;padding-left:22px">${s.map(x=>`<li>${x}</li>`).join('')}</ol>`,m),NT=T('Free from NTA’s own website','NTA की अपनी website पर मुफ़्त');
  if(f==='jee'){const s=s0==='main'?s0:'adv',yr=[];for(let y=2026;y>2006;y--)yr.push(y);
    E.innerHTML=chips([['main','JEE Main'],['adv','JEE Advanced']],s)+(s==='adv'?yr.map(y=>row('JEE Advanced '+y+(y<2013?' (IIT-JEE)':''),y>2018?[['Hindi',T('Hindi','हिंदी')],['English','English']].map(([l,t])=>A(`${JA}${y}_1_${l}.pdf`,'Paper 1 · '+t)+A(`${JA}${y}_2_${l}.pdf`,'Paper 2 · '+t)).join(''):A(`${JA}${y}_1.pdf`,'Paper 1')+A(`${JA}${y}_2.pdf`,'Paper 2'))).join('')+note(T('Source: JEE (Advanced) official website, jeeadv.ac.in. The PDFs open from there, free.','स्रोत: JEE (Advanced) की आधिकारिक website, jeeadv.ac.in। PDF वहीं से मुफ़्त खुलती हैं।'))
      :way('JEE Main 2026',NT,[T('Open <b>jeemain.nta.nic.in</b> in your browser.','Browser में <b>jeemain.nta.nic.in</b> खोलें।'),T('Tap “Question Papers” in the menu.','Menu में “Question Papers” दबाएँ।'),T('Choose the date and shift. Papers of April 2026 are there.','तारीख़ और shift चुनें। अप्रैल 2026 के पेपर वहाँ हैं।')])+way('JEE Main 2025',NT,[T('In the same “Question Papers” menu, tap “See more”.','उसी “Question Papers” menu में “See more” दबाएँ।'),T('Tap “View” next to the paper you want.','अपने पेपर के सामने “View” दबाएँ।')])+note(T('NTA holds JEE Main. ConsultBaat is not connected with NTA.','JEE Main परीक्षा NTA कराता है। ConsultBaat का NTA से कोई संबंध नहीं है।')));return}
  if(f==='neet'){E.innerHTML=way(T('Answer keys and notices','उत्तर कुंजी और सूचनाएँ'),NT,[T('Open <b>neet.nta.nic.in</b> in your browser.','Browser में <b>neet.nta.nic.in</b> खोलें।'),T('The final answer key of NEET UG 2026 is on the first page. Older ones are under “Archive”.','NEET UG 2026 की final उत्तर कुंजी पहले पन्ने पर है। पुरानी “Archive” में हैं।')])+row(T('Question papers, 2016 to 2026','प्रश्न पत्र, 2016 से 2026'),A('https://admission.aglasem.com/neet-question-papers/',T('Open the papers','पेपर खोलें')),T('On aglasem.com, a private website','aglasem.com पर, यह एक निजी website है'))
    +note(T('NTA holds NEET UG. We did not find a list of old question papers on its website. ConsultBaat is not connected with NTA or aglasem.com.','NEET UG परीक्षा NTA कराता है। उसकी website पर पुराने प्रश्न पत्रों की सूची हमें नहीं मिली। ConsultBaat का NTA या aglasem.com से कोई संबंध नहीं है।'));return}
  if(f==='uppsc'){E.innerHTML=site(['UPPSC',old],'https://uppsc.up.nic.in/',go);return}
  if(f==='mppsc'){E.innerHTML=site(['MPPSC',old],'https://mppsc.mp.gov.in/',go);return}
  if(f==='bpsc'){E.innerHTML=site([T('BPSC Question Booklets','BPSC Question Booklets'),T('Choose your exam from the list on that page.','उस पन्ने की सूची में अपनी परीक्षा चुनें।')],'https://bpsc.bihar.gov.in/question-booklets/',T('Open the papers','पेपर खोलें'));return}
  if(f==='rsmssb'){const s=s0==='more'?s0:'teacher',F='https://rsmssb.rajasthan.gov.in/Static/files/',U='https://rsmssb.rajasthan.gov.in/show_archived?menuName=Xj4lCb9vGxpQnfLs%2FxlZ2g%3D%3D',l=T('Open the board’s list','बोर्ड की सूची खोलें'),q=T('Question paper','प्रश्न पत्र'),ls=(h,m)=>row(h,A(U+(LANG==='hi'?'&lang=Hindi':''),l),m);
    E.innerHTML=chips([['teacher',T('Teacher recruitment','शिक्षक भर्ती')],['more',T('Other posts','बाकी भर्तियाँ')]],s)+(s==='teacher'?ls(T('Primary Teacher, Level 1 (2022)','प्राथमिक शिक्षक, लेवल 1 (2022)'),T('Look for Master Question Paper 136 in the list.','सूची में मास्टर प्रश्न पत्र 136 देखें।'))+ls(T('Upper Primary Teacher, Level 2 (2022)','उच्च प्राथमिक शिक्षक, लेवल 2 (2022)'),T('Science and Maths: 137 · Social Studies: 138 · Hindi: 139','विज्ञान और गणित: 137 · सामाजिक अध्ययन: 138 · हिंदी: 139'))
      :row(T('CET Graduation Level 2022','CET स्नातक स्तर 2022'),['131A_CETGraduation2022_1stPhase_MCQ_07012023_Morning','131B_CETGraduation2022_2ndPhase_MCQ_07012023_Evening','131C_CETGraduation2022_3rdPhase_MCQ_08012023_Morning','131D_CETGraduation2022_4thPhase_MCQ_08012023_Evening'].map((x,i)=>A(F+x+'.pdf',T('Phase ','चरण ')+(i+1))).join(''))+row('LDC 2024',A(F+'K12_LDC2024_Paper_MQP_2nd.pdf','Paper II'))+row(T('Supervisor (Women), Anganwadi 2024','महिला पर्यवेक्षक, आंगनबाड़ी 2024'),A(F+'MQP_B62_Supv_Wmn_Angnbri2024_05072024.pdf',q))+ls('Patwar 2021',T('Codes 104 A, B, C and D in the list','सूची में code 104 A, B, C और D'))+ls('VDO 2021',T('Papers of 27 and 28 December 2021','27 और 28 दिसंबर 2021 के पेपर'))+ls(T('CET Senior Secondary 2024','CET सीनियर सेकेंडरी 2024'),T('Papers of all shifts in the list','सूची में अलग-अलग पारी के पेपर'))+ls(T('Agriculture Supervisor 2021','कृषि पर्यवेक्षक 2021'),T('Code 103 in the list','सूची में code 103')))
      +note(T('Source: Rajasthan Staff Selection Board (RSMSSB, now RSSB). The papers open from the board’s own website, free.','स्रोत: राजस्थान कर्मचारी चयन बोर्ड (RSMSSB, नया नाम RSSB)। पेपर बोर्ड की अपनी website से मुफ़्त खुलते हैं।'));return}
  if(f==='ras'){const s=s0==='mains'?s0:'pre',q=T('Question paper','प्रश्न पत्र'),k=T('Answer key','उत्तर कुंजी');
    E.innerHTML=chips([['pre','Prelims'],['mains','Mains']],s)+(s==='pre'?[['2024',A(RR+'2025/10/RAS-Pre-Paper-2024.pdf',q)+A(RR+'2025/10/Answer-key-2024.pdf',k)],['2023',A(RR+'2025/10/RAS-Pre-paper-2023.pdf',q)+A(RR+'2025/10/Answer-key-2023.pdf',k)],['2021',A(RR+'2025/10/RAS-Pre-paper-2021.pdf',q)+A(RR+'2025/10/Answer-key-2021.pdf',k)],['2018',A(RR+'2021/07/B81186DB-3B11-4395-8030-0C62471E536C.pdf',q)+A(RP+'07D74FF6-9031-43AE-B6E4-0E7331CB68EC.pdf',q+' (TSP)')],['2016',A(RP+'A16BABD8-A7E5-485C-A43B-002792C42EFA.pdf',q)],['2015',A(RR+'2025/10/RAS-Pre-Paper-2015.pdf',q)],['2013',A(RR+'2025/10/pre-2013-Re-examination-on-some-centers.pdf',q+T(' (re-exam)',' (दोबारा परीक्षा)'))]].map(([y,b])=>row('RAS Prelims '+y,b)).join('')
      :row(T('Mains papers, on the RPSC website','Mains के पेपर, RPSC की website पर'),A('https://rpsc.rajasthan.gov.in/previousquestionpapers.aspx',T('Open RPSC papers','RPSC के पेपर खोलें')),T('Look for “Raj. State and Sub. Services Comb. Comp. (Mains) Exam”, Paper I to IV.','वहाँ “Raj. State and Sub. Services Comb. Comp. (Mains) Exam” में Paper I से IV देखें।'))+row(T('Mains questions, topic by topic','Mains के सवाल, विषय के हिसाब से'),A('https://rajras.in/ras-mains-pyqs/',T('Open','खोलें')),T('On rajras.in, a private website','rajras.in पर, यह एक निजी website है')))
      +note(T('RAS papers are set by RPSC. Some PDFs open from RPSC’s website and some from rajras.in, a private website. We are not connected with it.','RAS के पेपर RPSC के हैं। कुछ PDF RPSC की website से और कुछ rajras.in नाम की निजी website से खुलती हैं। उससे हमारा कोई संबंध नहीं है।'));return}
  if(f==='other'&&s0==='ssc'){E.innerHTML=chips(PPO,'ssc')+site(['SSC (CGL, CHSL, MTS, GD)',T('SSC shows the question paper and answer key to its own candidates after login, for a limited time.','SSC प्रश्न पत्र और उत्तर कुंजी अपने उम्मीदवारों को login के बाद, सीमित समय के लिए दिखाता है।')],'https://ssc.gov.in/',go);return}
  if(!ppM){import('./papers.js').then(m=>{ppM=m;if(route()==='papers')drawPapers()}).catch(()=>{const E=$('#ppbox');if(E)E.innerHTML=`<p class="m">${T('Could not load. Check your internet.','लोड नहीं हुआ। Internet देखें।')}</p>`});return}
  const B=x=>A(ppM.UPB+x[2],`${x[0]} · ${x[1]} MB`),D=(t,xs)=>xs.length?`<details class="panel ncb"><summary><span class="bk">📁</span><span><b>${t}</b><span class="m">${xs.length} PDF</span></span></summary><div class="cab" style="padding:0 12px 14px">${xs.map(B).join('')}</div></details>`:'';
  if(f==='upsc'){const s=['csat','mains'].includes(s0)?s0:'gs',M=ppM.UP.main,yr=M.find(x=>x[0]===location.hash.split('/')[3])||M[0];
    E.innerHTML=chips([['gs','Prelims: GS'],['csat','Prelims: CSAT'],['mains','Mains']],s)+(s==='mains'?`<div class="chips" style="margin-bottom:12px">${M.map(([y])=>`<a class="chip ${y===yr[0]?'on':''}" href="#papers/upsc/mains/${y}">${y}</a>`).join('')}</div>`+row('Mains '+yr[0],yr[2].filter(x=>x[3]==='g').map(B).join(''))+D(T('Optional subjects','Optional विषय'),yr[2].filter(x=>x[3]==='o'))+D(T('Other Indian languages (compulsory paper)','बाकी भारतीय भाषाएँ (अनिवार्य पेपर)'),yr[2].filter(x=>x[3]==='l'))
      :ppM.UP.pre.map(([y,,r])=>row(`Prelims ${y}`,r.filter(x=>x[0].startsWith('CSAT')===(s==='csat')).map(B).join(''))).join(''))+UN;return}
  const s=PPO.some(x=>x[0]===s0)?s0:'nda',big=['ifs','ese','ies','geo'].includes(s);
  E.innerHTML=chips(PPO,s)+ppM.UP[s].map(([y,p,r])=>big?D(`${y}${p?' · '+p:''}`,r):row(`${y}${p?' ('+p+')':''}`,r.map(B).join(''))).join('')+UN;
}
/* ---------- Current Affairs: महीना → रविवार का संकलन और रोज़ की PDF (सूची: affairs/index.json, बनाता है affairs/build.mjs) ---------- */
let caI=null;
const caDay=(d,o)=>new Date(d+'T00:00:00Z').toLocaleDateString(LANG+'-IN',{timeZone:'UTC',...o});
function vCa(){return `<div class="wrap pg" style="max-width:760px"><a class="back" href="#free">← ${T('Free Zone','फ्री ज़ोन')}</a><h2>📰 ${T('Daily Current Affairs','डेली करंट अफेयर्स')}</h2><p class="lead">${T('For UPSC, PCS, SSC, banking and railway exams. A new PDF from Monday to Saturday, the whole week on Sunday, and the whole month when it ends. A separate Rajasthan PDF for RAS.','UPSC, PCS, SSC, Banking और Railway के लिए। सोमवार से शनिवार रोज़ नई PDF, रविवार को पूरे हफ़्ते की, और महीना पूरा होने पर पूरे महीने की। RAS के लिए राजस्थान की अलग PDF।')}</p><div id="cabox"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div></div>`}
function drawCa(){
  const E=$('#cabox');if(!E)return;
  if(!caI)return;
  const btn=(f,n)=>`<span class="cab">${[['hi','हिंदी'],['en','English']].map(([l,t])=>`<a class="btn s ${l===LANG?'y':'o'}" href="affairs/pdf/${f}-${l}.pdf" target="_blank" rel="noopener noreferrer" aria-label="${esc(n)}, ${t} PDF">📄 ${t}</a>`).join('')}<button type="button" class="btn s o" data-cashare="${f}" aria-label="${T('Share','भेजें')}: ${esc(n)}">📤 ${T('Share','भेजें')}</button></span>`;
  const row=(c,h,s,f)=>`<div class="car ${c}"><b>${h}</b><small>${s}</small>${f?btn(f,h):''}</div>`;
  // राजस्थान (RAS) की अलग PDF, उसी दिन या महीने के नीचे; PIB PRiSM वाली महीने की PDF के पास
  const raj=(k,x)=>x?row('rj',`🏜️ ${T('Rajasthan Specific (RAS)','राजस्थान स्पेसिफिक (RAS)')}`,Array.isArray(x)?esc((x[LANG==='hi'?0:1]||[]).join(' · ')):T('The whole month in one PDF','पूरा महीना, एक ही PDF में'),'raj-'+k):'';
  const ds=Object.keys(caI.d||{}).sort().reverse(),ws=[...(caI.w||[])].sort().reverse(),ms=[...new Set([...ds,...ws,...(caI.m||[]),...(caI.pm||[])].map(x=>x.slice(0,7)))].sort().reverse();
  const add=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
  // पूरे साल का PIB संकलन, सबसे ऊपर
  const yr=[...(caI.y||[])].sort().reverse().map(y=>`<div class="panel">${row('mo',`📘 ${y} ${T('Yearly PIB Current Affairs','ईयरली PIB करंट अफेयर्स')}`,T('Yearly PIB compilation for UPSC, RAS and PCS, 1 January to 31 December: main topics by subject, static portion, Prelims and Mains questions','UPSC, RAS और PCS के लिए ईयरली PIB कंपाइलेशन, 1 जनवरी से 31 दिसंबर तक: विषयवार मुख्य टॉपिक, Static भाग, Prelims और Mains के सवाल'),'y-'+y)}<div class="car mo"><small>${T('The same in PPT, to study or teach','यही PPT में, पढ़ने या पढ़ाने के लिए')}</small><span class="cab">${[['hi','हिंदी'],['en','English']].map(([l,t])=>`<a class="btn s ${l===LANG?'y':'o'}" href="affairs/pdf/y-${y}-${l}.pptx" download="ConsultBaat-PIB-${y}-${l}.pptx" aria-label="${y} PIB, ${t} PPT">📊 ${t} PPT</a>`).join('')}</span></div></div>`).join('');
  E.innerHTML=yr+ms.map((m,i)=>{
    const M=caDay(m+'-01',{month:'long',year:'numeric'});
    const li=[...ds.filter(d=>d.startsWith(m)).map(d=>[d,row('',caDay(d,{weekday:'long',day:'numeric',month:'long'}),esc((caI.d[d][LANG==='hi'?0:1]||[]).join(' · ')),d)+raj(d,(caI.r||{})[d])]),
      ...ws.filter(w=>w.startsWith(m)).map(w=>[w,row('wk',`📚 ${T('Weekly','साप्ताहिक')}: ${caDay(add(w,-6)<'2026-12-30'?'2026-12-30':add(w,-6),{day:'numeric',month:'short'})} – ${caDay(add(w,-1),{day:'numeric',month:'short'})}`,T('The whole week in one PDF','पूरा हफ़्ता, एक ही PDF में'),'w-'+w)])].sort((a,b)=>a[0]<b[0]?1:-1).map(x=>x[1]).join('');
    return `<details class="panel cam"${i?'':' open'}><summary><b>🗓️ ${M}</b></summary>${(caI.m||[]).includes(m)?row('mo',`📕 ${T('Full month','पूरा महीना')}: ${M}`,T('The whole month in one PDF','पूरे महीने का संकलन, एक ही PDF में'),'m-'+m):row('mo',`📕 ${T('Full month','पूरा महीना')}: ${M}`,T('This PDF will come on ','यह PDF इस दिन आएगी: ')+caDay(add(m+'-28',4).slice(0,8)+'01',{day:'numeric',month:'long'}))}${row('mo',`🔬 ${T('PRiSM facts','PRiSM फ़ैक्ट्स')}: ${M}`,(caI.pm||[]).includes(m)?T('Monthly current affairs based on the government’s PIB PRiSM magazine: environment, science and tech, IR','सरकार की PIB PRiSM पत्रिका पर आधारित महीने का करंट अफेयर्स: पर्यावरण, विज्ञान और तकनीक, IR'):T('A separate PDF based on the government’s PIB PRiSM magazine. It will come once this month’s issue is out.','सरकार की PIB PRiSM पत्रिका पर आधारित अलग PDF। इस महीने का अंक आते ही आएगी।'),(caI.pm||[]).includes(m)?'prism-'+m:'')}${raj(m,(caI.rm||[]).includes(m))}${li}</details>`}).join('')||`<p class="m">${T('The first PDF is coming soon.','पहली PDF जल्द आएगी।')}</p>`;
}
const loadCa=()=>fetch('affairs/index.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>{caI=j;drawCa()}).catch(()=>{const E=$('#cabox');if(E&&!caI)E.innerHTML=`<p class="m">${T('Could not load. Check your internet.','लोड नहीं हुआ। Internet देखें।')}</p>`});
async function caShare(f){
  const u=`affairs/pdf/${f}-${LANG}.pdf`,t='ConsultBaat '+T('Daily Current Affairs','डेली करंट अफेयर्स');
  try{toast(T('Getting the PDF…','PDF ला रहे हैं…'));const r=await fetch(u);if(!r.ok)throw Error(r.status);const x=new File([await r.blob()],`ConsultBaat-current-affairs-${f}-${LANG}.pdf`,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[x]})){await navigator.share({files:[x],title:t});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(x);a.download=x.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast(T('PDF saved ✓','PDF save हो गई ✓'))}
  catch(e){if(e.name==='AbortError')return;window.open(u,'_blank','noopener')}
}
function vHome(){
  const circ=[['#free','📝📊🧩',['Free Zone','फ्री ज़ोन']],['#book','📅',['Book Session','Session Booking']],['#services','🧭',['Career Guidance','करियर मार्गदर्शन']],['#experts','🎯',['Personal Development & Life Growth','व्यक्तित्व विकास और जीवन'],'life'],['#experts','👩‍🏫',['Our Experts','हमारे Experts']],['#report','📄',['My Report','मेरी रिपोर्ट']]];
  return `<div class="wrap home">
  <form class="hsearch" id="hsf" role="search"><input class="in" id="hq" type="search" placeholder="${T('Search experts, fields, exams…','Experts, field या exam खोजें…')}"><button type="submit" aria-label="${T('Search','खोजें')}">🔍</button></form>
  <div class="circles">${circ.map(([h,i,t,dp])=>`<a href="${h}" class="circ"${dp?` data-dept="${dp}"`:''}><i${h==='#free'?` class="fold"><u>${[...i].join('</u><u>')}</u>`:`>${i}`}</i><span>${L(t)}</span></a>`).join('')}</div>
  <button class="hero" data-tellus><span><small>${FREE()||!mine.chat?.freeUsed?T('FREE','मुफ़्त'):''}</small><b>${T('Tell us your problem','अपनी समस्या बताएँ')}</b><em>${T('We will find the right expert for you','हम आपके लिए सही expert ढूँढेंगे')} →</em></span><img src="${UI('questions')}" alt=""></button>
  <div id="hsess"></div>
  <a class="stban" href="#test"><img src="${UI('right-direction')}" alt=""><span><small>${T('FREE TEST','मुफ़्त TEST')}</small><b>${T('Which stream after Class 10?','10वीं के बाद कौन-सी स्ट्रीम?')}</b><em>${T('10 questions · result at once','10 सवाल · तुरंत नतीजा')} →</em></span></a>
  <div class="shead"><h2>${T('Our experts','हमारे Experts')} ${soonTag()}</h2><a href="#experts">${T('View all','सभी देखें')}</a></div>
  <div class="hscroll" id="hcons"></div>
  <div class="shead"><h2>${T('Categories','Categories')}</h2><a href="#experts">${T('All experts','सभी Experts')}</a></div>
  <div class="hcats">${DEPTS.filter(d=>d[4]).slice(0,4).map(d=>`<button class="hcat" data-dept="${d[0]}"><img src="${UI(DIMG[d[0]])}" alt="" loading="lazy"><b>${esc(L(d[2]))}</b>${d[0]==='life'?`<small>💞 ${T('Love & relationship','प्रेम और रिश्ते')} · 🧘 ${T('Wellness','सेहत')}</small>`:''}</button>`).join('')}</div>
  <div id="hnews"></div>
  <div id="hrev"></div>
  <div class="shead"><h2>📚 ${T('Career & life guide','करियर और जीवन गाइड')}</h2><a href="#guides">${T('View all','सभी देखें')} (${GUIDES.length})</a></div>
  <div class="hscroll"><span id="hlive" class="hsub"></span>${GUIDES.slice(0,12).map(g=>gCard(g)).join('')}</div>
  <div class="shead"><h2>✨ ${T('Inspiring stories','प्रेरक कहानियाँ')}</h2><a href="#stories">${T('View all','सभी देखें')}</a></div>
  <div class="hscroll" id="hstories">${STORIES.slice(0,12).map(pCard).join('')}</div>
  <div class="shead"><h2>📖 ${T('Books to read','पढ़ने लायक किताबें')}</h2><a href="#books">${T('View all','सभी देखें')} (${BOOKS.length})</a></div>
  <div class="hscroll">${Object.entries(BOOKCAT).map(([k,[ic,t]])=>`<button class="panel bccard" data-bopen="${k}"><i>${ic}</i><b>${esc(L(t))}</b><span class="m">${BOOKS.filter(b=>b.c===k).length} ${T('books','किताबें')}</span></button>`).join('')}</div>
  <a class="jban" href="#join"><img src="${UI('teacher')}" alt=""><span><b>${T('Are you an expert?','क्या आप expert हैं?')}</b><small>${T('Teachers, counsellors, mentors: join ConsultBaat','शिक्षक, counsellor, mentor: ConsultBaat से जुड़ें')}</small></span><em>${T('Join','जुड़ें')} →</em></a>
  <div class="trust"><div><i>🔒</i>${T('Private & safe','निजी और सुरक्षित')}</div><div><i>✅</i>${T('Verified experts','Verified experts')}</div><div><i>🛡️</i>${PLAY?T('Trusted guidance','भरोसेमंद सलाह'):T('Safe payments','सुरक्षित payment')}</div></div>
  </div>
  <div class="hcta">${LVE()?`<a class="btn y" href="#experts">💬 ${T('Chat with expert','Expert से Chat')}</a><a class="btn y" href="#call">📞 ${T('Call with expert','Expert से Call')}</a>`:`<a class="btn y" href="#experts">👩‍🏫 ${T('Our experts','हमारे Experts')}</a><a class="btn y" href="#book">📅 ${T('Request a session','सेशन माँगें')}</a>`}</div>`;
}
function drawSessions(){
  const H=$('#hsess');if(!H)return;
  if(!uid){H.innerHTML='';return}
  const c=mine.chat,e=mine.enq,r=mine.rep||{},cards=[];
  if(c)cards.push(`<div class="sess"><span class="av">${c.cons?esc(c.cons.split(/\s+/).filter(w=>!/^(dr|mr|ms|mrs)\.?$/i.test(w)).map(w=>w[0]).join('').slice(0,2).toUpperCase()):'P'}</span><div style="flex:1;min-width:0"><b>${c.cons?esc(c.cons):T('ConsultBaat team','ConsultBaat टीम')}</b><div class="m">${fmtD(c.lastAt)}${c.live?' · 🔴 Live':isOpen(c)?' · 🟢 '+T('Open','चालू'):''}</div><div class="m ell">${esc(nb(c.last))}</div>
    <div class="acts2" style="margin-top:8px"><a class="btn s y" href="#chat">💬 ${T('Chat','Chat')}</a><button class="btn s o" data-callgo>📞 ${T('Call','Call')}</button></div></div></div>`);
  if(e)cards.push(`<a class="sess" href="#my" style="text-decoration:none"><span class="av">📄</span><div style="flex:1;min-width:0"><b>${T('My request','मेरी Request')} · ${esc(e.rid)}</b><div class="m">${fmtD(e.created)}</div><span class="badge b-${esc(r.status||'new')}">${esc(STN(r.status||'new'))}</span></div></a>`);
  H.innerHTML=cards.length?`<div class="shead"><h2>${T('My sessions','मेरे सेशन')}</h2><a href="#chat">${T('View all','सभी देखें')}</a></div><div class="hscroll">${cards.join('')}</div>`:'';
}
function drawHomeCons(){
  drawSessions();drawAr();
  const H=$('#hcons');if(!H)return;
  if(!cons){H.innerHTML=`<p class="m">${T('Loading…','लोड हो रहा है…')}</p>`;return}
  const L2=consActive().slice(0,10);
  H.innerHTML=L2.length?L2.map(c=>`<div class="mini">${avatar(c)}<b>${esc(c.name)}</b><span class="m ell">${esc((c.fields||[]).map(FLN).join(', '))}</span><span class="rate">${rupee(consRate(c,'chat'))}${T('/min','/मिनट')} ${per5(consRate(c,'chat'))}</span>${LVE()?`<button class="btn s ok" data-cchat="${esc(c.id)}">${T('Chat','Chat')}</button>`:actBtns(c,'s')}</div>`).join('')
   :`<div class="panel empty" style="flex:1">${T('Our expert list is coming soon.','Experts की सूची जल्द आ रही है।')} <a href="#chat">${T('Chat with the ConsultBaat team →','ConsultBaat टीम से Chat करें →')}</a></div>`;
}

/* ---------- सेवाएँ ---------- */
function vServices(){
  return `<div class="wrap pg">
 <h2>${T('Our services','हमारी सेवाएँ')}</h2>
 <p class="lead">${T('Choose the service you need and send an enquiry. Our team will contact you.','अपनी ज़रूरत की सेवा चुनें और Enquiry भेजें। हमारी टीम आपसे संपर्क करेगी।')}</p>
 <div class="svcs">
  ${SVC.map(s=>`<div class="svc"><div class="n">${s.n} · ${L(s.h)}</div><h3>${s.t}</h3><ul>${s.pts.map(p=>`<li>${L(p)}</li>`).join('')}</ul><button class="btn d" data-svc="${s.id}">${T('Enquire for this service →','इस सेवा के लिए Enquiry →')}</button></div>`).join('')}
 </div>
 <h3 style="margin-top:26px">${T('Coming soon','जल्द आ रही सेवाएँ')}</h3>
 <div class="soon">
  <div class="svc"><span class="tag">${T('Coming soon','जल्द आ रहा है')}</span><div><h3 style="margin:0">💼 Professional Consulting</h3><span style="color:var(--mut)">${T('Jobs, career change and professional growth','नौकरी, करियर बदलाव और प्रोफ़ेशनल विकास')}</span></div></div>
  <div class="svc"><span class="tag">${T('Coming soon','जल्द आ रहा है')}</span><div><h3 style="margin:0">🌾 Agriculture Consulting</h3><span style="color:var(--mut)">${T('Modern farming, agri careers and government schemes','आधुनिक खेती, कृषि में करियर और सरकारी योजनाएँ')}</span></div></div>
  <div class="svc"><span class="tag">${T('Coming soon','जल्द आ रहा है')}</span><div><h3 style="margin:0">🗳️ Political Consulting</h3><span style="color:var(--mut)">${T('Public life, campaigns and political careers','सार्वजनिक जीवन, चुनाव अभियान और राजनीति में करियर')}</span></div></div>
  <div class="svc"><span class="tag">${T('Coming soon','जल्द आ रहा है')}</span><div><h3 style="margin:0">📈 Business Consulting</h3><span style="color:var(--mut)">${T('Startup awareness and starting a business','Startup awareness और व्यवसाय की शुरुआत')}</span></div></div>
 </div>
 <div class="band" style="margin-top:26px"><div><h2>${T('Can\'t see the way forward?','रास्ता नहीं सूझ रहा?')}</h2><div>${T('Just send an enquiry, and we will find the way together.','बस एक Enquiry भेजिए, आगे का रास्ता हम साथ ढूँढेंगे।')}</div></div><a class="btn d" href="#enquiry">${T('Enquire →','Enquiry करें →')}</a></div>
</div>`;
}

/* ---------- Profile & Settings ---------- */
function vMe(){
  const row=(h,i,t,x='')=>`<a class="li" href="${h}"><i>${i}</i><span>${t}</span>${x}<b>›</b></a>`;
  const btn=(d,i,t,x='')=>`<button class="li" ${d}><i>${i}</i><span>${t}</span>${x}<b>›</b></button>`;
  return `<div class="sbar"><a class="sback" href="#" data-sback aria-label="${T('Back','वापस')}">‹</a><h1>${T('Profile & Settings','Profile और Settings')}</h1></div><div class="wrap pg sheetpg" style="max-width:720px">
  ${meCard(false)}
  <div class="tiles"><a href="#report"><i>📋</i>${T('My report','मेरी रिपोर्ट')}</a><a href="#my"><i>📄</i>${T('My requests','मेरी Requests')}</a><a href="#plans"><i>👛</i>${T('Wallet','Wallet')}${uid?`<em>${rupee(mine.wallet?.bal||0)}</em>`:''}</a><a href="#chat"><i>🎧</i>${T('Support chat','Support Chat')}</a></div>
  <div class="sec">${T('EXPLORE','EXPLORE')}</div><div class="list2">
   ${LVE()?row('#experts','💬',T('Chat with experts','Experts से Chat'))+row('#call','📞',T('Call with experts','Experts से Call')):row('#experts','👩‍🏫',T('Our experts','हमारे Experts'))}${row('#','🏠',T('Home','होम'))}
   ${row('#services','🧭',T('Free services','मुफ़्त सेवाएँ'))}${row('#book','📅',T('Book a session','Session Booking'))}${row('#enquiry','📝',T('Free enquiry','मुफ़्त Enquiry'))}
   ${row('#test','📝',T('Stream test (after 10th)','Stream Test (10वीं के बाद)'))}${row('#tests','🧩',T('Free Career and Life Tests','मुफ़्त करियर और लाइफ़ टेस्ट'))}${row('#ppt','📊',T('Free guides (PPT / PDF)','मुफ़्त Guide (PPT / PDF)'))}${row('#guides','📚',T('Career guides','Career Guides'))}${row('#news','📰',T('Latest news','ताज़ा खबरें'))}${row('#stories','✨',T('Inspiring stories','प्रेरक कहानियाँ'))}${row('#books','📖',T('Books to read','पढ़ने लायक किताबें'))}
   ${row('#plans','💳',T('Prices & wallet','दाम और Wallet'))}</div>
  <div class="sec">${T('ACCOUNT','ACCOUNT')}</div><div class="list2">
   ${row('#help','🎧',T('Help & support','मदद और Support'))}
   ${isApp()?'':btn('data-install','📲',T('Install the app','App इंस्टॉल करें'))}
   <div class="li"><i>🌐</i><span>${T('Language','भाषा')}</span><span class="lang inl"><button data-lang="en" class="${LANG==='en'?'on':''}">English</button><button data-lang="hi" class="${LANG==='hi'?'on':''}">हिंदी</button></span></div>
   ${'Notification' in window&&Notification.permission!=='granted'?btn('data-notify','🔔',T('Turn on notifications','Notification चालू करें')):''}
   ${myX?row('#xp','🧑‍🏫',T('Expert dashboard','Expert डैशबोर्ड')):''}
   ${isTeam?row('#team','🛠️',T('Team dashboard','टीम डैशबोर्ड')):''}
   ${myX?'':row('#join','🧑‍🏫',T('Join ConsultBaat as an expert','ConsultBaat से Expert के रूप में जुड़ें'))}
   ${row('privacy.html','🔒','Privacy Policy')}
   ${me?btn('data-logout','🚪',T('Logout','Logout')):''}
   ${row('#delete','🗑️',T('Delete my account','मेरा Account Delete करें'))}</div>
  <p class="m" style="text-align:center;margin-top:24px"><b class="en">ConsultBaat</b> · CAREER • CLARITY • DIRECTION</p></div>`;
}
/* Profile card: नाम, फ़ोटो; wallet=true हो तो Wallet & Recharge भी (Help पेज) */
function meCard(wallet){
  const ini=esc(String(me?.displayName||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase());
  if(!me)return `<div class="panel pcard"><span class="av">🙂</span><div style="flex:1"><h3 style="margin:0">${T('Welcome to ConsultBaat','ConsultBaat में स्वागत है')}</h3><div class="m">${T('Login to chat, recharge and see your report.','Chat, Recharge और रिपोर्ट के लिए Login करें।')}</div></div>${configured?`<button class="btn s y" data-login>Login</button>`:''}</div>`;
  return `<div class="panel pcard pcard2"><div class="top"><span class="av">${ini}${me.photoURL?`<img src="${esc(me.photoURL)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span><div style="min-width:0;flex:1"><h3 style="margin:0">${esc(me.displayName||T('Student','छात्र'))}</h3><div class="m ell">${esc(me.email||'')}</div>${myX?`<span class="badge" style="margin-top:4px;display:inline-block">🧑‍🏫 ${T('ConsultBaat expert','ConsultBaat Expert')}</span>`:''}</div>${wallet?`<a class="pedit" href="#me" aria-label="${T('Settings','Settings')}">⚙️</a>`:''}</div>${wallet&&!FREE()?`<div class="wcard"><div><div class="m">${T('Wallet & recharge','Wallet और Recharge')}</div><b>${rupee(mine.wallet?.bal||0)}</b></div><a class="btn s y" href="#plans">${T('Recharge','Recharge')}</a></div>`:''}</div>`;
}

/* ---------- enquiry ---------- */
function vEnquiry(){
  const has=mine.enq,head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← ${T('Home','होम')}</a><h2>${T('Enquiry for guidance','मार्गदर्शन के लिए Enquiry')}</h2>`;
  if(configured&&ready&&!uid)return head+loginBox(T('Please login to send an enquiry. You can then see your request and report later.','Enquiry भेजने के लिए पहले Login करें। इससे आप बाद में अपनी Request और रिपोर्ट देख सकेंगे।'))+`</div></div>`;
  return head+`
 <p class="lead">${T('Fill in the form. You will get a Request ID to check your status and report.','फ़ॉर्म भरिए। आपको एक Request ID मिलेगी, जिससे आप अपना स्टेटस और रिपोर्ट देख सकेंगे।')}</p>
 ${has?`<div class="note" style="margin-bottom:16px">${T('You already have a request','आपकी एक Request')} (<b>${esc(has.rid)}</b>)${T('. Sending a new form will replace it.',' पहले से है। नया फ़ॉर्म भेजने पर वह बदल जाएगी।')} <a href="#my">${T('See old request →','पुरानी Request देखें →')}</a></div>`:''}
 ${form.pref?`<div class="note" style="margin-bottom:16px">👩‍🏫 ${T('Chosen expert','आपने Consultant चुना है')}: <b>${esc(form.pref.name)}</b> <button type="button" class="lg" style="color:var(--tx);border-color:var(--ln);margin-left:6px" data-unpref>${T('Remove','हटाएँ')}</button></div>`:''}
 <form class="panel form" id="fm" novalidate>
  <div class="full"><label class="f">${T('Choose a service','सेवा चुनें')} *</label>
   <div class="opts">${SVC.map(s=>`<button type="button" class="opt ${form.svc===s.id?'on':''}" data-pick="${s.id}">${s.ic} ${s.t}<small>${L(s.h)}</small></button>`).join('')}</div></div>
  <div><label class="f" for="f-name">${T('Full name','पूरा नाम')} *</label><input class="in" id="f-name" maxlength="80" autocomplete="name"></div>
  <div><label class="f" for="f-cls">${T('Class / current status','कक्षा / अभी की स्थिति')} *</label><select class="in" id="f-cls"><option value="">${T('Choose','चुनें')}</option>${CLS.map(c=>`<option value="${esc(c[0])}">${esc(L(c))}</option>`).join('')}</select></div>
  <div class="full"><label class="f">${T('Interests','रुचि')} <small>(${T('choose one or more','एक से ज़्यादा चुन सकते हैं')})</small></label>
   <div class="chips">${INT.map(c=>`<button type="button" class="chip ${form.ints.includes(c[0])?'on':''}" data-int="${esc(c[0])}">${esc(L(c))}</button>`).join('')}</div></div>
  <div class="full"><label class="f" for="f-need">${T('What information do you need?','किस तरह की जानकारी चाहिए?')} *</label>
   <textarea class="in" id="f-need" maxlength="1200" placeholder="${T('e.g. I scored 82% in Class 10, I like Biology but I am worried about NEET. Which stream should I take?','जैसे: 10वीं में 82% हैं, Biology पसंद है पर NEET को लेकर डर है। कौन सा stream लूँ?')}"></textarea></div>
  <div><label class="f" for="f-ph">${T('Mobile number','मोबाइल नंबर')} *</label><input class="in" id="f-ph" inputmode="numeric" maxlength="10" placeholder="${T('10-digit number','10 अंकों का नंबर')}" autocomplete="tel-national"></div>
  <div><label class="f" for="f-city">${T('City / district','शहर / ज़िला')}</label><input class="in" id="f-city" maxlength="60"></div>
  <div class="full"><label class="f">${T('How would you like to talk?','बातचीत कैसे करना चाहेंगे?')}</label>
   <div class="chips">${Object.entries(MODE).map(([k,t],i)=>`<label class="chip"><input type="radio" name="mode" value="${k}" ${i===0?'checked':''} style="accent-color:var(--ink)"> ${L(t)}</label>`).join('')}</div></div>
  <div class="full"><label class="ck"><input type="checkbox" id="f-u18"> ${T('I am under 18','मेरी उम्र 18 साल से कम है')}</label></div>
  <div class="full" id="pbox" hidden>
   <div class="note" style="margin-bottom:10px">${T('Students under 18 need consent from a parent or guardian.','18 साल से कम उम्र के विद्यार्थियों के लिए माता-पिता या अभिभावक की सहमति ज़रूरी है।')}</div>
   <label class="f" for="f-pn">${T('Parent / guardian name','माता-पिता / अभिभावक का नाम')} *</label><input class="in" id="f-pn" maxlength="80" style="margin-bottom:10px">
   <label class="ck"><input type="checkbox" id="f-pok"> ${T('My parent / guardian knows about this enquiry and agrees.','मेरे माता-पिता / अभिभावक को इस Enquiry की जानकारी है और वे सहमत हैं।')}</label>
  </div>
  <div class="full"><label class="ck"><input type="checkbox" id="f-ok"> ${T('I agree that the ConsultBaat team may contact me using this information. Only the ConsultBaat team will see it.','मैं सहमत हूँ कि ConsultBaat टीम इस जानकारी से मुझसे संपर्क करे। यह जानकारी सिर्फ़ ConsultBaat टीम देखेगी।')}</label></div>
  <div class="full err" id="f-err"></div>
  <div class="full"><button class="btn y" id="f-go" type="submit">${T('Send enquiry →','Enquiry भेजें →')}</button></div>
 </form>
</div></div>`;
}
async function submitForm(){
  const g=id=>$('#'+id), v=id=>g(id).value.trim(), err=t=>{$('#f-err').textContent=t;return false};
  const d={rid:newRid(),svc:form.svc,name:v('f-name'),cls:v('f-cls'),ints:[...form.ints],need:v('f-need'),phone:v('f-ph').replace(/\D/g,''),city:v('f-city'),
    mode:(document.querySelector('input[name=mode]:checked')||{}).value||'any',u18:g('f-u18').checked,parent:v('f-pn'),created:Date.now()};
  if(form.pref){d.pref=String(form.pref.name).slice(0,80);d.prefId=String(form.pref.id).slice(0,40)}
  if(!d.name)return err(T('Please enter your name.','कृपया अपना नाम लिखें।'));
  if(!d.cls)return err(T('Please choose your class / status.','कृपया कक्षा / स्थिति चुनें।'));
  if(d.need.length<10)return err(T('Please tell us a little about what you need.','कृपया थोड़ा बताएँ कि किस तरह की जानकारी चाहिए।'));
  if(!/^[6-9]\d{9}$/.test(d.phone))return err(T('Please enter a valid 10-digit mobile number.','कृपया सही 10 अंकों का मोबाइल नंबर लिखें।'));
  if(d.u18&&(!d.parent||!g('f-pok').checked))return err(T('Under 18: parent\'s name and their consent are required.','18 साल से कम होने पर अभिभावक का नाम और उनकी सहमति ज़रूरी है।'));
  if(!g('f-ok').checked)return err(T('Please tick the consent box to continue.','आगे बढ़ने के लिए सहमति वाले बॉक्स पर टिक करें।'));
  if(mine.enq&&!confirm(T('Your old request ('+mine.enq.rid+') will be replaced by this one. Continue?','आपकी पुरानी Request ('+mine.enq.rid+') इस नई Enquiry से बदल जाएगी। आगे बढ़ें?')))return;
  err('');enqHold=true;const b=g('f-go');b.disabled=true;b.textContent=T('Sending…','भेज रहे हैं…');
  try{
    const t0=Date.now();while(!ready&&Date.now()-t0<10000)await new Promise(r=>setTimeout(r,200));
    if(!db||!uid)throw new Error('nodb');
    d.uid=uid;
    await withTimeout(db.doc('enquiries/'+uid).set(d));
    mine.enq=d;form={svc:'career',ints:[],pref:null};
    $('#app').innerHTML=`<div class="pg"><div class="wrap" style="max-width:720px"><div class="panel" style="text-align:center">
      <div style="font-size:46px">✅</div><h2>${T('We have received your enquiry!','आपकी Enquiry मिल गई!')}</h2>
      <p class="lead" style="margin:6px auto 16px">${T('Your Request ID is:','आपकी Request ID है:')}</p><div class="rid">${esc(d.rid)}</div>
      <p style="margin:18px 0">${T('The ConsultBaat team will contact you soon at','ConsultBaat टीम जल्द ही')} <b>${esc(d.phone)}</b>${T('. Your status and report will appear in "My request".',' पर आपसे संपर्क करेगी। स्टेटस और रिपोर्ट "मेरी Request" में दिखेगी।')}</p>
      <div class="acts2" style="justify-content:center"><a class="btn d" href="#my">${T('See my request →','मेरी Request देखें →')}</a><a class="btn y" href="#chat">💬 ${T('Chat now','अभी Chat करें')}</a></div></div></div></div>`;
    window.scrollTo(0,0);
  }catch(e){
    b.disabled=false;b.textContent=T('Send enquiry →','Enquiry भेजें →');
    err(e.message==='nodb'?(configured?T('Please login first.','Enquiry सेव करने के लिए पहले Login करें।'):T('The site is not connected to Firebase yet (fill firebase-config.js).','वेबसाइट अभी Firebase से जुड़ी नहीं है (firebase-config.js भरें)।')):T('Could not save the enquiry. Please try again shortly.','Enquiry सेव नहीं हो सकी। थोड़ी देर बाद फिर कोशिश करें।'));
  }
}

/* ---------- my request ---------- */
const clsName=v=>{const c=CLS.find(x=>x[0]===v||x[1]===v);return c?L(c):v};
function parseFiles(t){return lines(t).map(l=>{const i=l.lastIndexOf('|');let n=i>0?l.slice(0,i).trim():'',u=(i>0?l.slice(i+1):l).trim();return {t:n||'File',u}}).filter(f=>/^https:\/\/\S+$/.test(f.u)).slice(0,10)}
function filesHtml(fs){if(!fs||!fs.length)return'';return `<div class="files"><b>📎 ${T('Files / PPT for you','आपके लिए फ़ाइलें / PPT')}</b>${fs.filter(f=>/^https:\/\//.test(f.u)).map(f=>`<a class="btn s y" href="${esc(f.u)}" target="_blank" rel="noopener noreferrer">📄 ${esc(f.t)} ${T('open','देखें')}</a>`).join('')}</div>`}
function timeline(st){const i=ST.findIndex(s=>s[0]===st);return `<div class="tl">${ST.map((s,k)=>`<div class="${k<=i?'on':''} ${k===i?'cur':''}">${L(s[1])}</div>`).join('')}</div>`}
function reportHtml(e,r){
  const R=r.report||{};const Lx=t=>{const a=lines(t);return a.length?`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>—</p>'};
  return `<div class="rep"><div class="hd">${MK}<div style="flex:1"><b class="en" style="letter-spacing:.12em">ConsultBaat</b><div style="font-size:14px;opacity:.8">Personalized Guidance Report</div></div><div style="font-size:14px;text-align:right">${esc(e.rid)}<br>${fmtD(r.reportAt||r.updated)}</div></div>
  <div class="bd">
   <dl class="kv" style="margin-top:14px"><dt>${T('Student','विद्यार्थी')}</dt><dd>${esc(e.name)} · ${esc(clsName(e.cls))}</dd><dt>${T('Service','सेवा')}</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd>${r.mentor?`<dt>${T('Guide','मार्गदर्शक')}</dt><dd>${esc(r.mentor)}</dd>`:''}</dl>
   <h4>${T('Summary of your situation','आपकी स्थिति का सार')}</h4><p>${esc(R.summary||'—')}</p>
   <h4>${T('Available options','उपलब्ध विकल्प')}</h4>${Lx(R.options)}
   <h4>${T('Suggested courses / colleges / exams','सुझाए गए कोर्स / कॉलेज / परीक्षाएँ')}</h4>${Lx(R.courses)}
   <h4>${T('Your next steps','आपके अगले क़दम')}</h4>${Lx(R.steps)}
   <p style="margin-top:18px;font-size:14px;color:var(--mut)">${T('This report is for guidance. The final decision belongs to the student and family. Always check official dates and rules on the institution\'s website.','यह रिपोर्ट मार्गदर्शन के लिए है। अंतिम निर्णय विद्यार्थी और परिवार का है। आधिकारिक तारीख़ें और नियम हमेशा संबंधित संस्था की वेबसाइट पर जाँचें।')}</p>
  </div></div>`;
}
function vMy(){
  const head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← ${T('Home','होम')}</a><h2>${T('My request','मेरी Request')}</h2>`;
  if(!ready||(db&&uid&&mine.enq===undefined))return head+`<p class="lead">${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!db||!uid)return head+(configured?loginBox(T('Login to see your request and report.','अपनी Request और रिपोर्ट देखने के लिए Login करें।')):`<div class="panel empty">${T('The site is not connected to Firebase yet.','वेबसाइट अभी Firebase से जुड़ी नहीं है।')}</div>`)+`</div></div>`;
  const e=mine.enq;
  if(!e)return head+`<div class="panel empty"><div style="font-size:40px">📝</div><p>${T('You have not sent an enquiry yet.','आपने अभी कोई Enquiry नहीं भेजी है।')}</p><a class="btn y" href="#enquiry">${T('Send enquiry →','Enquiry करें →')}</a></div></div></div>`;
  const r=mine.rep||{status:'new'},st=r.status||'new';
  return head+`<div class="panel">
   <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div class="rid">${esc(e.rid)}</div><span class="badge b-${esc(st)}">${esc(STN(st))}</span></div>
   ${timeline(st)}
   <dl class="kv"><dt>${T('Service','सेवा')}</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd><dt>${T('Name','नाम')}</dt><dd>${esc(e.name)}</dd><dt>${T('Class','कक्षा')}</dt><dd>${esc(clsName(e.cls))}</dd>
   <dt>${T('Sent on','भेजी गई')}</dt><dd>${fmtD(e.created)}</dd>
   ${r.mentor?`<dt>${T('Guide','मार्गदर्शक')}</dt><dd>${esc(r.mentor)}</dd>`:''}
   ${r.sessionAt?`<dt>${T('Session','सेशन')}</dt><dd>${fmtDT(r.sessionAt)} · ${esc(L(MODE[r.sessionMode]||''))}</dd>`:''}</dl>
   ${httpsOk(r.meet)?`<div class="files"><b>📹 Video Call</b><a class="btn s y" href="${esc(r.meet)}" target="_blank" rel="noopener noreferrer">📹 ${T('Join video call','Video Call join करें')}</a><span style="color:var(--mut);font-size:15px">${T('Use this button at session time.','सेशन के समय इस बटन से जुड़ें।')}</span></div>`:''}
   ${r.message?`<div class="msg"><b>${T('Message from the ConsultBaat team','ConsultBaat टीम का संदेश')}:</b>\n${esc(r.message)}</div>`:''}
   ${filesHtml(r.files)}
   ${st==='new'?`<p class="note" style="margin-top:16px">${T('Your enquiry has reached the team. You will be contacted soon.','आपकी Enquiry टीम तक पहुँच गई है। जल्द ही आपसे संपर्क किया जाएगा।')}</p>`:''}
   <div class="noprint" style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn d" href="#chat">💬 ${T('Chat with the team','टीम से Chat करें')}</a><a class="btn o" href="#plans">💰 Wallet</a></div>
  </div>
  ${matchHtml(mine.intake||{})}
  ${st==='report'&&r.report?reportHtml(e,r)+`<div class="noprint" style="margin-top:14px"><button class="btn d" data-print>${T('Print / save report as PDF','रिपोर्ट प्रिंट / PDF करें')}</button></div>`:''}
  </div></div>`;
}

/* ---------- टीम डैशबोर्ड PIN ---------- */
const LOCK_MS=15*60*1000;
const pinKey=()=>'pathora_pin_'+uid;
const triesKey=()=>'pathora_pin_tries_'+uid;
let unlockedAt=0;
function teamOpen(){return unlockedAt&&Date.now()-unlockedAt<LOCK_MS}
function lockTeam(){unlockedAt=0;setTimeout(()=>beat(),0);team.rows=null;team.pays=null;team.subs=null;team.cid=null;stopTeamChat()}
function touchTeam(){if(teamOpen())unlockedAt=Date.now()}
/* टीम dashboard खुला (और unlock) हो तो छात्रों को "Online" दिखे */
let lastBeat=0;
function beat(force){
  if(!db||!isTeam)return;
  const on=route()==='team'&&teamOpen()&&!document.hidden;
  if(on&&(force||Date.now()-lastBeat>55000)){lastBeat=Date.now();db.doc('presence/team').set({at:Date.now()}).catch(()=>{})}
  else if(!on&&lastBeat){lastBeat=0;db.doc('presence/team').set({at:0}).catch(()=>{})}
}
setInterval(()=>beat(),20000);
window.addEventListener('hashchange',()=>beat());document.addEventListener('visibilitychange',()=>beat());
async function hashPin(pin){const salt=localStorage.getItem(pinKey()+'_s');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+uid+':'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function vPin(head){
  const has=!!localStorage.getItem(pinKey());
  return head+`<form class="panel" id="pinf" style="max-width:420px;margin:0 auto;text-align:center">
   <div style="font-size:40px">🔒</div>
   <h3>${has?T('Enter the team dashboard PIN','टीम डैशबोर्ड का PIN डालें'):T('Create a new PIN for the team dashboard','टीम डैशबोर्ड के लिए नया PIN बनाएँ')}</h3>
   <p class="note" style="text-align:left">${has?T('The dashboard locks again after 15 minutes of no activity.','15 मिनट तक कुछ न करने पर डैशबोर्ड फिर से lock हो जाएगा।'):T('Choose a 4 to 8 digit PIN. It is remembered on this phone/browser only. Do not share it.','4 से 8 अंकों का PIN चुनें। यह इसी phone/browser पर याद रखा जाएगा। किसी को न बताएँ।')}</p>
   <input class="in" id="pin1" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" style="margin-top:12px;text-align:center;font-size:22px;letter-spacing:.3em">
   ${has?'':`<input class="in" id="pin2" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="${T('PIN again','PIN दोबारा')}" style="margin-top:10px;text-align:center;font-size:22px;letter-spacing:.3em">`}
   <div class="err" id="pin-err" style="margin-top:8px"></div>
   <button class="btn y" type="submit" style="width:100%">${has?T('Open','खोलें'):T('Save PIN','PIN सेव करें')}</button>
   ${has?`<p style="font-size:14.5px;color:var(--mut);margin-top:14px">${T('Forgot PIN?','PIN भूल गए?')} <button type="button" class="lg" style="color:var(--tx);border-color:var(--ln)" data-logout>Logout</button> ${T('and login again with your Gmail, then create a new PIN.','करके अपने Gmail से दोबारा Login करें, फिर नया PIN बनाएँ।')}</p>`:''}
  </form></div></div>`;
}
async function submitPin(){
  const e=t=>{$('#pin-err').textContent=t};
  const p1=$('#pin1').value.trim();
  if(!/^\d{4,8}$/.test(p1))return e(T('PIN must be 4 to 8 digits.','PIN 4 से 8 अंकों का होना चाहिए।'));
  if(!window.crypto?.subtle)return e(T('This browser cannot use a PIN. Use Chrome or Safari.','यह browser PIN नहीं चला सकता। Chrome या Safari इस्तेमाल करें।'));
  const stored=localStorage.getItem(pinKey());
  if(!stored){
    if(p1!==$('#pin2').value.trim())return e(T('The two PINs do not match.','दोनों PIN एक जैसे नहीं हैं।'));
    const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
    localStorage.setItem(pinKey()+'_s',salt);
    localStorage.setItem(pinKey(),await hashPin(p1));
    toast(T('PIN saved ✓','PIN सेव हो गया ✓'));
  }else{
    if(await hashPin(p1)!==stored){
      const n=(+localStorage.getItem(triesKey())||0)+1;localStorage.setItem(triesKey(),n);
      if(n>=5){localStorage.removeItem(triesKey());localStorage.removeItem(pinKey());localStorage.removeItem(pinKey()+'_s');toast(T('Wrong PIN 5 times: logged out for safety','5 बार ग़लत PIN: सुरक्षा के लिए Logout किया गया'));await logout();return}
      $('#pin1').value='';return e(T('Wrong PIN. '+(5-n)+' tries left.','ग़लत PIN। '+(5-n)+' कोशिश बाक़ी।'));
    }
    localStorage.removeItem(triesKey());
  }
  unlockedAt=Date.now();render();beat(true);
}
setInterval(()=>{if(route()==='team'&&unlockedAt&&!teamOpen()){lockTeam();render();toast(T('Dashboard locked','डैशबोर्ड lock हो गया'))}},30000);
['click','keydown','touchstart'].forEach(t=>addEventListener(t,touchTeam,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(route()==='chat')markSeen();if(route()==='team'&&team.cid)markSeenT();if(unlockedAt&&!teamOpen()){lockTeam();if(route()==='team')render()}});

async function payCount(){try{const q=await db.collection('payreq').get(),n=q.docs.filter(x=>x.data().status!=='rejected').length,e=$('#tpayn');if(e)e.textContent=n||''}catch(e){}}
function vTeam(){
  const head=`<div class="pg"><div class="wrap"><a class="back" href="#me">← ${T('Profile','Profile')}</a><h2>${T('Team dashboard','टीम डैशबोर्ड')}</h2><p class="lead">${T('Manage enquiries, chats, experts and payments here.','Enquiry, Chat, Consultants और Payments यहीं से संभालें।')}</p>`;
  if(!ready)return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!uid&&configured)return head+loginBox(T('Login for the team dashboard.','टीम डैशबोर्ड के लिए Login करें।'))+`</div></div>`;
  if(!isTeam||!db)return head+`<div class="panel empty">${T('This section is only for the ConsultBaat team.','यह हिस्सा सिर्फ़ ConsultBaat टीम के लिए है।')}</div></div></div>`;
  if(!teamOpen())return vPin(head);
  return head+`<div class="stats tabs">${TT.map(([k,t])=>`<button data-tab="${k}" class="${team.tab===k?'on':''}">${L(t)}${k==='chat'?'<b id="tunread" class="cnt"></b>':k==='subs'?'<b id="tpayn" class="cnt"></b>':''}</button>`).join('')}</div><div id="tbody"></div></div></div>`;
}
/* Session गिनती (consultants.sessN) को असली sess records से मिलाना: पुराने records भी जुड़ जाते हैं */
let sessSynced=false;
async function syncSess(){
  if(sessSynced||!cons)return;sessSynced=true;
  db.collection('delreq').get().then(q=>{const n=q.docs.length;if(n)toast(T(`🗑️ ${n} account delete request(s) waiting`,`🗑️ Account delete की ${n} request बाकी`),6000)}).catch(()=>{});
  try{
    const N={};(await db.collection('sess').get()).docs.forEach(d=>{const k=d.data().consId;N[k]=(N[k]||0)+1});
    for(const c of cons)if((+c.sessN||0)!==(N[c.id]||0))await db.doc('consultants/'+c.id).set({sessN:N[c.id]||0},true);
  }catch(e){sessSynced=false;console.warn('sess sync',e)}
}
async function loadTeam(force){
  if(!isTeam||!db||!teamOpen())return;
  syncSess();
  if(team.rows&&!force){if(team.tab==='enq')drawTeam();return}
  try{
    const [es,rs]=await withTimeout(Promise.all([db.collection('enquiries').get(),db.collection('reports').get()]));
    const reps={};rs.docs.forEach(s=>{reps[s.id]=s.data()});
    team.rows=es.docs.map(s=>{const e=s.data();const id=e.uid||s.id;return {id,e,r:reps[id]||{status:'new'}}}).sort((a,b)=>(b.e.created||0)-(a.e.created||0));
    team.err=null;
  }catch(e){team.err=T('Could not load enquiries. Press "Refresh".','Enquiry लोड नहीं हो सकीं। "ताज़ा करें" दबाएँ।')}
  if(route()==='team'){if(team.tab==='enq')drawTeam();else if(team.tab==='chat'&&!team.cid)drawInbox()}
}
function drawTeam(){
  const Lst=$('#tlist');if(!Lst)return;
  if(team.err){Lst.innerHTML=`<div class="panel empty">${esc(team.err)}</div>`;$('#tstats').innerHTML='';return}
  const rows=team.rows||[];
  const cnt=s=>rows.filter(x=>(x.r.status||'new')===s).length;
  $('#tstats').innerHTML=`<button data-f="all" class="${team.filter==='all'?'on':''}">${T('All','सभी')}<b>${rows.length}</b></button>`+ST.map(([k,t])=>`<button data-f="${k}" class="${team.filter===k?'on':''}">${L(t)}<b>${cnt(k)}</b></button>`).join('');
  const q=team.q.toLowerCase();
  const show=rows.filter(x=>(team.filter==='all'||(x.r.status||'new')===team.filter)&&(!q||[x.e.name,x.e.rid,x.e.phone,x.e.city].join(' ').toLowerCase().includes(q)));
  if(!rows.length){Lst.innerHTML=`<div class="panel empty"><div style="font-size:40px">📭</div>${T('No enquiries yet.','अभी कोई Enquiry नहीं आई है।')}</div>`;return}
  if(!show.length){Lst.innerHTML=`<div class="panel empty">${T('No enquiries for this filter.','इस फ़िल्टर में कोई Enquiry नहीं।')}</div>`;return}
  Lst.innerHTML=show.map(x=>{const st=x.r.status||'new';return `<button class="row" data-open="${esc(x.id)}"><span class="id">${esc(x.e.rid)}</span>
   <span><b>${esc(x.e.name)}</b> · ${esc(clsName(x.e.cls))}<br><span class="m">${esc(SVCN[x.e.svc]||x.e.svc)} · ${esc(x.e.city||'—')} · ${fmtD(x.e.created)}${x.e.u18?' · '+T('under 18','18 से कम'):''}</span></span>
   <span class="badge b-${esc(st)}">${esc(STN(st))}</span></button>`}).join('');
}
let edId=null;
async function openEd(id){
  const x=(team.rows||[]).find(r=>r.id===id);if(!x)return;edId=id;
  const e=x.e,r=x.r,R=r.report||{};
  let note='';try{const s=await withTimeout(db.doc('notes/'+id).get(),6000);note=s.exists?(s.data().text||''):''}catch(err){}
  const dtv=r.sessionAt?String(r.sessionAt).slice(0,16):'';
  const intN=v=>{const c=INT.find(i=>i[0]===v||i[1]===v);return c?L(c):v};
  $('#edp').innerHTML=`<div class="edh"><div><div class="rid" style="font-size:20px">${esc(e.rid)}</div><h3 style="margin-top:10px">${esc(e.name)}</h3>${subLine(id)}<button class="btn s d" style="margin-top:8px" data-tchat="${esc(id)}">💬 ${T('Chat with this student','इस छात्र से Chat करें')}</button></div><button class="x" data-close aria-label="${T('Close','बंद करें')}">×</button></div>
  <dl class="kv"><dt>${T('Service','सेवा')}</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd><dt>${T('Class','कक्षा')}</dt><dd>${esc(clsName(e.cls))}</dd><dt>${T('Interests','रुचि')}</dt><dd>${esc((e.ints||[]).map(intN).join(', ')||'—')}</dd>
  <dt>Mobile</dt><dd>${esc(e.phone)} <a class="btn s y" style="margin-left:6px;padding:3px 10px" href="tel:+91${esc(e.phone)}">📞 Call</a></dd>
  <dt>${T('City','शहर')}</dt><dd>${esc(e.city||'—')}</dd><dt>${T('Prefers','पसंद')}</dt><dd>${esc(L(MODE[e.mode])||'—')}</dd>
  ${e.pref?`<dt>${T('Preferred expert','पसंद का Consultant')}</dt><dd>👩‍🏫 ${esc(e.pref)}</dd>`:''}
  ${e.u18?`<dt>${T('Guardian','अभिभावक')}</dt><dd>${esc(e.parent)} (${T('consent given','सहमति दी गई')})</dd>`:''}<dt>${T('Sent on','भेजी गई')}</dt><dd>${fmtD(e.created)}</dd></dl>
  <div class="msg" style="background:var(--soft)"><b>${T('What the student needs','छात्र को क्या जानकारी चाहिए')}:</b>\n${esc(e.need)}</div>
  <hr>
  <div class="form">
   <div><label class="f" for="e-st">${T('Status','स्टेटस')}</label><select class="in" id="e-st">${ST.map(([k,t])=>`<option value="${k}" ${r.status===k?'selected':''}>${L(t)}</option>`).join('')}</select></div>
   <div><label class="f" for="e-mt">${T('Guide\'s name','मार्गदर्शक का नाम')}</label><input class="in" id="e-mt" maxlength="80" value="${esc(r.mentor||e.pref||'')}"></div>
   <div><label class="f" for="e-dt">${T('Session date & time','सेशन की तारीख़ और समय')}</label><input class="in" id="e-dt" type="datetime-local" value="${esc(dtv)}"></div>
   <div><label class="f" for="e-md">${T('Session mode','सेशन का तरीका')}</label><select class="in" id="e-md">${Object.entries(MODE).map(([k,t])=>`<option value="${k}" ${(r.sessionMode||e.mode)===k?'selected':''}>${L(t)}</option>`).join('')}</select></div>
   <div class="full"><label class="f" for="e-meet">📹 Video Call link <small>(${T('Google Meet / Jitsi / Zoom: the student sees a "Join" button','Google Meet / Jitsi / Zoom: छात्र को "Join" बटन दिखेगा')})</small></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><input class="in" id="e-meet" maxlength="300" placeholder="https://meet.google.com/..." value="${esc(r.meet)}" style="flex:1;min-width:220px"><button type="button" class="btn s d" data-jitsi="${esc(e.rid)}">${T('Create Jitsi link','Jitsi link बनाएँ')}</button></div></div>
   <div class="full"><label class="f" for="e-msg">${T('Message for the student','छात्र के लिए संदेश')} <small>(${T('student sees this','छात्र को दिखेगा')})</small></label><textarea class="in" id="e-msg" maxlength="800" style="min-height:70px">${esc(r.message)}</textarea></div>
  </div>
  <hr><h3>Personalized Guidance Report</h3><p class="note">${T('Write each option / step on a new line. The student sees the report when the status is "Report sent".','हर विकल्प / क़दम नई लाइन में लिखें। स्टेटस "रिपोर्ट भेजी" करने पर छात्र को रिपोर्ट दिखेगी।')}</p>
  <div class="form" style="margin-top:12px">
   <div class="full"><label class="f" for="e-sum">${T('Summary of the situation','स्थिति का सार')}</label><textarea class="in" id="e-sum" maxlength="1500">${esc(R.summary)}</textarea></div>
   <div><label class="f" for="e-op">${T('Available options','उपलब्ध विकल्प')}</label><textarea class="in" id="e-op" maxlength="1500">${esc(R.options)}</textarea></div>
   <div><label class="f" for="e-co">${T('Suggested courses / colleges / exams','सुझाए गए कोर्स / कॉलेज / परीक्षाएँ')}</label><textarea class="in" id="e-co" maxlength="1500">${esc(R.courses)}</textarea></div>
   <div class="full"><label class="f" for="e-sp">${T('Next steps','अगले क़दम')}</label><textarea class="in" id="e-sp" maxlength="1500">${esc(R.steps)}</textarea></div>
  </div>
  <hr><h3>📎 ${T('Send PPT / files','PPT / फ़ाइलें भेजें')}</h3><p class="note">${T('Put the PPT or PDF on Google Drive → Share → "Anyone with the link" → Copy link. Then write each file on a new line like this:','PPT या PDF को Google Drive पर रखें → Share → "Anyone with the link" → Copy link। फिर हर फ़ाइल एक नई लाइन में ऐसे लिखें:')}<br><b>${T('name','नाम')} | link</b> &nbsp;${T('e.g.','जैसे')}: <i>Career Options PPT | https://drive.google.com/...</i></p>
  <textarea class="in" id="e-fl" maxlength="3000" style="margin-top:10px;min-height:80px" placeholder="Career Options PPT | https://drive.google.com/...">${esc((r.files||[]).map(f=>f.t+' | '+f.u).join('\n'))}</textarea>
  <hr><label class="f" for="e-nt">${T('Internal team notes','टीम के अंदरूनी नोट्स')} <small>(${T('not shown to the student','छात्र को नहीं दिखेंगे')})</small></label><textarea class="in" id="e-nt" maxlength="2000">${esc(note)}</textarea>
  <div class="err" id="e-err" style="margin-top:10px"></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn y" data-save>${T('Save','सेव करें')}</button><button class="btn o" data-close>${T('Close','बंद करें')}</button></div>`;
  $('#ed').classList.add('on');$('#ed').scrollTop=0;
}
function closeEd(){$('#ed').classList.remove('on');edId=null}
async function saveEd(btn){
  const x=(team.rows||[]).find(r=>r.id===edId);if(!x)return;
  const v=id=>$('#'+id).value.trim();
  const st=v('e-st'),rep={summary:v('e-sum'),options:v('e-op'),courses:v('e-co'),steps:v('e-sp')};
  if(st==='report'&&!rep.summary&&!lines(rep.options).length){$('#e-err').textContent=T('Write a summary or options before "Report sent".','"रिपोर्ट भेजी" से पहले रिपोर्ट में सार या विकल्प लिखें।');return}
  const meet=v('e-meet');
  if(meet&&!httpsOk(meet)){$('#e-err').textContent=T('The video call link must start with https://','Video Call link https:// से शुरू होना चाहिए।');return}
  const flRaw=lines(v('e-fl')),files=parseFiles(v('e-fl'));
  if(flRaw.length!==files.length){$('#e-err').textContent=T('Some file links are wrong: every link must start with https:// (name | link).','कुछ फ़ाइल links सही नहीं हैं: हर link https:// से शुरू होना चाहिए (नाम | link)।');return}
  const r={rid:x.e.rid,status:st,files,meet,mentor:v('e-mt'),sessionAt:v('e-dt'),sessionMode:v('e-md'),message:v('e-msg'),report:rep,updated:Date.now(),reportAt:st==='report'?(x.r.reportAt||Date.now()):null};
  btn.disabled=true;btn.textContent=T('Saving…','सेव हो रहा है…');
  try{
    await withTimeout(db.doc('reports/'+edId).set(r));
    const nt=v('e-nt');await withTimeout(db.doc('notes/'+edId).set({text:nt,updated:Date.now()}));
    x.r=r;closeEd();drawTeam();toast(T('Saved ✓','सेव हो गया ✓'));
  }catch(e){btn.disabled=false;btn.textContent=T('Save','सेव करें');$('#e-err').textContent=T('Could not save. Try again.','सेव नहीं हो सका। फिर कोशिश करें।')}
}

/* ---------- दाम: पहली Chat मुफ़्त, फिर Live (प्रति मिनट) या पूरा सेशन ---------- */
const CATS=[['school','🎒',['Class 10 / 12 student','10वीं / 12वीं के छात्र']],['grad','🎓',['After graduation','Graduation के बाद']],['pro','💼',['Professional / working','Professional / नौकरी में']]];
const CATN=k=>{const c=CATS.find(x=>x[0]===k);return c?c[1]+' '+L(c[2]):''};
const TOPICS=[['Which coaching should I join','कौनसी Coaching join करूँ'],['Preparing for government jobs','सरकारी नौकरी की तैयारी'],['Just general guidance','वैसे ही / सामान्य मार्गदर्शन']];
const topicN=v=>{const t=TOPICS.find(x=>x[0]===v||x[1]===v);return t?L(t):v};
const KINDN={chat:['💬 Chat session','💬 Chat सेशन'],video:['📹 Video call','📹 Video Call'],plan:['💳 Plan','💳 Plan'],topup:['💰 Top-up','💰 Top-up']};
const SESSN={sess:['📅 Booked session','📅 Booked सेशन'],free:['🎁 Free chat','🎁 मुफ़्त Chat'],paid:['💳 Paid session','💳 Paid सेशन'],plan:['💳 Plan session','💳 Plan सेशन'],gift:['🎁 Opened by team','🎁 टीम ने खोला']};
const LIVEN={chat:['⏱ Live Chat','⏱ Live Chat'],video:['📹 Live Video Call','📹 Live Video Call']};
const DEF_PRICE={school:{chat:19,video:19},grad:{chat:49,video:49},pro:{chat:99,video:99}};
const DEF_RATE={school:{chat:2,video:8},grad:{chat:5,video:15},pro:{chat:7,video:30}};
const pick=(tbl,def,cat,kind)=>{const p=(site[tbl]||{})[cat];return p&&p[kind]!=null&&p[kind]!==''?+p[kind]:(def[cat]||def.school)[kind]};
const price=(cat,kind)=>pick('prices',DEF_PRICE,cat,kind);
const rate=(cat,kind)=>pick('rates',DEF_RATE,cat,kind);
/* पहली मुफ़्त Chat: सिर्फ़ FM() मिनट (Settings में बदल सकते हैं, default 5) */
/* अभी Chat पूरी तरह free (Settings से बदल सकते हैं) */
const FREE=()=>site.freeChat===true;
/* Google Play से खुली app: जब तक टीम Settings में चालू न करे (site.playPay), wallet, दाम और payment नहीं दिखते; 1-to-1 की request जाती है।
   sessionStorage इसलिए कि Chrome में खुली website पर असर न हो */
const INPLAY=(()=>{try{const S=sessionStorage;if(new URLSearchParams(location.search).get('source')==='play'||document.referrer.startsWith('android-app://com.consultbaat.app'))S.setItem('cbPlay','1');return S.getItem('cbPlay')==='1'}catch(e){return false}})();
let PLAY=INPLAY;
/* Live consultant (मिनट वाली Chat / Video) अभी "Coming soon": टीम Settings से site.liveOn चालू करे तभी दिखे।
   तब तक छात्र expert चुनकर सेशन माँगता है (#book), और टीम समय chat में देती है */
const LVE=()=>site.liveOn===true;
const soonTag=()=>LVE()?'':`<span class="lsoon">🔴 ${T('Live consultant: Coming soon','Live Consultant: Coming Soon')}</span>`;
const reqBtn=(c,x='')=>`<button class="btn ok ${x}" data-sreq="${esc(c?.id||'')}">📅 ${T('Request a session','सेशन माँगें')}</button>`;
/* Chat मुफ़्त हो तो expert को सीधे लिख सकते हैं (online हों तो तुरंत जवाब), और सेशन भी माँग सकते हैं */
const actBtns=(c,x='')=>(FREE()?`<button class="btn ok ${x} ${consLive(c)?'livebtn':''}" data-cchat="${esc(c?.id||'')}">💬 ${consLive(c)?T('Chat now · Free','अभी Chat · मुफ़्त'):T('Chat · Free','Chat · मुफ़्त')}</button>`:'')+reqBtn(c,FREE()?x+' bookb':x);
const soonBox=c=>`<div class="panel" style="margin-top:16px;text-align:center">${soonTag()}<h3 style="margin:10px 0 4px">📅 ${c?esc(c.name)+' '+T('· session','से सेशन'):T('Session with an expert','Expert से सेशन')}</h3><p class="m">${T('Write your question and the time that suits you. We will send you the session time here in chat. If the expert is online, you get the reply right away.','अपना सवाल और पसंद का समय लिखें। सेशन का समय हम यहीं chat में भेजेंगे। Expert online हुए तो जवाब तुरंत मिलेगा।')}</p>${reqBtn(c)}</div>`;
/* मिला हुआ slot बीत गया और छात्र ने उसके बाद नई request भेजी, तो slot फिर देना है */
const slotOk=f=>!!f?.slotAt&&!((+f.at||0)>new Date(f.slotAt).getTime());
function askSess(id){const c=id?consById(id):null;chat.sel.cons=c?{id:c.id,name:c.name}:null;chat.fileEd=true;
  if(c&&uid&&mine.intake&&mine.intake.consId!==c.id&&!bookedNow())pickCons(c.id);
  if(location.hash==='#book')render();else location.hash='book'}
function setPlay(){PLAY=INPLAY&&site.playPay!==true;document.documentElement.classList.toggle('playApp',PLAY);document.documentElement.classList.toggle('noLive',!LVE())}
setPlay();
const playReq=()=>`<div class="panel" style="margin-top:16px;text-align:center"><h3>📅 ${T('1-to-1 session with an expert','Expert के साथ 1-to-1 सेशन')}</h3><p>${T('Send a request with your day and time. Our team will contact you and arrange the session.','दिन और समय चुनकर request भेजें। हमारी टीम आपसे संपर्क करके सेशन तय करेगी।')}</p><a class="btn y" href="#book">${T('Send request →','Request भेजें →')}</a></div>`;
const playGo=()=>{if($('#tsendf'))$('#tsendf').innerHTML='';location.hash='book'};
/* Expert का अपना दाम और अपने मुफ़्त मिनट (Expert डैशबोर्ड से); न रखे हों तो Settings वाले */
const ownRate=(c,k)=>Math.max(0,Math.round(+c?.[k+'Rate'])||0);
const consFree=c=>c&&Number.isInteger(c.freeMin)&&c.freeMin>=0?Math.min(60,c.freeMin):FM();
const aiFree=()=>!!site.aiOn; // AI से chat हमेशा मुफ़्त, समय की सीमा नहीं
const canFree=c=>FREE()||(c?consFree(c)>0&&!(mine.chat?.freeC||[]).includes(c.id):aiFree()||!mine.chat?.freeUsed);
const freeLbl=c=>FREE()||(!c&&aiFree())?T('Chat FREE','Chat मुफ़्त'):T(`First ${consFree(c)} min FREE`,`पहले ${consFree(c)} मिनट मुफ़्त`);
const FM=()=>{const n=Math.round(+site.freeMin);return n>=1&&n<=60?n:5};
const freeEnd=c=>c?.sessKind==='sess'?(c.sessGo?c.sessGo+(+c.sessMin||0)*60000:(c.sessAt||0)+7*86400000):(c?.sessAt||0)+(c?.consId?+c.freeM||0:FM())*60000;
const freeTimed=c=>!FREE()&&(!!c?.consId||!aiFree());
const freeOver=c=>!!(c&&c.open&&((c.sessKind==='free'&&freeTimed(c))||c.sessKind==='sess')&&(Date.now()>=freeEnd(c)||(c.sessKind==='free'&&!!c.consId&&c.freeCid!==c.consId)));
const isOpen=c=>!!(c&&c.open&&!freeOver(c));
const per5=r=>`<small class="p5">${rupee(r*5)} / 5 ${T('min','मिनट')}</small>`;
function freeLeftTxt(c){const ms=Math.max(0,freeEnd(c)-Date.now()),m=Math.floor(ms/60000),x=Math.floor(ms%60000/1000);return m+':'+String(x).padStart(2,'0')}
let freeWasOver=null;
setInterval(()=>{const c=mine.chat;if(!c||c.sessKind!=='free'||!c.open)return;
  const E=$('#freecd');if(E)E.textContent=freeLeftTxt(c);
  const o=freeOver(c);if(o!==freeWasOver){const first=freeWasOver===null;freeWasOver=o;if(!first&&route()==='chat'){drawChatHead();drawGate();if(o){toast(T('Your free minutes are over','आपके मुफ़्त मिनट पूरे हुए'));setTimeout(()=>$('#cgate')?.scrollIntoView({behavior:'smooth',block:'start'}),300)}}}},1000);
const myCat=()=>chat.sel.cat||mine.chat?.cat||guessCat();
function guessCat(){const c=mine.enq?.cls||'';return /Graduat/.test(c)?'grad':/नौकरी|Working/.test(c)?'pro':c?'school':''}
/* Consultant का अपना दाम (अगर टीम ने रखा है), नहीं तो छात्र की category का */
function consRate(c,kind){if(ownRate(c,kind))return ownRate(c,kind);const k=myCat();return k?rate(k,kind):Math.min(...CATS.map(x=>rate(x[0],kind)))}
function jitsiLink(seed){const r=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(16).padStart(2,'0')).join('');return 'https://meet.jit.si/ConsultBaat-'+String(seed||'call').replace(/[^\w-]/g,'').slice(0,24)+'-'+r}

/* ---------- Experts: Chat / Call tab (field-wise search) ---------- */
function vCons(){
  const call=route()==='call',c=mine.chat;
  return `<div class="wrap pg">
  ${LVE()&&(!c?.freeUsed||FREE())&&!call?`<div class="ban ban-d" style="margin-top:0"><div><div class="bk">🎁 ${T('SPECIAL OFFER FOR NEW USERS','नए users के लिए ख़ास')}</div><h3 style="margin:4px 0 0">${(FREE()?T('Chat with experts FREE','Experts से Chat मुफ़्त'):T(`First ${FM()} min chat FREE`,`पहले ${FM()} मिनट की Chat मुफ़्त`))}</h3></div></div>`:''}
  ${c?`<a class="cont" href="#chat">💬 ${T('Continue your chat with ConsultBaat','ConsultBaat के साथ अपनी Chat जारी रखें')}${c.live?' · 🔴 Live':''} →</a>`:''}
  <h2 style="margin-top:6px">${!LVE()?'👩‍🏫 '+T('Our experts','हमारे Experts'):call?T('📞 Call with experts','📞 Experts से Call'):T('💬 Chat with experts','💬 Experts से Chat')} ${soonTag()}</h2>${LVE()?'':`<p class="lead">${FREE()?T('Choose an expert, ask in free chat or request a session. We will send you the session time in chat.','Expert चुनें, मुफ़्त Chat में सवाल पूछें या सेशन माँगें। सेशन का समय हम chat में भेजेंगे।'):T('Choose an expert and send your question. We will send you the session time in chat.','Expert चुनें और अपना सवाल भेजें। सेशन का समय हम chat में भेजेंगे।')}</p>`}
  ${site.aiOn?'':'<!--'}<button class="aicard" data-aigo><span>🤖</span><div><b>ConsultBaat AI</b><small>${T('Ask anything, get an answer right away · free','कुछ भी पूछें, तुरंत जवाब · मुफ़्त')}</small></div><em>${T('Ask','पूछें')} →</em></button>${site.aiOn?'':'-->'}
  <input class="in" id="cq" type="search" placeholder="🔍 ${T('Search name, field, language or city…','नाम, field, भाषा या शहर से खोजें…')}" value="${esc(conQ.q)}">
  <div class="chips hs" id="cfl" style="margin-top:12px"></div>
  <div class="elist" id="cgrid"><p>${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
}
/* Expert की profile */
function onlineTag(){return teamOnline()?`<span class="onl on">● ${T('Online now','अभी Online')}</span>`:site.aiOn?`<span class="onl ai">🤖 ${T('Offline · AI answers now','Offline · अभी AI जवाब देगा')}</span>`:`<span class="onl">○ ${T('Offline · replies soon','Offline · जल्द जवाब')}</span>`}
function updOnline(){$$('.tonl').forEach(e=>e.innerHTML=onlineTag());if(route()==='chat')drawChatHead()}
setInterval(()=>{if(document.hidden)return;updOnline();if(['experts','call'].includes(route()))drawCons()},30000);
function vExpert(){
  const id=decodeURIComponent(location.hash.split('/')[1]||''),c=(cons||[]).find(x=>x.id===id);
  const back=`<a class="back" href="#experts">← ${T('All experts','सभी Experts')}</a>`;
  if(!cons)return `<div class="wrap pg">${back}<p>${T('Loading…','लोड हो रहा है…')}</p></div>`;
  if(!c||c.active===false)return `<div class="wrap pg">${back}<div class="panel empty">${T('This expert is not available now. Chat with the ConsultBaat team instead.','यह expert अभी उपलब्ध नहीं हैं। ConsultBaat टीम से Chat करें।')}<br><a class="btn y" style="margin-top:12px" href="#chat">💬 Chat</a></div></div>`;
  return `<div class="wrap pg">${back}
  <div class="panel xprof" style="text-align:center"><div class="bigav">${avatar(c)}</div>
   ${soonTag()}<h2 style="margin:10px 0 2px">${esc(c.name)} <i class="tick">✓</i></h2><div>${starTxt(c.id)}</div>${c.title?`<p class="m" style="margin:0">${esc(c.title)}</p>`:''}
   <div style="margin:6px 0">${consStat(c)}${consBusy(c)?`<div class="m" style="font-size:13px">${T('In another chat. You can still send a message; they will reply soon.','अभी दूसरी Chat में हैं। आप message भेज सकते हैं; जल्द जवाब देंगे।')}</div>`:''}</div>
   <div class="chips" style="justify-content:center;margin-top:8px">${(c.fields||[]).map(f=>`<button class="chip" data-hf="${esc(f)}">${esc(FLN(f))}</button>`).join('')}</div>
   <div class="pstats">${sessOf(c)?`<div><b>${sessOf(c)}</b><span>${T('sessions','सेशन')}</span></div>`:''}${c.exp?`<div><b>${esc(c.exp)}</b><span>${T('years exp.','साल अनुभव')}</span></div>`:''}${c.langs?`<div><b>${esc(c.langs)}</b><span>${T('languages','भाषाएँ')}</span></div>`:''}${c.city?`<div><b>${esc(c.city)}</b><span>${T('city','शहर')}</span></div>`:''}</div>
   ${c.about?`<p style="text-align:left;margin-top:14px">${esc(c.about)}</p>`:''}
   ${(reviews[c.id]||[]).length?`<div class="revs"><b>⭐ ${T('Reviews','Reviews')}</b>${(reviews[c.id]||[]).slice(0,5).map(r=>`<div class="rev"><span class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</span> <b>${esc(r.name||'')}</b>${r.text?`<p>${esc(r.text)}</p>`:''}</div>`).join('')}</div>`:''}
   <div class="prow paid"><span>⏱ Live Chat</span><b>${rupee(consRate(c,'chat'))}<small>${T('/min','/मिनट')}</small></b></div>
   <div class="prow paid"><span>📹 Live Video</span><b>${rupee(consRate(c,'video'))}<small>${T('/min','/मिनट')}</small></b></div>
   ${LVE()&&canFree(c)?`<div class="offer" style="margin-top:10px">🎁 ${freeLbl(c)}</div>`:''}
   <div class="acts2" style="justify-content:center;margin-top:16px">${LVE()?`<button class="btn ok ${consLive(c)?'livebtn':''}" data-cchat="${esc(c.id)}">${consLive(c)?'⚡ '+T('Connect now','अभी जुड़ें'):'💬 '+T('Chat','Chat')}</button><button class="btn o" data-ccall="${esc(c.id)}">📞 ${T('Call','Call')}</button>`:actBtns(c)}</div>${+c.sFee>0&&!FREE()&&!PLAY?`<div class="panel" style="margin-top:14px;text-align:left"><b>⭐ ${T('Special session','Special सेशन')}: ${rupee(+c.sFee)} · ${+c.sMin||30} ${T('minutes','मिनट')}</b><p class="m" style="margin:4px 0 10px">${T('Pay from your wallet and get connected to this expert directly: chat and video call inside the ConsultBaat app. Your expert fixes the time here.','Wallet से pay करें और सीधे इस expert से जुड़ें: ConsultBaat app के अंदर Chat और Video call। समय आपका expert यहीं तय करेगा।')}</p><button class="btn y" data-book="${esc(c.id)}">${T('Book & pay','Book करें और pay करें')} ${rupee(+c.sFee)}</button></div>`:''}</div></div>`;
}
const consSort=(a,b)=>(a.order??99)-(b.order??99)||String(a.name).localeCompare(String(b.name));
const consActive=()=>(cons||[]).filter(c=>c.active!==false).sort((a,b)=>consLive(b)-consLive(a)||consSort(a,b));
function drawCons(){
  const G=$('#cgrid');if(!G)return;
  const call=route()==='call';
  if(!configured){G.innerHTML=`<div class="panel empty">${T('The site is not connected to Firebase yet.','वेबसाइट अभी Firebase से जुड़ी नहीं है।')}</div>`;return}
  if(!cons){G.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;return}
  const all=consActive(),cnt=k=>all.filter(c=>(c.fields||[]).includes(k)).length;
  $('#cfl').innerHTML=`<button class="chip ${conQ.f==='all'?'on':''}" data-cf="all">▦ ${T('All','सभी')} (${all.length})</button>`+
    FIELDS.map(f=>`<button class="chip ${conQ.f===f[0]?'on':''}" data-cf="${f[0]}" ${cnt(f[0])?'':'style="opacity:.6"'}>${f[1]} ${esc(L(f[2]))} (${cnt(f[0])})</button>`).join('');
  const team1=`<div class="ec"><div class="el"><span class="av">C</span></div><div class="em"><b>${T('ConsultBaat team','ConsultBaat टीम')} <i class="tick">✓</i></b><div class="tonl">${onlineTag()}</div><div class="m">${T('All fields · career, education & life guidance','सभी field · करियर, शिक्षा और जीवन मार्गदर्शन')}</div><div class="m">English, हिंदी</div>
    <div class="rate">${rupee(consRate(null,call?'video':'chat'))}${T('/min','/मिनट')} ${per5(consRate(null,call?'video':'chat'))}</div></div>${LVE()?`<button class="btn ok" data-${call?'ccall':'cchat'}="">${call?T('Call','Call'):T('Chat','Chat')}</button>`:actBtns(null)}${LVE()&&canFree(null)&&!call?`<div class="offer">🎁 ${freeLbl(null)}</div>`:''}</div>`;
  const q=conQ.q.trim().toLowerCase(),qf=fieldFromQ(q);
  const show=all.filter(c=>inFilter(c,conQ.f)&&(!q||(qf&&(c.fields||[]).includes(qf))||[c.name,c.title,c.langs,c.about,c.city,...(c.fields||[]).map(FLN)].join(' ').toLowerCase().includes(q)));
  const dp=conQ.f.startsWith('d:')?deptOf(conQ.f.slice(2)):null;
  const hint=dp?`<p class="m" style="margin:0 0 4px">${T('Category','Category')}: <b>${dp[1]} ${esc(L(dp[2]))}</b> · <button class="lg xs" data-cf="all">${T('show all','सभी दिखाएँ')}</button></p><div class="chips" style="margin:0 0 10px">${(SUBS[dp[0]]||(dp[4]||[]).map(k=>FIELDS.find(f=>f[0]===k)).filter(Boolean)).map(f=>`<button class="chip" data-hf="${f[0]}">${f[1]} ${esc(L(f[2]))}</button>`).join('')}</div>`:qf&&conQ.f==='all'?`<p class="m" style="margin:0 0 4px">${T('Showing experts for','इनके experts दिखा रहे हैं:')} <b>${esc(FLN(qf))}</b></p>`:'';
  G.innerHTML=hint+(conQ.f==='all'&&!q?team1:'')+(show.length?show.map(c=>consCard(c,call)).join('')
    :all.length?`<div class="panel empty">${T('No expert found for this field / search. Chat with the ConsultBaat team and we will connect you to the right person.','इस field / खोज में अभी कोई Consultant नहीं है। ConsultBaat टीम से Chat कीजिए, हम आपको सही व्यक्ति से जोड़ेंगे।')}</div>${conQ.f!=='all'||q?team1:''}`:'');
}
const dataImg=u=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u||'');
function photoUrl(u){if(dataImg(u))return u;if(!httpsOk(u))return '';const m=u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);return m?'https://lh3.googleusercontent.com/d/'+m[1]:u}
const consBusy=c=>!!c&&(+c.busyUntil||0)>Date.now();
const sessOf=c=>(+c.done||0)+(+c.sessN||0);
const sessTxt=c=>{const n=sessOf(c);return n?`<span class="sessn">${n} ${n===1?T('session','सेशन'):T('sessions','सेशन')}</span>`:''};
const consStat=c=>consBusy(c)?`<span class="cst busy">● ${T('Busy','Busy')}</span>`:consLive(c)?`<span class="cst av1">● ${T('Available','उपलब्ध')}</span>`:!LVE()?`<span class="cst av1">📅 ${T('By session','सेशन से')}</span>`:`<span class="cst off">● ${T('Offline','Offline')}</span>`;
const rStat=id=>{const a=reviews[id]||[];return a.length?{avg:a.reduce((x,y)=>x+y.stars,0)/a.length,n:a.length}:null};
const starTxt=id=>{const r=rStat(id);return r?`<span class="stars">★ ${r.avg.toFixed(1)} <small>(${r.n})</small></span>`:`<span class="stars new">✨ ${T('New','नए')}</span>`};
function drawRate(){
  const E=$('#crate');if(!E)return;
  const c=mine.chat||{},cid=c.consId,cc=consById(cid);
  if(!uid||!cid||!cc||c.eRep!==cid){E.innerHTML='';return}
  if(!sessMine.has(uid+'_'+cid)){sessMine.add(uid+'_'+cid);db.batch([['sess/'+uid+'_'+cid,{consId:cid,uid,at:Date.now()},'set'],['consultants/'+cid,{sessN:db.inc(1)}]]).catch(()=>{})}
  if(E.querySelector('#ratef:focus-within'))return;
  const old=(reviews[cid]||[]).find(x=>x.uid===uid),st=chat.rs||old?.stars||0;
  E.innerHTML=`<form id="ratef" class="panel" style="margin-bottom:14px"><b>⭐ ${T('Rate','Rating दें')}: ${esc(cc.name)}</b>${old?` <span class="m">· ${T('thank you!','धन्यवाद!')}</span>`:''}
   <div class="rstars">${[1,2,3,4,5].map(n=>`<button type="button" class="${n<=st?'on':''}" data-rs="${n}" aria-label="${n}">★</button>`).join('')}</div>
   <textarea class="in" id="r-t" maxlength="300" rows="2" placeholder="${T('How was your experience? (optional)','आपका अनुभव कैसा रहा? (ज़रूरी नहीं)')}">${esc(old?.text||'')}</textarea>
   <button class="btn s y" type="submit" style="margin-top:8px">${old?T('Update rating','Rating बदलें'):T('Submit rating','Rating भेजें')}</button></form>`;
}
async function saveRate(){
  const c=mine.chat||{},cid=c.consId,old=(reviews[cid]||[]).find(x=>x.uid===uid),st=chat.rs||old?.stars||0,t=($('#r-t')?.value||'').trim();
  if(!st)return toast(T('Tap the stars first','पहले stars पर tap करें'));
  if(hasContact(t))return toast(noContactMsg());
  try{await withTimeout(db.doc('reviews/'+uid+'_'+cid).set({consId:cid,stars:st,text:t.slice(0,300),name:String(meName()).split(/\s+/)[0].slice(0,40),at:Date.now(),uid}));chat.rs=0;toast(T('Thank you for your rating ✓','Rating के लिए धन्यवाद ✓'))}
  catch(e){toast(T('Could not save. Try again.','सेव नहीं हो सका। फिर कोशिश करें।'))}
}
function avatar(c){
  const ini=esc(String(c.name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()),p=photoUrl(c.photo);
  return `<span class="av">${ini}${p?`<img src="${esc(p)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span>`;
}
const consCard=(c,call)=>`<div class="ec"><a class="el" href="#expert/${esc(c.id)}" style="text-decoration:none;color:inherit">${avatar(c)}${starTxt(c.id)}${sessTxt(c)}</a>
 <div class="em"><a href="#expert/${esc(c.id)}" style="text-decoration:none;color:inherit"><b>${esc(c.name)} <i class="tick">✓</i></b></a><div>${consStat(c)}</div><div class="m">${esc((c.fields||[]).map(FLN).join(', '))}</div>${c.langs?`<div class="m">${esc(c.langs)}</div>`:''}
 ${c.exp?`<div class="m">${T('Exp','अनुभव')}: ${esc(c.exp)} ${T('years','साल')}</div>`:''}${c.title?`<div class="m">${esc(c.title)}</div>`:''}${c.city?`<div class="m">📍 ${esc(c.city)}</div>`:''}${LVE()&&FREE()?`<div class="freetag">FREE</div>`:''}
 <div class="rate">${rupee(consRate(c,call?'video':'chat'))}${T('/min','/मिनट')} ${per5(consRate(c,call?'video':'chat'))}</div></div>
 ${LVE()?`<button class="btn ok ${consLive(c)?'livebtn':''}" data-${call?'ccall':'cchat'}="${esc(c.id)}">${consLive(c)?'⚡ '+T('Connect now','अभी जुड़ें'):call?T('Call','Call'):T('Chat','Chat')}</button>`:actBtns(c)}
 ${+c.sFee>0?`<button class="btn o bookb" data-book="${esc(c.id)}">📅 ${T('Book session','सेशन Book करें')} · ${rupee(+c.sFee)} / ${+c.sMin||30} ${T('min','मिनट')}</button>`:''}
 ${c.about?`<p class="m about">${esc(c.about)}</p>`:''}${LVE()&&canFree(c)&&!call?`<div class="offer">🎁 ${freeLbl(c)}</div>`:''}</div>`;

/* टीम: Consultants जोड़ें / बदलें */
let xmap=null;
function loadXmap(force){if(xmap&&!force)return;db.collection('experts').get().then(q=>{xmap=Object.fromEntries(q.docs.map(d=>[d.data().consId,d.id]));if(route()==='team'&&team.tab==='cons'&&!$('#edp:not(:empty)'))drawConsAdmin()}).catch(()=>{xmap={}})}
const xmailOf=id=>(id&&xmap&&xmap[id])||'';
function drawConsAdmin(){
  const B=$('#tbody');if(!B)return;loadXmap();if(!apps)loadApps();loadBooks();
  const Lc=(cons||[]).slice().sort(consSort);
  B.innerHTML=`<div id="apps" style="margin-top:12px"></div><div id="books"></div><div class="acts2" style="margin:12px 0"><button class="btn y" data-cedit="">+ ${T('Add expert','नया Consultant जोड़ें')}</button><a class="btn s o" href="#experts">${T('See public page','पब्लिक पेज देखें')}</a></div>
   ${Lc.length?`<div class="panel" style="margin-bottom:14px"><b>🟢 ${T('Who is live now?','अभी कौन Live है?')}</b><p class="m" style="margin:4px 0 8px">${T('Tap to go live for 3 hours (or to go offline). Students see "⚡ Connect now" and can reach them directly; AI stays quiet for their students.','दबाएँ: 3 घंटे के लिए Live (या Offline)। छात्रों को "⚡ अभी जुड़ें" दिखेगा और वे सीधे जुड़ सकेंगे; उनके छात्रों को AI जवाब नहीं देगा।')}</p>
    <div class="chips">${Lc.filter(c=>c.active!==false).map(c=>`<button class="chip ${consLive(c)?'on':''}" data-clive="${esc(c.id)}">${consLive(c)?'● ':'○ '}${esc(c.name)}${consLive(c)?' · '+T('till','तक')+' '+new Date(c.liveUntil).toLocaleTimeString(LOC(),{hour:'numeric',minute:'2-digit'}):''}</button>`).join('')}</div></div>`:''}
   ${cons===null?`<p>${T('Loading…','लोड हो रहा है…')}</p>`:Lc.length?`<div class="list">${Lc.map(c=>`<button class="row" data-cedit="${esc(c.id)}">${avatar(c)}<span><b>${esc(c.name)}</b>${c.active===false?` <span class="badge b-new">${T('hidden','छिपा हुआ')}</span>`:''}<br><span class="m">${esc((c.fields||[]).map(FLN).join(', ')||'—')}</span></span><span class="m">✏️ ${T('Edit','बदलें')}</span></button>`).join('')}</div>`
   :`<div class="panel empty">${T('No experts added yet. Press "+ Add expert".','अभी कोई Consultant नहीं जोड़ा गया। "+ नया Consultant जोड़ें" दबाएँ।')}</div>`}`;
  drawApps();
}
let cEdit=null;
function openConsEd(id){
  const c=id?((cons||[]).find(x=>x.id===id)||{}):{};cEdit={id:id||null,fields:[...(c.fields||[])],up:dataImg(c.photo)?c.photo:''};
  $('#edp').innerHTML=`<div class="edh"><h3>${id?T('Edit expert','Consultant बदलें'):T('New expert','नया Consultant')}</h3><button class="x" data-close aria-label="${T('Close','बंद करें')}">×</button></div>
  <div class="form">
   <div><label class="f" for="c-name">${T('Name','नाम')} *</label><input class="in" id="c-name" maxlength="80" value="${esc(c.name)}"></div>
   <div><label class="f" for="c-title">${T('Qualification / role','योग्यता / पद')} <small>(${T('e.g. M.Sc, Career Counsellor','जैसे: M.Sc, Career Counsellor')})</small></label><input class="in" id="c-title" maxlength="100" value="${esc(c.title)}"></div>
   <div class="full"><label class="f">Field * <small>(${T('choose one or more; students search by these','एक से ज़्यादा चुन सकते हैं; इन्हीं से छात्र खोजेंगे')})</small></label><div class="chips">${FIELDS.map(f=>`<button type="button" class="chip ${cEdit.fields.includes(f[0])?'on':''}" data-cfield="${f[0]}">${f[1]} ${esc(L(f[2]))}</button>`).join('')}</div></div>
   <div><label class="f" for="c-exp">${T('Experience (years)','अनुभव (साल)')}</label><input class="in" id="c-exp" inputmode="numeric" maxlength="2" value="${esc(c.exp)}"></div>
   <div><label class="f" for="c-langs">${T('Languages','भाषाएँ')}</label><input class="in" id="c-langs" maxlength="80" placeholder="Hindi, English" value="${esc(c.langs)}"></div>
   <div><label class="f" for="c-city">${T('City','शहर')}</label><input class="in" id="c-city" maxlength="60" value="${esc(c.city)}"></div>
   <div><label class="f" for="c-mode">${T('Sessions','सेशन')}</label><select class="in" id="c-mode">${Object.entries(CMODE).map(([k,t])=>`<option value="${k}" ${(c.mode||'any')===k?'selected':''}>${L(t)}</option>`).join('')}</select></div>
   <div><label class="f" for="c-sfee">📅 ${T('Session fee ₹ (blank = no booking)','सेशन fee ₹ (ख़ाली = booking नहीं)')}</label><input class="in" id="c-sfee" inputmode="numeric" maxlength="5" value="${esc(c.sFee||'')}"></div>
   <div><label class="f" for="c-smin">${T('Session minutes','सेशन के मिनट')}</label><select class="in" id="c-smin">${[15,20,30,45,60].map(n=>`<option ${(+c.sMin||30)===n?'selected':''}>${n}</option>`).join('')}</select></div>
   <div><label class="f" for="c-cr">💬 ${T('Chat ₹/min (blank = ConsultBaat rate)','Chat ₹/मिनट (ख़ाली = ConsultBaat का दाम)')}</label><input class="in" id="c-cr" inputmode="numeric" maxlength="3" value="${ownRate(c,'chat')||''}"></div>
   <div><label class="f" for="c-vr">📹 ${T('Video ₹/min (blank = ConsultBaat rate)','Video ₹/मिनट (ख़ाली = ConsultBaat का दाम)')}</label><input class="in" id="c-vr" inputmode="numeric" maxlength="4" value="${ownRate(c,'video')||''}"></div>
   <div><label class="f" for="c-fm">🎁 ${T('Free minutes (0 = none, blank = Settings)','मुफ़्त मिनट (0 = नहीं, ख़ाली = Settings वाले)')}</label><input class="in" id="c-fm" inputmode="numeric" maxlength="2" value="${Number.isInteger(c.freeMin)?c.freeMin:''}"></div>
   <div class="full"><label class="f" for="c-about">${T('About','परिचय')} <small>(${T('shown to students','छात्रों को दिखेगा')})</small></label><textarea class="in" id="c-about" maxlength="500">${esc(c.about)}</textarea></div>
   <div class="full"><label class="f">📷 ${T('Photo','फ़ोटो')} <small>(${T('leave blank to show initials','ख़ाली छोड़ें तो नाम के अक्षर दिखेंगे')})</small></label>
    <div class="cphoto"><span class="av" id="c-pv">${cEdit.up||photoUrl(c.photo)?`<img src="${esc(cEdit.up||photoUrl(c.photo))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:'📷'}</span>
     <div><label class="btn y" style="cursor:pointer">⬆️ ${T('Upload photo','फ़ोटो अपलोड करें')}<input type="file" id="c-file" accept="image/*" hidden></label> <button class="btn o" type="button" data-cpdel>${T('Remove','हटाएँ')}</button>
     <p class="note" style="margin-top:6px">${T('Choose from phone / computer. It is made small automatically and saved with the expert.','फ़ोन / कंप्यूटर से चुनें। फ़ोटो अपने-आप छोटी होकर expert के साथ सेव हो जाएगी।')}</p></div></div>
    <input class="in" id="c-photo" maxlength="400" placeholder="${T('or paste a photo link: https://drive.google.com/file/d/...','या फ़ोटो link डालें: https://drive.google.com/file/d/...')}" value="${dataImg(c.photo)?'':esc(c.photo)}" style="margin-top:8px"></div>
   <div><label class="f" for="c-done">${T('Sessions done before ConsultBaat','ConsultBaat से पहले के सेशन')} <small>(${T('added to the count','गिनती में जुड़ेंगे')})</small></label><input class="in" id="c-done" inputmode="numeric" maxlength="6" value="${esc(c.done||'')}"></div>
   <div><label class="f" for="c-order">${T('Order','क्रम')} <small>(${T('smaller first','छोटा नंबर पहले')})</small></label><input class="in" id="c-order" inputmode="numeric" maxlength="3" value="${esc(c.order??'')}"></div>
   <div class="full"><label class="f" for="c-mail">📧 ${T("Expert's Gmail (for Expert login)","Expert का Gmail (Expert login के लिए)")} <small>(${T('they log in with this Gmail and reply only to their own students; their personal number is never shown','इसी Gmail से login करके वे सिर्फ़ अपने छात्रों को जवाब देंगे; उनका या छात्र का निजी नंबर नहीं दिखता')})</small></label><input class="in" id="c-mail" type="email" maxlength="120" placeholder="name@gmail.com" value="${esc(xmailOf(id))}"></div>
   <div style="align-self:end"><label class="ck"><input type="checkbox" id="c-act" ${c.active!==false?'checked':''}> ${T('Show on the app','वेबसाइट पर दिखाएँ')}</label></div>
  </div>
  <div class="err" id="c-err" style="margin-top:10px"></div>
  <div class="acts2"><button class="btn y" data-csave>${T('Save','सेव करें')}</button>${id?`<button class="btn o" data-cdel style="color:var(--red)">${T('Delete','हटाएँ')}</button>`:''}<button class="btn o" data-close>${T('Close','बंद करें')}</button></div>`;
  $('#ed').classList.add('on');$('#ed').scrollTop=0;
}
async function saveCons(btn){
  const v=id=>$('#'+id).value.trim(),err=t=>{$('#c-err').textContent=t},num=id=>+v(id).replace(/\D/g,'')||0;
  const d={name:v('c-name'),title:v('c-title'),fields:cEdit.fields.slice(0,6),exp:v('c-exp').replace(/\D/g,'').slice(0,2),langs:v('c-langs'),city:v('c-city'),
    mode:v('c-mode'),about:v('c-about'),photo:cEdit.up||v('c-photo'),sFee:Math.min(50000,num('c-sfee')),sMin:+v('c-smin')||30,chatRate:Math.min(500,num('c-cr')),videoRate:Math.min(1000,num('c-vr')),...(v('c-fm')===''?{}:{freeMin:Math.min(60,num('c-fm'))}),order:v('c-order')===''?99:num('c-order'),done:num('c-done'),active:$('#c-act').checked,updated:Date.now()};
  if(!d.name)return err(T('Enter a name.','नाम लिखें।'));
  const mail=v('c-mail').toLowerCase(),oldMail=xmailOf(cEdit.id);
  if(mail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))return err(T('Enter a correct Gmail.','सही Gmail लिखें।'));
  const old=(cons||[]).find(x=>x.id===cEdit.id)||{};if(old.liveUntil)d.liveUntil=old.liveUntil;if(old.busyUntil)d.busyUntil=old.busyUntil;if(old.sessN)d.sessN=old.sessN;
  if(!d.fields.length)return err(T('Choose at least one field.','कम से कम एक Field चुनें।'));
  if(d.photo&&!cEdit.up&&!httpsOk(d.photo))return err(T('Photo link must start with https://','फ़ोटो link https:// से शुरू होना चाहिए।'));
  const id=cEdit.id||('c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  btn.disabled=true;btn.textContent=T('Saving…','सेव हो रहा है…');
  try{await withTimeout(db.doc('consultants/'+id).set(d));
    if(oldMail&&oldMail!==mail)await db.doc('experts/'+oldMail).del().catch(()=>{});
    if(mail)await withTimeout(db.doc('experts/'+mail).set({consId:id,name:d.name.slice(0,80),at:Date.now()}));
    loadXmap(true);closeEd();toast(T('Saved ✓','सेव हो गया ✓'))}
  catch(e){btn.disabled=false;btn.textContent=T('Save','सेव करें');err(T('Could not save. Try again.','सेव नहीं हो सका। फिर कोशिश करें।'))}
}
async function delCons(){
  if(!cEdit?.id||!confirm(T('Delete this expert?','यह Consultant हटाएँ?')))return;
  try{await withTimeout(db.doc('consultants/'+cEdit.id).del());closeEd();toast(T('Deleted','हटा दिया'))}catch(e){toast(T('Could not delete','हटाया नहीं जा सका'))}
}

/* ---------- Wallet + मिनट के हिसाब से Live Chat / Video ---------- */
const TOPUPS=[50,100,200,500];
const MIN_MIN=3; // Live शुरू करने के लिए कम से कम इतने मिनट का balance
const mmss=ms=>{ms=Math.max(0,ms);const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
setInterval(()=>{$$('[data-since]').forEach(e=>{e.textContent=mmss(Date.now()-(+e.dataset.since))});$$('[data-left]').forEach(e=>{e.textContent=mmss((+e.dataset.left)-Date.now())+' '+T('left','बाकी')})},1000);
/* छात्र: हर मिनट wallet से पैसा कटे और समय बढ़े (दोनों एक साथ, rules से जाँचा हुआ) */
let buying=false;
// बिल: कौन, किससे, कब, कितने मिनट, कितने रुपये। Chat का text नहीं
async function billBatch(c,ops){
  const b=['bills/'+uid+'_'+c.liveAt,{uid,consId:c.consId||'',cons:String(c.cons||'').slice(0,80),kind:c.liveKind,at:c.liveAt,rate:c.liveRate||0,min:c.paidMin||0,name:meName()},'set'];
  try{return await db.batch([...ops,b])}catch(e){if(e.code!=='permission-denied')throw e;return db.batch(ops)} // नई rules publish होने से पहले
}
async function liveTick(){
  const c=mine.chat;if(!uid||!c||!c.live||buying||mine.wallet===undefined)return;
  const rem=(c.liveAt||0)+(c.paidMin||0)*60000-Date.now();if(rem>8000)return;
  // Expert ने chat खोली ही नहीं तो पहले मिनट के बाद और पैसा न कटे
  if(c.liveKind==='chat'&&(c.paidMin||0)>=1&&Math.max(c.seenE||0,c.seenT||0)<(c.liveAt||0)-15*60000)return endLive('none');
  const r=c.liveRate||0,bal=mine.wallet?.bal||0;buying=true;
  try{
    if(bal>=r){
      await billBatch({...c,paidMin:(c.paidMin||0)+1},[['chats/'+uid,{paidMin:(c.paidMin||0)+1}],['wallet/'+uid,{bal:bal-r,updated:Date.now()}]]);
      if(r&&bal-r<r*2)toast(T('⚠ Less than 2 minutes left in your wallet. Recharge.','⚠ Wallet में 2 मिनट से कम बचा है, Recharge करें'));
    }else if(rem<-20000)await endLive('bal');
    else toast(T('⚠ Balance running out. Recharge.','⚠ Balance ख़त्म हो रहा है, Recharge करें'));
  }catch(e){}finally{buying=false}
}
setInterval(liveTick,4000);
const meName=()=>{const n=String(mine.enq?.name||me?.displayName||T('Student','छात्र')).slice(0,80);return hasContact(n)?T('Student','छात्र'):n};
const meEmail=()=>String(me?.email||'').slice(0,120);
const bookedNow=()=>{const c=mine.chat;return !!(c&&c.open&&c.sessKind==='sess'&&!freeOver(c))};
const consFields=()=>{const c=chat.sel.cons;return c&&!bookedNow()?{cons:String(c.name).slice(0,80),consId:String(c.id).slice(0,40)}:{}};
async function reqLive(kind){
  if(kind==='chat')return selfLive();
  const s=chat.sel;if(!s.cat)return toast(T('First choose "Who are you?"','पहले "आप कौन हैं" चुनें'));
  const cc=(cons||[]).find(x=>x.id===s.cons?.id),r=cc?consRate(cc,kind):rate(s.cat,kind),bal=mine.wallet?.bal||0;
  if(bal<r*MIN_MIN){chat.sel.kind='topup';if(isOpen(mine.chat)||$('#csheet')){chat.sel.amt=Math.max(10,r*MIN_MIN-bal);location.hash='plans'}else drawGate();return toast(T(`You need at least ${MIN_MIN} minutes (${rupee(r*MIN_MIN)}) of balance. Recharge first.`,`कम से कम ${MIN_MIN} मिनट (${rupee(r*MIN_MIN)}) का balance चाहिए। पहले Recharge करें।`))}
  try{
    await withTimeout(db.doc('chats/'+uid).set({liveReq:Date.now(),liveReqKind:kind,cat:s.cat,topic:s.topic||'',name:meName(),...consFields()},true));
    if($('#csheet'))$('#tsendf').innerHTML='';toast(T('Request sent ✓ Time starts when the team joins','टीम को request भेजी ✓ जुड़ते ही समय शुरू होगा'));
  }catch(e){toast(T('Request failed, try again','Request नहीं गई, फिर कोशिश करें'))}
}
async function selfLive(){
  if(!uid)return toast(T('Please login first','पहले Login करें'));
  const c=mine.chat||{},cat=c.cat||chat.sel.cat||'',ec=consById(chat.sel.cons?.id)||consById(c.consId);
  if(ec&&!consLive(ec)&&!humanRecent(c)){drawGate();return toast(T('This expert is offline now','यह expert अभी Offline हैं'))}
  if(!cat&&!ownRate(ec,'chat'))return toast(T('First choose "Who are you?"','पहले "आप कौन हैं" चुनें'));
  const r=consRate(ec,'chat'),bal=mine.wallet?.bal||0;
  if(bal<r*MIN_MIN){chat.sel.kind='topup';drawGate();const p=$('#paybox');p&&p.scrollIntoView({behavior:'smooth'});return toast(T(`Add at least ${rupee(r*MIN_MIN)} (${MIN_MIN} minutes) to your wallet first.`,`पहले wallet में कम से कम ${rupee(r*MIN_MIN)} (${MIN_MIN} मिनट) जोड़ें।`))}
  if(!confirm(T(`Continue chatting at ${rupee(r)}/min? It is paid from your wallet (${rupee(bal)}) each minute. You can stop any time. The chat is deleted for everyone when it ends.`,`${rupee(r)}/मिनट पर Chat जारी रखें? हर मिनट आपके wallet (${rupee(bal)}) से कटेगा। कभी भी रोक सकते हैं। Chat पूरी होते ही सबके पास से हट जाएगी।`)))return;
  // पहला मिनट शुरू होते ही उसी batch में wallet से कटता है (rules यही माँगते हैं)
  await purgePaid(uid,c);
  const now=Date.now(),m={live:true,liveKind:'chat',liveAt:now,liveRate:r,paidMin:1,liveReq:0,cat,...(ec?{cons:String(ec.name).slice(0,80),consId:ec.id}:{})};
  try{await withTimeout(billBatch({...c,...m},[['chats/'+uid,m,'set'],['wallet/'+uid,{bal:bal-r,updated:now}]]));toast(T('Chat continued ✓','Chat जारी ✓'))}
  catch(e){toast(T('Could not start. Try again.','शुरू नहीं हो सका। फिर कोशिश करें।'))}
}
async function bookSess(id){
  if(!uid){location.hash='chat';return toast(T('Please login first','पहले Login करें'))}
  const cc=consById(id),fee=+(cc?.sFee||0),mins=+(cc?.sMin||30),bal=mine.wallet?.bal||0,c=mine.chat||{};
  if(!cc||!fee)return;
  await purgePaid(uid,c);
  if(c.live)return toast(T('End your live chat first','पहले Live chat ख़त्म करें'));
  if(c.open&&c.sessKind==='sess'&&!freeOver(c))return toast(T('You already have a booked session running','आपका एक booked सेशन पहले से चल रहा है'));
  if(c.open&&['paid','plan'].includes(c.sessKind))return toast(T('You already have a session open','आपका एक सेशन पहले से खुला है'));
  if(bal<fee){chat.sel.kind='topup';chat.sel.amt=Math.max(10,fee-bal);location.hash='plans';return toast(T(`Your wallet has ${rupee(bal)}. Add ${rupee(fee-bal)} more to book.`,`Wallet में ${rupee(bal)} है। Book करने के लिए ${rupee(fee-bal)} और जोड़ें।`))}
  if(!confirm(T(`Book a ${mins}-minute session with ${cc.name} for ${rupee(fee)}? It will be paid from your wallet (${rupee(bal)}).`,`${cc.name} के साथ ${mins} मिनट का सेशन ${rupee(fee)} में Book करें? Wallet (${rupee(bal)}) से कटेगा।`)))return;
  const now=Date.now(),nm=meName();
  try{
    await withTimeout(db.batch([['chats/'+uid,{open:true,sessKind:'sess',sessAt:now,sessGo:0,sessFee:fee,sessMin:mins,cons:String(cc.name).slice(0,80),consId:cc.id,name:nm},'set'],['wallet/'+uid,{bal:bal-fee,updated:now}],['book/'+uid+'_'+now,{uid,consId:cc.id,cons:String(cc.name).slice(0,80),fee,min:mins,at:now,name:nm},'set']]));
    chat.sel.cons={id:cc.id,name:cc.name};if($('#csheet'))$('#tsendf').innerHTML='';location.hash='chat';
    await pushMsg(uid,'s',T(`📅 I booked a ${mins}-minute session with ${cc.name} (${rupee(fee)} paid).`,`📅 मैंने ${cc.name} के साथ ${mins} मिनट का सेशन Book किया (${rupee(fee)} paid)।`));
    toast(T('Session booked ✓ You are connected.','सेशन Book ✓ आप जुड़ गए।'));
  }catch(e){toast(T('Could not book. Try again.','Book नहीं हो सका। फिर कोशिश करें।'))}
}
/* लिखी जा रही fee page ताज़ा होने पर न मिटे */
let feeEd=null;
const XSF=['xs-cr','xs-vr','xs-fm','xs-fee','xs-min'];
function xStatDraw(){const e=$('#xstat');if(!e)return;const act=document.activeElement?.id;if(XSF.includes(act)&&!feeEd)return;
  e.innerHTML=xStatHtml();if(feeEd&&$('#xs-fee')){XSF.forEach(i=>{$('#'+i).value=feeEd[i]});$('#xs-fee').closest('details').open=true;if(XSF.includes(act))$('#'+act).focus()}}
document.addEventListener('input',e=>{if(XSF.includes(e.target.id))feeEd=Object.fromEntries(XSF.map(i=>[i,$('#'+i).value]));
  if(e.target.closest?.('#tbody')&&$('[data-sset]')){const n=$('#s-un');if(n)n.hidden=false}});
async function saveXFee(){
  const c=myCons();if(!c)return;const n=(i,m)=>Math.min(m,+String($('#'+i).value).replace(/\D/g,'')||0),v={sFee:n('xs-fee',50000),sMin:+$('#xs-min').value||30},p={chatRate:n('xs-cr',500),videoRate:n('xs-vr',1000),freeMin:n('xs-fm',60)};
  try{await withTimeout(db.doc('consultants/'+c.id).set({...v,...p},true));feeEd=null;toast(T('Saved ✓ Students see your new prices','सेव ✓ छात्रों को आपके नए दाम दिखेंगे'),4000);setTimeout(xStatDraw,50)}catch(e){toast(T('Could not save. Tell the ConsultBaat team.','सेव नहीं हो सका। ConsultBaat टीम को बताएँ।'))}
}
async function cancelReq(){try{await db.doc('chats/'+uid).set({liveReq:0},true);if($('#csheet')){if(mine.chat)mine.chat.liveReq=0;callSheet()}}catch(e){}}
async function endLive(why){
  const c=mine.chat;if(!c?.live)return;
  const m=c.paidMin||0,x=`⏹ ${L(LIVEN[c.liveKind])||'Live'} ${T('ended','ख़त्म')}${why==='bal'?T(' (balance over)',' (balance ख़त्म)'):why==='none'?T(' (the expert did not reply)',' (expert का जवाब नहीं आया)'):''}: ${m} ${T('min','मिनट')} · ${rupee(m*(c.liveRate||0))} ${T('from wallet','wallet से कटे')}`;
  try{await db.doc('chats/'+uid).set({live:false,liveReq:0},true);toast(x,6000);purgePaid(uid,{...c,live:false})}catch(e){}
}
function liveBar(c,w,side){
  if(!c||!c.live)return '';
  const left=w?Math.floor((w.bal||0)/(c.liveRate||1)):0;
  return `<div class="livebar"><b>🔴 ${esc(L(LIVEN[c.liveKind])||'Live')}</b>${c.cons?`<span>👩‍🏫 ${esc(c.cons)}</span>`:''} <span>⏱ <b data-since="${+c.liveAt||Date.now()}">0:00</b></span><span class="nopl">${rupee(c.liveRate)}${T('/min','/मिनट')}</span><span class="nopl">Wallet ${rupee(w?.bal||0)}${c.liveRate?` (~${left} ${T('min','मिनट')})`:''}</span>
   ${side==='s'?`<button class="btn s d" data-lend>⏹ ${T('End','ख़त्म करें')}</button>`:`<button class="btn s d" data-tlend>⏹ ${T('End live','Live ख़त्म करें')}</button>`}</div>`;
}
function walletHtml(){
  if(PLAY)return playReq();
  const s=chat.sel,w=mine.wallet,cat=s.cat,cc=(cons||[]).find(x=>x.id===s.cons?.id),want=s.want;
  return `<div class="panel" style="margin-top:16px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">⏱ ${T('Pay per minute (Live)','मिनट के हिसाब से (Live)')}</h3><span class="wbal">👛 Wallet: <b>${rupee(w?.bal||0)}</b></span></div>
   <p class="note" style="margin-top:10px">${T('Pay only for the time you talk: money is deducted from your wallet every minute. Nothing is deducted before the team joins. You can end any time.','जितनी देर बात, उतना पैसा: हर मिनट wallet से कटेगा। टीम के जुड़ने से पहले कुछ नहीं कटता। कभी भी "ख़त्म करें" दबा सकते हैं।')}</p>
   ${cat?`<div class="opts" style="grid-template-columns:1fr 1fr;margin-top:12px">${['chat','video'].map(k=>`<button type="button" class="opt ${want===k||(k==='video'&&want==='video')?'on':''}" data-lreq="${k}">${L(LIVEN[k])}<small>${rupee(cc?consRate(cc,k):rate(cat,k))} ${T('per minute','प्रति मिनट')}</small></button>`).join('')}</div>`:`<p class="note">${T('Choose "Who are you?" above to see the price.','ऊपर "आप कौन हैं" चुनें, दाम दिखेगा।')}</p>`}
   <label class="f" style="margin-top:14px">💰 ${T('Recharge wallet','Wallet Recharge')}</label>
   <div class="chips">${TOPUPS.map(a=>`<button type="button" class="chip ${s.kind==='topup'&&s.amt===a?'on':''}" data-topup="${a}">+ ${rupee(a)}</button>`).join('')}<button type="button" class="chip ${s.kind==='topup'&&s.amt&&!TOPUPS.includes(s.amt)?'on':''}" data-topup="0">${T('Other amount','दूसरी रक़म')}</button></div></div>`;
}

/* ---------- Chat ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
let recStop=false;
const micOff=()=>{recStop=true;if(rec)try{rec.stop()}catch(e){}};
function speak(b){
  if(rec){micOff();return}
  const i=$('#cin');if(!SR||!i)return;
  recStop=false;let base=i.value?i.value.replace(/\s*$/,' '):'',heard=false,bad=false;
  const live=()=>$('#cin')===i,done=()=>{rec=null;b.classList.remove('on');if(live())i.placeholder=T('Type a message…','संदेश लिखें…')};
  const run=()=>{
    const R=rec=new SR();R.lang=LANG==='hi'?'hi-IN':'en-IN';R.interimResults=true;R.continuous=false;heard=false;
    R.onresult=e=>{if(!live()||recStop==='sent')return;let t='';for(const r of e.results)t+=r[0].transcript;heard=heard||!!t.trim();i.value=(base+t.trimStart()).slice(0,1000);i.dispatchEvent(new Event('input',{bubbles:true}));i.scrollTop=i.scrollHeight};
    R.onerror=e=>{if(e.error==='no-speech'){if(!base)toast(T('Could not hear you, try again','आवाज़ नहीं आई, फिर से बोलें'),3000);return}
      bad=true;if(e.error==='not-allowed'||e.error==='service-not-allowed')toast(T('Please allow microphone','कृपया माइक की अनुमति दें'),3500)};
    R.onend=()=>{if(rec!==R)return;if(heard&&!recStop&&!bad&&live()){base=i.value?i.value.replace(/\s*$/,' '):'';try{run();return}catch(e){}}done()};
    R.start();
  };
  b.classList.add('on');i.placeholder=T('Listening… speak now','सुन रहे हैं… अब बोलिए');
  try{run()}catch(e){done()}
}
const ICO=(p,w=24)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I_MIC='<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',I_UP='<path d="M12 19.5V5M5.5 11.5 12 5l6.5 6.5"/>';
const I_TEL='<path d="M21 16.5v3a2 2 0 0 1-2.2 2A18.5 18.5 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a1.5 1.5 0 0 1 1.5 1.2l.7 3a1.5 1.5 0 0 1-.5 1.5L7.6 10a14.5 14.5 0 0 0 6.4 6.4l1.3-1.6a1.5 1.5 0 0 1 1.5-.5l3 .7a1.5 1.5 0 0 1 1.2 1.5z"/>',I_VID='<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',I_X='<path d="M6 6l12 12M18 6 6 18"/>',I_CAM='<path d="M4 7.5h3l1.5-2.5h7L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z"/><circle cx="12" cy="13" r="3.5"/>',I_MENU='<path d="M4 7h16M4 12h16M4 17h16"/>';
/* ऊपर नाम के पास, WhatsApp की तरह: Call और Video call */
const hdCalls=k=>`<span class="hcs"><button type="button" class="hc" data-${k}="vid">${ICO(I_VID,24)}<span>Video call</span></button><button type="button" class="hc" data-${k}="aud">${ICO(I_TEL,21)}<span>Call</span></button></span>`;
const I_PLUS='<path d="M12 4.5v15M4.5 12h15"/>',I_RS='<circle cx="12" cy="12" r="9.5"/><path d="M8.5 7.5h7M8.5 10.5h7M8.5 7.5h2.2a3 3 0 0 1 0 6H8.5l5 4.5"/>',I_DOC='<path d="M6 2.8h8l4.5 4.5V20a1.3 1.3 0 0 1-1.3 1.3H6.8A1.3 1.3 0 0 1 5.5 20V4A1.3 1.3 0 0 1 6 2.8zM13.5 3v5h5M9 13h6M9 16.5h6"/>',I_TEST='<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 13l2.5 2.5 4.5-5"/>',I_USER='<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',I_LINK='<path d="M9.5 14.5l5-5M11 6.5l1.5-1.5a4.2 4.2 0 0 1 6 6L17 12.5M13 17.5 11.5 19a4.2 4.2 0 0 1-6-6L7 11.5"/>';
/* + दबाने पर खुलने वाले विकल्प (WhatsApp की तरह) */
const P_IC={
 photos:'<rect x="1.5" y="3" width="16" height="13" rx="3" fill="#1b6be0"/><rect x="6" y="7" width="17" height="14" rx="3" fill="#2f7df6" stroke="#fff" stroke-width="1.4"/><circle cx="11" cy="11.6" r="1.5" fill="#fff"/><path d="M8 18.6l4.2-4 2.6 2.2 2.8-3.3 3.6 5.1z" fill="#fff"/>',
 camera:'<path d="M8.6 4h6.8l1.6 2.4h3A2.5 2.5 0 0 1 22.500 8.900v9A2.500 2.500 0 0 1 20 20.400H4a2.500 2.500 0 0 1-2.500-2.500v-9A2.500 2.500 0 0 1 4 6.400h3z" fill="#3d4650"/><circle cx="12" cy="13.200" r="4.400" fill="none" stroke="#fff" stroke-width="1.700"/>',
 doc:'<path d="M6.500 2H14l5.500 5.500V20a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#3f97dc"/><path d="M14 2l5.500 5.500H15a1 1 0 0 1-1-1z" fill="#bfe0f8"/>',
 ppt:'<rect x="2" y="3.500" width="20" height="13.500" rx="2.500" fill="#f0b63f"/><path d="M7 13.500v-3.200M12 13.500V7.200M17 13.500V9" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><path d="M12 17v3M8 21h8" stroke="#c98d17" stroke-width="2" stroke-linecap="round"/>',
 test:'<rect x="3" y="3" width="18" height="19" rx="3" fill="#d9304c"/><path d="M8 13l3 3 5.500-6.500" fill="none" stroke="#fff" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="1.500" width="8" height="4" rx="1.500" fill="#8f1a30"/>',
 pay:'<circle cx="12" cy="12" r="10.500" fill="#3fa796"/><path d="M8.300 7h7.400M8.300 10h7.400M8.300 7h2.500a3 3 0 0 1 0 6H8.300l5 4.500" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>',
 book:'<rect x="2.500" y="4" width="19" height="17.500" rx="3" fill="#e8f0fe"/><path d="M5.500 4h13a3 3 0 0 1 3 3v2.500h-19V7a3 3 0 0 1 3-3z" fill="#1b6be0"/><path d="M7.500 2.500v3.500M16.500 2.500v3.500" stroke="#0d3f8c" stroke-width="2" stroke-linecap="round"/><path d="M8.500 15l2.500 2.500 4.500-5" fill="none" stroke="#1b6be0" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
 enq:'<rect x="4" y="2" width="16" height="20" rx="2.500" fill="#7a5af0"/><path d="M8 7.500h8M8 11.500h8M8 15.500h5" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/>',
 link:'<rect x="1.500" y="5.500" width="14.500" height="13" rx="3.500" fill="#1fa855"/><path d="M17 10.300l5.500-3.300v10L17 13.700z" fill="#1fa855"/>',
 user:'<circle cx="12" cy="12" r="10" fill="none" stroke="#69707a" stroke-width="2"/><circle cx="12" cy="9.500" r="3.500" fill="#69707a"/><path d="M5.500 18.200a7 7 0 0 1 13 0 9 9 0 0 1-13 0z" fill="#69707a"/>',
 wallet:'<path d="M4 5h14a2 2 0 0 1 2 2v1H4z" fill="#8a5a2b"/><rect x="2" y="7" width="20" height="13.500" rx="3" fill="#b9793a"/><circle cx="17.500" cy="13.700" r="1.800" fill="#fff"/>'};
const plusTile=(at,ic,t)=>`<button type="button" ${at}><i><svg viewBox="0 0 24 24" width="31" height="31" aria-hidden="true">${P_IC[ic]}</svg></i>${t}</button>`;
const plusBox=h=>`<div class="sbtns plus" id="plus" hidden><span class="grab"></span>${h}</div>`;
const sendBar=()=>plusBox(plusTile('data-cam="photo"','photos',T('Photos','फ़ोटो'))+plusTile('data-cam="cam"','camera',T('Camera','कैमरा'))+plusTile('data-cam="doc"','doc',T('Document','Document'))+plusTile('data-ppt="open"','ppt','PDF / PPT')+plusTile('data-tt="open"','test',T('Test','टेस्ट'))+plusTile('data-vask="book"','book',T('Book session','सेशन Book'))+plusTile('data-vask="enq"','enq',T('Enquiry','Enquiry'))+plusTile('data-vopt','link','Video link'));
const stuBar=()=>plusBox(plusTile('data-sexp','user','Expert')+plusTile('data-goto="tests"','test',T('Test','टेस्ट'))+plusTile('data-goto="ppt"','ppt',T('Guides','Guide'))+plusTile('data-bks','book',T('Book session','सेशन Book'))+plusTile('data-goto="enquiry"','enq','Enquiry')+plusTile('data-goto="plans"','wallet','Wallet'));
const I_KEY='<rect x="2.5" y="5.500" width="19" height="13" rx="3"/><path d="M6.500 9.500h.01M10.200 9.500h.01M13.800 9.500h.01M17.500 9.500h.01M6.500 12.500h.01M10.200 12.500h.01M13.800 12.500h.01M17.500 12.500h.01M8.500 15.500h7"/>';
/* लिखते ही ₹, camera और mic की जगह "भेजें" आता है (CSS से) */
const chatInput=stu=>`<form class="cin wa${SR?'':' nosr'}" id="cinf"><button type="button" class="wb" data-plus aria-expanded="false" aria-label="${T('More options','और विकल्प')}">${ICO(I_PLUS,26)}</button><div class="wpill"><textarea class="in" id="cin" maxlength="1000" rows="1" placeholder="${T('Type a message…','संदेश लिखें…')}" enterkeyhint="send"></textarea>${stu?'':`<button type="button" class="wdoc" data-ppt="open" aria-label="PDF / PPT">${ICO(I_DOC,23)}</button>`}</div><button type="button" class="wb wq" data-money aria-label="${T('Payment','Payment')}">${ICO(I_RS,25)}</button>${stu?'':`<button type="button" class="wb wq" data-cam="cam" aria-label="Camera">${ICO(I_CAM,25)}</button>`}${SR?`<button type="button" class="btn mic" data-spk aria-label="${T('Speak','बोलें')}" title="${T('Tap and speak','दबाकर बोलें')}">${ICO(I_MIC)}<i></i><i></i><i></i></button>`:''}<button class="btn wsend" type="submit" aria-label="${T('Send','भेजें')}">${ICO(I_UP)}</button></form>`;
/* ₹: छात्र को wallet और दाम, expert / टीम को "Book करने को कहें" */
function moneyTap(){const st=route()==='chat';if(vidOk(st?mine.chat:convChat())){if(st)location.hash='plans';else toast(T('This student already has a paid session running ✓','इस छात्र का paid सेशन चालू है ✓'));return}
  if(st)callSheet();else videoPanel()}
document.addEventListener('click',e=>{if(e.target.closest?.('#plus button'))plusShow(false)},true);
document.addEventListener('focusin',e=>{if(e.target.id==='cin'&&$('#plus')&&!$('#plus').hidden)plusShow(false)});
const cinSync=()=>{const i=$('#cin');i?.form?.classList.toggle('txt',!!i.value.trim())};
function plusShow(on){const p=$('#plus'),b=$('[data-plus]');if(!p)return;p.hidden=!on;if(b){b.innerHTML=ICO(on?I_KEY:I_PLUS,26);b.setAttribute('aria-expanded',on)}const M=$('#msgs');if(on&&M)M.scrollTop=M.scrollHeight}
let payItem=null;
function vChat(){
  const head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#experts">← ${T('Experts','Experts')}</a><h2>💬 ${T('Chat with ConsultBaat','ConsultBaat टीम से Chat')}</h2>`;
  if(!ready)return head+`<p class="lead">${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!db||!uid)return head+'<div id="cexp"></div>'+(configured?loginBox(T((FREE()?'Login to chat. <b>Chat is free.</b>':`Login to chat. <b>Your first ${FM()} minutes are free.</b>`)+' Only you and the ConsultBaat team can see your conversation.',(FREE()?'Chat करने के लिए Login करें। <b>Chat मुफ़्त है।</b>':`Chat करने के लिए Login करें। <b>पहले ${FM()} मिनट मुफ़्त हैं।</b>`)+' आपकी बातचीत सिर्फ़ आप और ConsultBaat टीम देख सकेंगे।')):`<div class="panel empty">${T('The site is not connected to Firebase yet.','वेबसाइट अभी Firebase से जुड़ी नहीं है।')}</div>`)+'</div></div>';
  if(!chat.sel.cat)chat.sel.cat=mine.chat?.cat||guessCat();
  const mr=Math.min(...CATS.map(c=>rate(c[0],'chat')));
  return head+`<p class="lead">${FREE()?T('Talk to an expert. Chat is free.','Expert से बात करें। Chat मुफ़्त है।'):!LVE()?T('Ask here. For a session with an expert, choose one below.','यहाँ सवाल पूछें। Expert से सेशन के लिए नीचे से चुनें।'):T('ConsultBaat AI is free. Each expert shows their own free minutes and price.','ConsultBaat AI मुफ़्त है। हर expert के मुफ़्त मिनट और दाम उनके कार्ड पर लिखे हैं।')}${LVE()?'':' '+soonTag()}</p><div id="chathead"></div>
  <div id="cexp"></div>
  <div id="cfile"></div>
  <div id="cdocs"></div>
  <div id="crate"></div>
  <div id="tsendf"></div>
  <div id="chatwrap" class="chat"><div class="chd sh" id="shead"></div><div class="cbar" id="cbar"></div><div class="msgs" id="msgs"></div><div id="cfoot"></div></div>
  <div id="cgate"></div>
  <p class="note" style="margin-top:12px">${T('Please do not share passwords, OTPs or bank details in chat.','कृपया पासवर्ड, OTP या बैंक की जानकारी Chat में न लिखें।')}</p></div></div>`;
}
/* ---------- Student file: AI या form से details, टीम slot देती है ---------- */
const FMODE={chat:['💬 Chat','💬 Chat'],call:['📞 Phone call','📞 Phone Call'],video:['📹 Video call','📹 Video Call']};
const FTIME=[['Morning (9–12)','सुबह (9–12)'],['Afternoon (12–4)','दोपहर (12–4)'],['Evening (4–8)','शाम (4–8)'],['Any time','कभी भी']];
const fileRows=f=>[[T('Name','नाम'),f.name],[T('Class / qualification','कक्षा / पढ़ाई'),f.cls?L(CLS.find(c=>c[0]===f.cls)||[f.cls,f.cls]):''],[T('Target exam / course','परीक्षा / कोर्स'),f.goal],[T('What they want to do','क्या करना चाहते हैं'),f.want],[T('Career goal','करियर का लक्ष्य'),f.career],[T('What they want in life','ज़िंदगी में क्या चाहते हैं'),f.life],[T('City','शहर'),f.city],
  [T('Main question','मुख्य सवाल'),f.q],[T('Preferred day','पसंद का दिन'),f.day?fmtD(new Date(f.day+'T00:00').getTime()):''],[T('Preferred time','पसंद का समय'),f.time],[T('Talk by','बात का तरीका'),f.mode?L(FMODE[f.mode]):''],
  [T('Phone','फ़ोन'),f.phone],[T('Note','नोट'),f.note]].filter(r=>r[1]);
function drawFile(){
  drawBookCons();
  const E=$('#cfile');if(!E)return;
  if(!uid||mine.intake===undefined){E.innerHTML='';return}
  const f=mine.intake;
  if(chat.fileEd){if(!E.querySelector('#filef'))E.innerHTML=fileForm(f||{});return}
  if(!f){E.innerHTML=`<div class="panel fcard" style="margin-bottom:14px"><div style="flex:1"><b>📋 ${T('Want a session slot?','Session का slot चाहिए?')}</b><div class="m">${T('Share a few details and the team will give you a time.','कुछ details भरें, टीम आपको समय देगी।')}</div></div><button class="btn s y" data-fileed>${T('Fill details','Details भरें')}</button></div>`;return}
  const slot=slotOk(f)?`<div class="slotok">📅 ${T('Your slot','आपका slot')}: <b>${fmtDT(f.slotAt)}</b>${f.slotMode?' · '+L(FMODE[f.slotMode]):''}${f.slotNote?`<div class="m">${esc(f.slotNote)}</div>`:''}</div>`:`<div class="m">⏳ ${T('The team will check your file and give you a slot soon.','टीम आपकी file देखकर जल्द slot देगी।')}</div>`;
  E.innerHTML=`<details class="panel" style="margin-bottom:14px"${route()==='book'&&!slotOk(f)?' open':''}><summary><b>📋 ${T('My file','मेरी File')}</b> ${f.src==='ai'?`<span class="m">· 🤖 ${T('made by AI','AI ने बनाई')}</span>`:''} ${slotOk(f)?'· 📅 '+fmtDT(f.slotAt):''}</summary>
   ${slot}<dl class="fdl">${fileRows(f).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
   <button class="btn s o" data-fileed>✏️ ${T('Edit / add details','Details बदलें / जोड़ें')}</button></details>${matchHtml(f)}`;
}
function drawBookCons(){
  const E=$('#bcons');if(!E)return;
  const all=cons?consActive():[];
  if(!all.length){E.innerHTML='';return}
  const ch=mine.intake?.consId||chat.sel.cons?.id||'';
  const any=`<div class="panel bkc ${ch?'':'on'}"><span class="av">C</span><b>${T('Any expert','कोई भी Expert')}</b><span class="m">${T('ConsultBaat picks the right one','ConsultBaat सही expert चुनेगा')}</span>${ch?'':`<span class="badge b-report">✓ ${T('Selected','चुना')}</span>`}</div>`;
  E.innerHTML=`<div class="shead" style="margin-top:6px"><h2>1. ${T('Choose an expert','Expert चुनें')}</h2><a href="#experts">${T('View all','सभी देखें')}</a></div>
   <div class="hscroll">${any}${all.map(c=>`<div class="panel bkc ${ch===c.id?'on':''}"><a href="#expert/${esc(c.id)}" style="text-decoration:none;color:inherit;display:contents">${avatar(c)}<b>${esc(c.name)}</b></a><span class="m ell">${esc((c.fields||[]).map(FLN).join(', ')||c.title||'')}</span>
    ${ch===c.id?`<span class="badge b-report">✓ ${T('Selected','चुना')}</span>`:`<button class="btn s o" ${uid?`data-fpick="${esc(c.id)}"`:'data-login'}>${T('Choose','चुनें')}</button>`}
    ${+c.sFee>0?`<button class="btn s y" data-book="${esc(c.id)}">📅 ${rupee(+c.sFee)} · ${+c.sMin||30} ${T('min','मिनट')}</button>`:''}</div>`).join('')}</div>
   <div class="shead" style="margin-top:14px"><h2>2. ${T('Day, time & how to talk','दिन, समय और बात का तरीका')}</h2></div>`;
}
function matchCons(f){
  const e=mine.enq||{},txt=[f.goal,f.want,f.career,f.q,mine.chat?.topic,e.need,...(e.ints||[])].join(' ');
  const want=new Set([...(f.fields||[]),...fieldsFromText(txt)]);
  const all=consActive(),hit=c=>(c.fields||[]).filter(x=>want.has(x)).length;
  const score=c=>hit(c)*100+(consLive(c)&&!consBusy(c)?20:0)+((rStat(c.id)?.avg||0)*3)+Math.min(10,sessOf(c)/10);
  const m=all.filter(c=>hit(c)).sort((a,b)=>score(b)-score(a));
  return {list:(m.length?m:all).slice(0,6),matched:!!m.length,want};
}
function matchHtml(f){
  if(!cons||!consActive().length||route()==='book')return '';
  const {list,matched,want}=matchCons(f),ch=f.consId;
  return `<div class="panel" style="margin-bottom:14px"><b>👩‍🏫 ${matched?T('Experts for you','आपके लिए Experts'):T('Our experts','हमारे Experts')}</b>${matched?`<span class="m"> · ${[...want].slice(0,3).map(FLN).map(esc).join(', ')}</span>`:''}
   <p class="m" style="margin:4px 0 10px">${T('Choose who you want to talk to. The team will give you a slot with them.','चुनें आप किससे बात करना चाहते हैं। टीम आपको उन्हीं के साथ slot देगी।')}</p>
   <div class="mlist">${list.map(c=>`<div class="mrow ${ch===c.id?'on':''}">${avatar(c)}<div style="flex:1;min-width:0"><a href="#expert/${esc(c.id)}" style="color:inherit;text-decoration:none"><b>${esc(c.name)}</b></a> ${starTxt(c.id)} ${consStat(c)}<div class="m ell">${esc((c.fields||[]).map(FLN).join(', '))}${c.exp?' · '+esc(c.exp)+' '+T('yrs','साल'):''}</div></div>
    <div class="mact">${ch===c.id?`<span class="badge b-report">✓ ${T('Chosen','चुना')}</span>${LVE()&&consLive(c)?`<button class="btn s ok livebtn" data-cchat="${esc(c.id)}">⚡ ${T('Connect','जुड़ें')}</button>`:''}`:`<button class="btn s ${LVE()&&consLive(c)?'ok livebtn':'o'}" data-fpick="${esc(c.id)}">${LVE()&&consLive(c)?'⚡ '+T('Choose & connect','चुनें और जुड़ें'):T('Choose','चुनें')}</button>`}${+c.sFee>0?`<button class="btn s y" data-book="${esc(c.id)}">📅 ${rupee(+c.sFee)}</button>`:''}</div></div>`).join('')}</div></div>`;
}
async function pickCons(id){
  const c=consById(id);if(!c||!uid)return;
  if(bookedNow()&&mine.chat.consId!==c.id)return toast(T('You have a booked session running. You can change your expert after it ends.','आपका booked सेशन चल रहा है। उसके पूरा होने के बाद expert बदल सकते हैं।'));
  chat.sel.cons={id:c.id,name:c.name};
  try{
    await withTimeout(db.doc('intake/'+uid).set({consId:c.id,consName:String(c.name).slice(0,80),at:mine.intake?.at||Date.now()},true));
    const m=mine.chat;
    if(m)await db.doc('chats/'+uid).set({cons:String(c.name).slice(0,80),consId:c.id},true).catch(()=>{});
    if(m&&(m.open||m.live))await pushMsg(uid,'s',T(`I have chosen ${c.name} as my expert.`,`मैंने ${c.name} को अपना expert चुना है।`)).catch(()=>{});
    toast(T(`${c.name} chosen ✓`,`${c.name} चुने गए ✓`));if(route()==='my')render(true);if(route()==='book'){mine.intake={...(mine.intake||{}),consId:c.id,consName:c.name};drawBookCons()}
    if(LVE()&&consLive(c)&&!(m&&(m.open||m.live))){chat.sel.want='chat';drawChatHead();const g=$('#cgate');g&&g.scrollIntoView({behavior:'smooth',block:'start'})}
  }catch(e){toast(T('Could not save, try again','सेव नहीं हो सका, फिर कोशिश करें'))}
}
function fileForm(f){
  const e=mine.enq||{},v=k=>esc(f[k]??({name:e.name,cls:e.cls,city:e.city,phone:e.phone}[k])??'');
  const today=new Date(Date.now()+330*60000).toISOString().slice(0,10);
  return `<form class="panel" id="filef" style="margin-bottom:14px"><h3 style="margin-top:0">📋 ${T('Details for your session slot','Session slot के लिए details')}</h3>
   <div class="form">
    <div><label class="f" for="fi-name">${T('Name','नाम')} *</label><input class="in" id="fi-name" maxlength="80" value="${v('name')}"></div>
    <div><label class="f" for="fi-cls">${T('Class / qualification','कक्षा / पढ़ाई')} *</label><select class="in" id="fi-cls"><option value="">—</option>${CLS.map(c=>`<option value="${esc(c[0])}" ${(f.cls??e.cls)===c[0]?'selected':''}>${esc(L(c))}</option>`).join('')}</select></div>
    <div class="full"><label class="f" for="fi-want">${T('What do you want to do?','आप क्या करना चाहते हैं?')} *</label><input class="in" id="fi-want" maxlength="200" placeholder="${T('e.g. become a doctor, get a govt job, start a business','जैसे डॉक्टर बनना, सरकारी नौकरी, अपना काम शुरू करना')}" value="${v('want')}"></div>
    <div class="full"><label class="f" for="fi-goal">${T('Target exam / course','कौनसी परीक्षा / कोर्स')}</label><input class="in" id="fi-goal" maxlength="120" placeholder="${T('e.g. SSC CGL, NEET, B.Com, not sure yet','जैसे SSC CGL, NEET, B.Com, अभी तय नहीं')}" value="${v('goal')}"></div>
    <div class="full"><label class="f" for="fi-career">${T('Your career goal (in 3–5 years)','आपका करियर लक्ष्य (3–5 साल में)')}</label><input class="in" id="fi-career" maxlength="200" value="${v('career')}"></div>
    <div class="full"><label class="f" for="fi-life">${T('What do you want in life?','ज़िंदगी में आगे क्या चाहते हैं?')}</label><input class="in" id="fi-life" maxlength="200" placeholder="${T('e.g. stable income, help my family, respect, freedom','जैसे पक्की कमाई, परिवार की मदद, इज़्ज़त, आज़ादी')}" value="${v('life')}"></div>
    <div><label class="f" for="fi-city">${T('City','शहर')}</label><input class="in" id="fi-city" maxlength="60" value="${v('city')}"></div>
    <div><label class="f" for="fi-ph">${T('Phone (optional, for a call)','फ़ोन (ज़रूरी नहीं, Call के लिए)')}</label><input class="in" id="fi-ph" inputmode="numeric" maxlength="10" value="${v('phone')}"></div>
    <div><label class="f" for="fi-day">${T('Preferred day','पसंद का दिन')}</label><input class="in" id="fi-day" type="date" min="${today}" value="${v('day')}"></div>
    <div><label class="f" for="fi-time">${T('Preferred time','पसंद का समय')}</label><select class="in" id="fi-time"><option value="">—</option>${FTIME.map(t=>`<option value="${esc(t[0])}" ${f.time===t[0]?'selected':''}>${esc(L(t))}</option>`).join('')}</select></div>
    <div class="full"><label class="f">${T('Talk by','बात कैसे करें')}</label><div class="chips">${Object.keys(FMODE).map(k=>`<label class="chip"><input type="radio" name="fi-mode" value="${k}" ${f.mode===k?'checked':''}> ${L(FMODE[k])}</label>`).join('')}</div></div>
    <div class="full"><label class="f" for="fi-q">${T('What do you want to ask?','आप क्या पूछना चाहते हैं?')}</label><textarea class="in" id="fi-q" maxlength="600">${v('q')}</textarea></div>
   </div><div class="err" id="fi-err" style="margin-top:8px"></div>
   <div class="acts2"><button class="btn y" type="submit">${T('Save my file','File सेव करें')}</button><button class="btn o" type="button" data-filecancel>${T('Cancel','रद्द करें')}</button></div></form>`;
}
async function saveFile(){
  const v=id=>($('#'+id)?.value||'').trim(),err=t=>{$('#fi-err').textContent=t};
  const ph=v('fi-ph').replace(/\D/g,'');
  const d={name:v('fi-name').slice(0,80),cls:v('fi-cls').slice(0,40),goal:v('fi-goal').slice(0,120),want:v('fi-want').slice(0,200),career:v('fi-career').slice(0,200),life:v('fi-life').slice(0,200),city:v('fi-city').slice(0,60),phone:ph,day:v('fi-day').slice(0,10),time:v('fi-time').slice(0,40),
    mode:($('input[name=fi-mode]:checked')?.value)||'',q:v('fi-q').slice(0,600),src:'form',at:mine.intake?.slotAt&&new Date(mine.intake.slotAt)<new Date()?Date.now():mine.intake?.at||Date.now()};
  if(!mine.intake?.consId&&chat.sel.cons){d.consId=chat.sel.cons.id;d.consName=String(chat.sel.cons.name).slice(0,80)}
  if(!d.name||!d.cls||!d.want)return err(T('Please fill name, class and what you want to do.','नाम, कक्षा और "क्या करना चाहते हैं" भरें।'));
  if(ph&&!/^[6-9]\d{9}$/.test(ph))return err(T('Phone must be 10 digits.','फ़ोन 10 अंकों का होना चाहिए।'));
  try{await withTimeout(db.doc('intake/'+uid).set(d,true));chat.fileEd=false;toast(T('File saved ✓ The team will give you a slot','File सेव ✓ टीम आपको slot देगी'));drawFile()}
  catch(e){err(T('Could not save, try again.','सेव नहीं हो सका, फिर कोशिश करें।'))}
}
function drawChatHead(){
  drawCexp();
  const H=$('#chathead');if(!H)return;
  const r=mine.rep||{},c=mine.chat||{},b=[];
  if(isOpen(c))b.push(`<span class="badge b-report">🟢 ${T('Session open','सेशन चालू')} · ${esc(L(SESSN[c.sessKind])||'')}${((c.sessKind==='free'&&freeTimed(c))||(c.sessKind==='sess'&&c.sessGo))&&!c.live?` · ⏳ <b id="freecd">${freeLeftTxt(c)}</b> ${T('left','बाकी')}`:''}</span>`);
  if(freeOver(c)&&!c.live)b.push(`<span class="badge" style="background:#fdecea">⌛ ${c.sessKind==='sess'?T('Session time over','सेशन का समय पूरा'):T('Free minutes over','मुफ़्त मिनट पूरे')}</span>`);
  const cc=consById(c.consId);
  if(isOpen(c)&&!c.live)b.push(consLive(cc)?`<span class="badge" style="background:#e5f4ea"><span class="onl on">● ${esc(cc.name)} ${T('is live','Live हैं')}</span></span>`:`<span class="badge" style="background:var(--soft)">${onlineTag()}</span>`);
  if(mine.wallet!==undefined&&(c.live||freeOver(c)||(c.freeUsed&&!isOpen(c))))b.push(`<a class="badge wbadge" href="#plans">👛 ${rupee(mine.wallet?.bal||0)}</a>`);
  if(chat.sel.cons&&!isOpen(c)&&!c.live)b.push(`<span class="badge" style="background:var(--soft)">👩‍🏫 ${esc(chat.sel.cons.name)} <button class="lg xs" data-uncons aria-label="${T('Remove','हटाएँ')}">×</button></span>`);
  if(httpsOk(r.meet))b.push(`<a class="btn s y" href="${esc(r.meet)}" target="_blank" rel="noopener noreferrer">📹 ${T('Join video call','Video Call join करें')}</a>`);
  if(site.phone)b.push(`<a class="btn s d" href="tel:+91${esc(digits(site.phone))}">📞 ${T('Call ConsultBaat','ConsultBaat को Call करें')}</a>`);
  if(vidOk(c))b.push(`<button class="btn s o" data-quick="call">📞 ${T('Request a call-back','मुझे Call-back चाहिए')}</button>`);
  b.push(notifyBtn());
  const aiNote=aiUsed()>=AI_SESS_MAX&&!mine.enq?`<div class="note" style="margin:0 0 12px">✅ ${T('Thank you! Our expert will contact you soon.','धन्यवाद! हमारा expert जल्द संपर्क करेगा।')}<br><a class="btn s y" href="#enquiry" style="margin-top:8px">📝 ${T('Fill the Enquiry form','Enquiry form भरें')}</a></div>`:isOpen(c)&&!c.live&&!aiQuiet(c)&&site.aiOn?(aiFor(c)&&aiUsed()<AI_SESS_MAX?c.consId?`<p class="note" style="margin:0 0 12px">👩‍🏫 ${T(`This chat is with <b>${esc(c.cons)}</b>: they can see your messages and will reply here. Until they come online, ConsultBaat AI will help, and its report also goes to them. AI can make mistakes.`,`यह chat <b>${esc(c.cons)}</b> के पास है: वे आपके संदेश देख सकते हैं और यहीं जवाब देंगे। उनके online आने तक ConsultBaat AI मदद करेगा, और उसकी report भी उन्हें मिलेगी। AI से ग़लती हो सकती है।`)}</p>`:`<p class="note" style="margin:0 0 12px">🤖 ${T('Our team is offline right now, so <b>ConsultBaat AI</b> will answer and ask a few details to make your file. The team will then give you a session slot. AI can make mistakes; check important things with the team.','अभी टीम offline है, इसलिए <b>ConsultBaat AI</b> जवाब देगा और आपकी file बनाने के लिए कुछ details पूछेगा। फिर टीम आपको session का slot देगी। AI से ग़लती हो सकती है; ज़रूरी बातें टीम से पक्की करें।')}</p>`:`<p class="note" style="margin:0 0 12px">⏳ ${T('Our team is offline right now and will reply as soon as possible.','अभी टीम offline है, जल्द से जल्द जवाब देगी।')}</p>`):'';
  H.innerHTML=liveBar(c,mine.wallet,'s')+`<div class="acts2" style="margin-bottom:12px">${b.join('')}</div>${bookCard(c)}${aiNote}${r.sessionAt?`<p class="note" style="margin:0 0 12px">📅 ${T('Your session','आपका सेशन')}: <b>${fmtDT(r.sessionAt)}</b>${httpsOk(r.meet)?T(' · press "Join video call" on time.',' · समय पर "Video Call join करें" दबाएँ।'):''}</p>`:''}`;
  drawGate();
}
/* Booked session की जानकारी: समय, meeting link (सिर्फ़ pay करने वाले छात्र को), App में video */
const myBook=c=>(mine.books||[]).find(x=>x.at===c?.sessAt&&x.consId===c?.consId);
const okMeet=u=>/^https:\/\/([a-z0-9-]+\.)*(zoom\.us|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com)\/\S*$/.test(String(u||''));
function bookCard(c){
  if(c?.sessKind!=='sess'||!isOpen(c))return '';
  const bk=myBook(c)||{};
  return `<div class="panel bookcard" style="margin-bottom:12px"><b>📅 ${T('Your booked session','आपका booked सेशन')}: ${esc(c.cons||'')} · ${+c.sessMin||30} ${T('min','मिनट')} · ${rupee(+c.sessFee||0)} ${T('paid','paid')} ✓</b>
   <div class="m" style="margin-top:4px">${c.sessGo?`🟢 ${T('Session running','सेशन चल रहा है')}`:bk.slotAt?`🕒 ${T('Session time','सेशन का समय')}: <b>${fmtDT(bk.slotAt)}</b>`:`⏳ ${T('Your expert will fix the time here. You can chat with them below.','आपका expert यहीं समय तय करेगा। नीचे उनसे बात कर सकते हैं।')}`}</div>
   ${bk.note?`<div class="m">📝 ${esc(bk.note)}</div>`:''}
   <div class="acts2" style="margin-top:8px"><button class="btn s ok" data-vcall>📹 ${T('Video call in app','App में Video call')}</button>${okMeet(bk.link)?`<a class="btn s y" href="${esc(bk.link)}" target="_blank" rel="noopener noreferrer">🔗 ${T('Join meeting','Meeting join करें')} (${esc(new URL(bk.link).hostname.replace(/^www\./,''))})</a>`:''}</div></div>`;
}
/* Chat बंद हो तो: पहली मुफ़्त Chat शुरू करें, या Wallet से Live / पूरा सेशन लें */
const topItem=()=>({kind:'topup',label:'Wallet Top-up',amt:chat.sel.amt});
const mkItem=()=>{const s=chat.sel;return {kind:s.kind,cat:s.cat,topic:s.topic,label:(s.kind==='video'?'Video Call':'Chat')+' · '+L((CATS.find(c=>c[0]===s.cat)||[0,0,''])[2]),amt:price(s.cat,s.kind)}};
/* फ़ोन पर सेशन चालू हो तो chat पूरी स्क्रीन; ← से बाक़ी विकल्प */
const isAiChat=c=>!c.consId&&!c.live&&site.aiOn&&!aiQuiet(c)&&aiUsed()<AI_SESS_MAX;
function drawSHead(open){
  const W=$('#chatwrap'),H=$('#shead'),c=mine.chat||{};if(!W||!H)return;
  W.classList.toggle('full',open&&!chat.mini);if(!open){H.innerHTML='';return}
  const cc=consById(c.consId),ai=isAiChat(c);W.classList.toggle('aichat',ai);
  H.innerHTML=chat.mini?`<button class="btn s y" data-sfull style="width:100%">⤢ ${T('Open full-screen chat','Chat पूरी स्क्रीन में खोलें')}</button>`:`<button class="x" data-smini aria-label="${T('Back','वापस')}">←</button><div class="cn"><b>${ai?'🤖 ConsultBaat AI':esc(cc?.name||T('ConsultBaat team','ConsultBaat टीम'))}</b><div class="m">${ai?`<span class="onl on">● ${T('Always on','हमेशा चालू')}</span>`:cc&&consLive(cc)?`<span class="onl on">● ${T('Online now','अभी Online')}</span>`:onlineTag()}</div></div>${ai?'':hdCalls('svideo')}<button type="button" class="hc" data-smini>${ICO(I_MENU,22)}<span>${T('Options','विकल्प')}</span></button>${c.live?`<div class="hrow">${liveBar(c,mine.wallet,'s')}</div>`:''}`;
}
/* Paid मोड: AI / दूसरे expert की मुफ़्त chat चालू हो और नया expert चुना हो तो उसी expert का नया सेशन शुरू हो */
const wantNew=c=>!FREE()&&c.sessKind==='free'&&!!chat.sel.cons&&chat.sel.cons.id!==(c.consId||'')&&(!c.consId||freeOver(c));
function drawGate(){
  const F=$('#cfoot'),G=$('#cgate');if(!F||!G)return;
  const c=mine.chat||{},open=!!(c.live||(isOpen(c)&&!wantNew(c))),st=open?'open'+(freeOver(c)?'f':''):'closed'+(freeOver(c)?'f':'');
  if(F.dataset.gs!==st||F.dataset.lg!==LANG){F.dataset.gs=st;F.dataset.lg=LANG;
    F.innerHTML=open?chatInput(1)+stuBar():`<div class="lockline">🔒 ${FREE()&&c.freeUsed&&!open?T('This chat has ended. Start a new free chat below.','यह Chat पूरी हुई। नीचे से नई मुफ़्त Chat शुरू करें।'):freeOver(c)?LVE()?T("Your free minutes are over. Continue below with live chat at your expert's rate.",'आपके मुफ़्त मिनट पूरे हुए। आगे बात करने के लिए नीचे से अपने expert के दाम पर Live Chat लें।'):T('Your free minutes are over. Request a session below.','आपके मुफ़्त मिनट पूरे हुए। नीचे से सेशन माँगें।'):c.freeUsed?T('This session has ended. Start a new one below to keep talking.','यह सेशन पूरा हो गया है। आगे बात करने के लिए नीचे से नया सेशन लें।'):(c.freeUsed?T('This chat has ended. Start a new free chat below.','यह Chat पूरी हुई। नीचे से नई मुफ़्त Chat शुरू करें।'):T('Choose two things below and start your free chat.','नीचे दो बातें चुनें और अपनी मुफ़्त Chat शुरू करें।'))}${c.freeUsed?`<div class="acts2" style="justify-content:center;margin-top:10px"><button class="btn s y" data-bks>📅 ${c.sessKind==='sess'?T('Book the next session','अगला सेशन Book करें'):T('Book a session','सेशन Book करें')}</button><button class="btn s o" data-goto="enquiry">📋 ${T('Enquiry form','Enquiry form')}</button></div>`:''}</div>`;
    const I=$('#cin');if(I&&chat.draft){I.value=chat.draft;chat.draft='';cinSync();I.focus()}}
  drawSHead(open);
  const s=chat.sel;
  G.innerHTML=c.live?'':open?(LVE()&&!PLAY&&c.freeUsed&&c.sessKind!=='free'?`<details class="panel" style="margin-top:16px"><summary><b>👛 Wallet: ${rupee(mine.wallet?.bal||0)}</b> · ${T('Recharge / Live chat','Recharge / Live Chat')}</summary>${walletHtml()}<div id="paybox">${s.kind==='topup'&&s.amt?payBox(payItem=topItem()):''}</div></details>`:''):gateHtml(c);
  const W=$('#chatwrap');if(W)W.hidden=!open&&!c.freeUsed&&!c.liveReq&&!(chat.msgs&&chat.msgs.length);
}
function selHtml(showPrice){
  const s=chat.sel;
  return `<label class="f" style="margin-top:12px">${T('Who are you?','आप कौन हैं?')}</label><div class="opts">${CATS.map(([k,i,t])=>`<button type="button" class="opt ${s.cat===k?'on':''}" data-gcat="${k}">${i} ${L(t)}${showPrice&&!FREE()?`<small>Live: Chat ${rupee(rate(k,'chat'))}${T('/min','/मिनट')} · Video ${rupee(rate(k,'video'))}${T('/min','/मिनट')}<br>${T('Full session','पूरा सेशन')}: Chat ${rupee(price(k,'chat'))} · Video ${rupee(price(k,'video'))}</small>`:''}</button>`).join('')}</div>
   <label class="f" style="margin-top:14px">${T('What do you want to talk about?','किस बारे में बात करनी है?')}</label><div class="chips">${TOPICS.map(t=>`<button type="button" class="chip ${s.topic===t[0]?'on':''}" data-gtopic="${esc(t[0])}">${esc(L(t))}</button>`).join('')}</div>`;
}
function gateHtml(c){
  const s=chat.sel,p=mine.pay;
  const pc=consById(s.cons?.id)||(site.aiOn&&!c.consId?null:consById(c.consId)),fm=consFree(pc);
  if(!LVE()&&pc&&!FREE()&&!c.liveReq&&!subActive(mine.sub))return soonBox(pc);
  if(canFree(pc)&&!(c.liveReq&&!FREE())&&!(PLAY&&pc&&!consLive(pc)&&!FREE())){
    if(!FREE()&&pc&&!consLive(pc))return offBox(pc);
    const un=FREE()||(!pc&&aiFree());
    return `<div class="panel" style="margin-top:16px"><h3>🎁 ${un?T('Chat for free','मुफ़्त Chat करें'):T(`First ${fm} minutes free`,`पहले ${fm} मिनट मुफ़्त`)}</h3>${pc?`<p class="m">👩‍🏫 ${T('With','के साथ')}: <b>${esc(pc.name)}</b></p>`:''}${FREE()||pc||un?`<p class="m">${pc?T('Your message goes straight to this expert. If they are online, you get the reply right away.','आपका संदेश सीधे इसी expert के पास जाएगा। Online हुए तो जवाब तुरंत मिलेगा।'):T('Talk to the ConsultBaat team. To talk to one expert, choose them above.','ConsultBaat टीम से बात करें। किसी एक expert से बात करनी हो तो ऊपर से चुनें।')}</p>`:selHtml(false)}
   <button class="btn y" style="margin-top:16px" data-gfree>${un?T('Start free chat →','मुफ़्त Chat शुरू करें →'):T(`Start ${fm} min free chat →`,`${fm} मिनट की मुफ़्त Chat शुरू करें →`)}</button>
   ${un||PLAY||!LVE()?'':`<p class="note" style="margin-top:12px">${T(`After that ${pc?rupee(consRate(pc,'chat'))+'/min from your wallet':'your expert\'s per-minute rate'}, only if you choose to continue. Nothing is deducted by itself.`,`उसके बाद ${pc?rupee(consRate(pc,'chat'))+'/मिनट Wallet से':'expert का प्रति मिनट दाम'}, और वह भी तभी जब आप आगे बढ़ें। अपने-आप कुछ नहीं कटेगा।`)}</p>`}</div>`}
  if(c.liveReq&&!c.live)return `<div class="panel" style="margin-top:16px;text-align:center"><div style="font-size:36px">⏳</div><h3>${esc(L(LIVEN[c.liveReqKind])||'Live')} ${T('request sent','की request भेजी गई')}</h3>${c.cons?`<p>👩‍🏫 ${esc(c.cons)}</p>`:''}<p>${T('Time starts when the team joins.','टीम के जुड़ते ही समय शुरू होगा।')} <b>${T('Nothing has been deducted yet.','अभी कोई पैसा नहीं कटा।')}</b></p><p class="m">👛 Wallet: ${rupee(mine.wallet?.bal||0)}</p><button class="btn o" data-lcancel>${T('Cancel request','Request रद्द करें')}</button></div>`;
  if(PLAY&&!subActive(mine.sub))return playReq();
  if(!LVE()&&!subActive(mine.sub))return soonBox(pc);
  let h='';
  if(subActive(mine.sub))h+=`<div class="panel" style="margin-top:16px;border:2px solid var(--ok)"><b style="color:var(--ok)">✅ ${T('Your plan is active','आपका Plan चालू है')} (${esc(mine.sub.plan)}, ${T('till','तक')} ${fmtD(mine.sub.until)})</b><br><button class="btn y" style="margin-top:10px" data-gplan>${T('Start a new chat session with your plan →','Plan से नया Chat सेशन शुरू करें →')}</button></div>`;
  const pend=p&&p.status!=='rejected';
  const lc=consById(s.cons?.id);
  {const cat=c.cat||s.cat,ec=lc||consById(c.consId),on=ec&&(consLive(ec)||(humanRecent(c)&&ec.id===c.consId));
   if(ec&&!on&&!FREE())h+=offBox(ec);
   if((cat||ownRate(ec,'chat'))&&!FREE()&&on)h+=`<div class="panel livep" style="margin-top:16px"><b>⏱ ${T('Keep chatting','Chat जारी रखें')}${ec?' '+T('with','के साथ')+' '+esc(ec.name):''}: ${rupee(consRate(ec,'chat'))}${T('/min','/मिनट')}</b><p class="m" style="margin:4px 0 10px">${T('Paid from your wallet each minute. Stop any time.','हर मिनट wallet से कटेगा। कभी भी रोक सकते हैं।')}</p><button class="btn ok" data-gcont>⏱ ${T('Continue chat','Chat जारी रखें')} →</button></div>`;
   if(ec&&+ec.sFee>0&&!FREE())h+=`<div class="panel" style="margin-top:16px"><b>📅 ${T('Book a full session with','पूरा सेशन Book करें:')} ${esc(ec.name)}</b><p class="m" style="margin:4px 0 10px">${rupee(+ec.sFee)} · ${+ec.sMin||30} ${T('minutes, paid once from your wallet','मिनट, wallet से एक बार')}</p><button class="btn y" data-book="${esc(ec.id)}">${T('Book & pay','Book करें और pay करें')} ${rupee(+ec.sFee)}</button></div>`;}
  if(consLive(lc)&&!FREE()&&!humanRecent(c)&&!ownRate(lc,'chat')&&!(c.cat||s.cat))h+=`<div class="panel livep" style="margin-top:16px"><b>⚡ ${esc(lc.name)} ${T('is live now','अभी Live हैं')}</b><p class="m" style="margin:4px 0 10px">${T('Connect directly: live chat at','सीधे जुड़ें: Live Chat')} ${rupee(consRate(lc,'chat'))}${T('/min from your wallet.','/मिनट, Wallet से।')}</p><button class="btn ok livebtn" data-lreq="chat">⚡ ${T('Connect now','अभी जुड़ें')}</button> <button class="btn o" data-lreq="video">📹 ${T('Video','Video')}</button></div>`;
  h+=`<div class="panel" style="margin-top:16px"><h3 style="margin:0">${T('How would you like to continue?','आगे बात कैसे करें?')}</h3>${s.cons?`<p class="m" style="margin:6px 0 0">👩‍🏫 ${T('With','के साथ')}: <b>${esc(s.cons.name)}</b></p>`:''}${selHtml(true)}</div>`;
  if(pend)return h+`<div class="note" style="margin-top:16px">⏳ ${T('Your payment is being checked','आपका payment जाँच में है')}: <b>${esc(p.plan)}</b> · ${rupee(p.amt)} · UTR ${esc(p.utr)}. ${T('A message will arrive here once the team verifies it.','टीम verify करते ही यहाँ संदेश आएगा।')}</div>`;
  h+=walletHtml();
  if(p&&p.status==='rejected')h+=`<div class="note" style="margin-top:16px;border-left:4px solid var(--red)">❌ ${T('Your last payment (UTR '+esc(p.utr)+') could not be verified. Send it again with the correct transaction ID.','आपका पिछला payment (UTR '+esc(p.utr)+') verify नहीं हो सका। सही Transaction ID के साथ फिर भेजें।')}</div>`;
  const k=s.kind;
  h+=`<div class="panel" style="margin-top:16px"><h3>📦 ${T('Or a full session at one price','या पूरा सेशन एक दाम में')}</h3>
   <div class="opts" style="grid-template-columns:1fr 1fr">${['chat','video'].map(x=>`<button type="button" class="opt ${k===x?'on':''}" data-gkind="${x}">${L(KINDN[x])}<small>${s.cat?rupee(price(s.cat,x))+' '+T('per session','प्रति सेशन'):T('choose above first','पहले ऊपर चुनें')}</small></button>`).join('')}</div>
   ${k==='chat'||k==='video'?(s.cat&&s.topic?'':`<p class="note" style="margin-top:14px">${T('Choose "Who are you?" and "What about?" above.','ऊपर "आप कौन हैं" और "किस बारे में" चुनें।')}</p>`):''}</div>
   <div id="paybox">${k==='topup'&&s.amt?payBox(payItem=topItem()):s.cat&&s.topic&&(k==='chat'||k==='video')?payBox(payItem=mkItem()):''}</div>`;
  return h;
}
function offBox(c){return `<div class="panel" style="margin-top:16px;text-align:center"><div style="font-size:34px">🌙</div><h3>${esc(c.name)} ${T('is offline now','अभी Offline हैं')}</h3><p class="m">${T('Your minutes start only when the expert is online, so nothing is wasted. Come back when you see the green "Online", or book a time.','Expert online हों तभी आपके मिनट शुरू होते हैं, ताकि कुछ बेकार न जाए। हरा "Online" दिखे तब आएँ, या समय book करें।')}</p>
  <div class="acts2" style="justify-content:center">${site.aiOn?`<button class="btn y" data-aigo>🤖 ${T('Ask ConsultBaat AI (free)','ConsultBaat AI से पूछें (मुफ़्त)')}</button>`:''}<a class="btn o" href="#book">📅 ${T('Choose a time','समय चुनें')}</a></div></div>`}
function pickTopup(a){
  if(!a){a=+String(prompt(T('How many rupees to add? (minimum ₹10)','कितने रुपये जोड़ने हैं? (कम से कम ₹10)'))||'').replace(/\D/g,'');if(!a||a<10)return toast(T('Minimum ₹10','कम से कम ₹10'))}
  chat.sel.kind='topup';chat.sel.amt=a;
  if(route()==='plans')render(true);else drawGate();
  const p=$('#paybox');p&&p.scrollIntoView({behavior:'smooth',block:'start'});
}
/* "ConsultBaat AI" दबाते ही chat खुले: कोई form नहीं, AI ख़ुद पूछ लेगा */
let aiStarting=false;
async function tryAi(){
  if(!chat.ai||aiStarting||!uid||!mine.chatOk||route()!=='chat'||!$('#cfoot'))return;
  chat.ai=false;const c=mine.chat||{},go=t=>{drawChatHead();drawGate();drawMsgs('s');$('#cin')?.focus();if(t)toast(t,3500)};
  if(!site.aiOn)return go(T('ConsultBaat AI is off right now. The team will answer.','ConsultBaat AI अभी बंद है। टीम जवाब देगी।'));
  if(isOpen(c)||c.live)return go(c.live||aiQuiet(c)?T('An expert is in your chat now and will answer here.','अभी expert आपकी chat में हैं, वही यहाँ जवाब देंगे।'):aiUsed()>=AI_SESS_MAX?T('Your AI chat is complete. Now choose an expert from Options.','AI से आपकी बातचीत पूरी हुई। अब "विकल्प" से expert चुनें।'):'');
  aiStarting=true;const m={open:true,sessKind:'free',freeUsed:true,sessAt:Date.now(),cat:c.cat||guessCat(),topic:c.topic||'Just general guidance',name:meName(),cons:'',consId:''};
  try{await withTimeout(db.doc('chats/'+uid).set(m,true));mine.chat={...(mine.chat||{}),...m};go('')}
  catch(e){console.warn('AI chat',e);toast(T('Could not start the chat, try again','Chat शुरू नहीं हो सकी, फिर कोशिश करें'))}
  finally{aiStarting=false}
}
async function startSess(kind){
  const s=chat.sel,fr=kind==='free'&&(FREE()||aiFree()||!!s.cons),pc=kind==='free'&&!FREE()?consById(s.cons?.id||''):null;if(pc&&!consLive(pc))return drawGate();await purgePaid(uid,mine.chat);if(!fr&&(!s.cat||!s.topic))return toast(T('First choose "Who are you?" and "What about?"','पहले "आप कौन हैं" और "किस बारे में" चुनें'));
  const now=Date.now(),m={open:true,sessKind:kind,sessAt:now,cat:s.cat||'',topic:s.topic||'Just general guidance',name:meName(),...(fr?{cons:'',consId:''}:{}),...consFields(),...(pc?{freeM:consFree(pc),freeCid:pc.id,freeC:[...(mine.chat?.freeC||[]),pc.id]}:{})};
  if(kind==='free')m.freeUsed=true;
  try{
    await withTimeout(db.doc('chats/'+uid).set(m,true));
    if(mine.chat)Object.assign(mine.chat,m);else mine.chat=m;drawChatHead();
    const who=L((CATS.find(c=>c[0]===s.cat)||[0,0,''])[2]),tp=topicN(s.topic||'');
    await pushMsg(uid,'s',(fr&&(!s.cat||!s.topic)?T('Hello! I need guidance.','नमस्ते! मुझे मार्गदर्शन चाहिए।'):T(`Hello! I am: ${who}. I want to talk about "${tp}".`,`नमस्ते! मैं ${who} हूँ। मुझे "${tp}" के बारे में बात करनी है।`))+(s.cons?T(` I would like to talk to ${s.cons.name}.`,` मैं ${s.cons.name} से बात करना चाहता/चाहती हूँ।`):''));
    toast(kind==='free'?(FREE()||!pc?T('🎁 Free chat started ✓','🎁 मुफ़्त Chat शुरू ✓'):T(`🎁 ${consFree(pc)} min free chat started ✓`,`🎁 ${consFree(pc)} मिनट की मुफ़्त Chat शुरू ✓`)):T('Session started ✓','सेशन शुरू ✓'));
    maybeAI().then(a=>autoHelp([mine.intake?.goal,mine.intake?.q].filter(Boolean).join(' '),a));
  }catch(e){toast(T('Could not start the session, try again','सेशन शुरू नहीं हो सका, फिर कोशिश करें'))}
}
function startChat(){
  drawChatHead();drawFile();
  if(!db||!uid||!$('#msgs'))return;
  if(!chat.unsub)chat.unsub=db.collection('chats/'+uid+'/msgs').last('at',300,q=>{chat.msgs=pMix('s',q.docs.map(d=>d.data()));paidSync('s');tkOpenFull();drawMsgs('s');drawDocs();drawRate();{const n=aiUsed()>=AI_SESS_MAX;if(n!==chat.aiDone){chat.aiDone=n;drawChatHead()}}drawGate();repTimer();if(!document.hidden)markSeen()},()=>{chat.msgs=[];drawMsgs('s')});
  else drawMsgs('s');
  markSeen();setTimeout(()=>loadTests().catch(()=>{}),600);if(chat.ai)tryAi();if(chat.call){chat.call=false;chat.sel.want='';if(!vidOk(mine.chat))callSheet()}
  if(chat.sel.want){const g=$('#cgate');g&&setTimeout(()=>g.scrollIntoView({behavior:'smooth',block:'start'}),300)}
}
/* chat छोड़ते समय: report बाक़ी हो तो पहले वह बने, फिर संदेश सुनना बंद */
function leaveChat(){
  if(chat.leaving)return;if(!chat.unsub||!autoDue()||repTried.has(repKey())&&!repNow)return stopChat();
  chat.leaving=true;(async()=>{for(let i=0;i<60&&aiBusy;i++)await new Promise(r=>setTimeout(r,500));await autoRep()})().catch(()=>{}).finally(()=>{chat.leaving=false;if(route()!=='chat')stopChat();else drawMsgs('s')});
}
function stopChat(){pStop('s');clearTimeout(repT);chat.unsub&&chat.unsub();chat.unsub=null;chat.msgs=null}
function markSeen(){const c=mine.chat;if(uid&&c&&c.lastBy==='t'&&(c.lastAt||0)>(c.seenS||0)){c.seenS=Date.now();nav();db.doc('chats/'+uid).set({seenS:c.seenS},true).catch(()=>{})}}
function whoLbl(m,my,side){
  if(m.by==='ai')return `<b class="who2">🤖 ConsultBaat AI</b>`;
  if(my)return '';
  if(m.by==='e'){const n=side==='s'?mine.chat?.cons:((team.inbox||[]).find(x=>x.id===team.cid)||{}).cons;return `<b class="who2">👩‍🏫 ${esc(n||T('Expert','Expert'))}</b>`}
  if(m.by==='t'&&side!=='t')return `<b class="who2">${T('ConsultBaat team','ConsultBaat टीम')}</b>`;
  if(m.by==='s'&&side==='e')return `<b class="who2">${T('Student','छात्र')}</b>`;
  return '';
}
/* ---------- Chat: ऊपर experts + AI; पुरानी Chat छिपी; "मेरे लिए हटाएँ" ---------- */
const delKey=()=>'pDel_'+uid;
const chatDelAt=()=>+(localStorage.getItem(delKey())||0);
const chatActive=c=>!!c&&(isOpen(c)||c.live||c.liveReq);
function drawCexp(){
  const E=$('#cexp');if(!E)return;
  const all=cons?consActive():[],sel=chat.sel.cons?.id||mine.chat?.consId||'';
  E.innerHTML=`${site.aiOn&&!isOpen(mine.chat)&&!mine.chat?.live?`<button class="aicard" data-aigo><span>🤖</span><div><b>${T('Chat with ConsultBaat AI now','ConsultBaat AI से अभी बात करें')}</b><small>${T('No form · answers right away · free','कोई form नहीं · तुरंत जवाब · मुफ़्त')}</small></div></button>`:''}<div class="hscroll cxs">
   <button class="cx ai" data-aigo><span class="av">🤖</span><b>ConsultBaat AI</b><small>${site.aiOn?`<span class="onl on">● ${T('Always on','हमेशा चालू')}</span>`:`<span class="onl">${T('Off','बंद')}</span>`}</small></button>
   <button class="cx ${!sel?'on':''}" data-cchat=""><span class="av">C</span><b>${T('ConsultBaat team','ConsultBaat टीम')}</b><small>${teamOnline()?`<span class="onl on">● Online</span>`:`<span class="onl">${T('Offline','Offline')}</span>`}</small></button>
   ${all.map(c=>`<button class="cx ${sel===c.id?'on':''}" data-cchat="${esc(c.id)}">${avatar(c)}<b>${esc(String(c.name).split(/\s+/).slice(0,2).join(' '))}</b><small>${consLive(c)&&!consBusy(c)?`<span class="onl on">● Online</span>`:consBusy(c)?`<span class="onl">${T('Busy','Busy')}</span>`:`<span class="onl">${LVE()?T('Offline','Offline'):'📅 '+T('Session','सेशन')}</span>`}</small></button>`).join('')}
  </div>`;
}
function drawCbar(old){
  drawCbar.last=[old];const B=$('#cbar');if(!B)return;
  if(paySid(mine.chat)){B.innerHTML=`<span class="m">🔒 ${T('Paid chat: deleted for everyone when it ends. Note down what you need.','Paid chat: पूरी होते ही सबके पास से हट जाएगी। ज़रूरी बातें लिख लें।')}</span><button class="lg xs" data-cmpl>🚩 ${T('Complain','शिकायत करें')}</button>`;return}
  B.innerHTML=`${old?`<button class="lg xs" data-oldchat>🕘 ${chat.showOld?T('Hide old chat','पुरानी Chat छिपाएँ'):T('Old chat','पुरानी Chat')} (${old})</button>`:repDue()?'':'<span></span>'}${repDue()?`<button class="lg xs" data-repnow ${aiBusy?'disabled':''}>🎯 ${repDone()?T('New guides and test','नई Guide और टेस्ट'):T('Guides and test for me','मेरे लिए Guide और टेस्ट')}</button>`:''}${(chat.msgs||[]).some(m=>(m.at||0)>chatDelAt())?`<button class="lg xs" data-delchat>🗑️ ${T('Delete chat','Chat हटाएँ')}</button>`:''}`;
}
function delChat(){
  if(!confirm(T('Delete this chat from your app? (For safety, the ConsultBaat team keeps a copy.)','यह Chat आपके app से हटा दें? (सुरक्षा के लिए ConsultBaat टीम के पास एक copy रहती है।)')))return;
  localStorage.setItem(delKey(),String(Date.now()));chat.showOld=false;drawMsgs('s');toast(T('Chat deleted ✓','Chat हटा दी ✓'));
}
const invBtn=m=>{const t=String(m.t);if(t.startsWith(EQ_INV))return `<button class="btn y stinv" data-goto="enquiry">📋 ${T('Fill the form','Form भरें')}</button>`;
  if(!t.startsWith(BK_INV))return '';const f=+consById(mine.chat?.consId)?.sFee||0;return `<button class="btn y stinv" data-bks>📅 ${T('Book a session','सेशन Book करें')}${f?' · '+rupee(f):''}</button>`};
function drawMsgs(side){
  const M=$('#msgs');if(!M)return;
  let arr=side==='s'?chat.msgs:side==='e'?xp.cmsgs:team.cmsgs;
  let oldN=0;
  if(side==='s'&&arr){const c=mine.chat,del=chatDelAt(),from=chatActive(c)?(c.sessAt||0):Date.now()+1e12;const vis=arr.filter(m=>(m.at||0)>del),now=Date.now(),cur=m=>(m.at||0)>=from||(m.at||0)>now-(!LVE()&&m.by==='t'?7*86400000:30*60000);oldN=vis.filter(m=>!cur(m)).length;arr=chat.showOld?vis:vis.filter(cur);drawCbar(oldN)}
  if(!arr){M.innerHTML=`<p style="text-align:center;color:var(--mut)">${T('Loading…','लोड हो रहा है…')}</p>`;return}
  if(!arr.length){M.innerHTML=`<div class="empty" style="padding:30px 10px">${side==='s'?(site.aiOn&&!mine.chat?.consId?T('👋 Hello! I am ConsultBaat AI. Type your question below: studies, job, money, family or stress. We talk first, then you get the right PPT / PDF, test and books for you.','👋 नमस्ते! मैं ConsultBaat AI हूँ। नीचे अपना सवाल लिखें: पढ़ाई, नौकरी, पैसा, परिवार या तनाव। पहले हम बात करेंगे, फिर आपके काम की सही PPT / PDF, टेस्ट और किताबें मिलेंगी।'):T('👋 Hello! Type your question below.','👋 नमस्ते! नीचे अपना सवाल लिखें।')):T('No messages yet. Send the first one.','अभी कोई संदेश नहीं। पहला संदेश भेजें।')}</div>`;return}
  const near=!M._init||M.scrollHeight-M.scrollTop-M.clientHeight<120;let day='';
  M.innerHTML=arr.map(m=>{
    const dt=new Date(m.at||0),d=dt.toLocaleDateString(LOC(),{day:'numeric',month:'short'}),dh=d!==day?(day=d,`<div class="day">${d}</div>`):'',my=m.by===side,tg=parseTag(m.t),hp=m.by==='ai'&&parseHelp(m.t);if(isMine(m))m={...m,t:'👤 '+T('Shown to the student in "My report"','छात्र को "मेरी रिपोर्ट" में यह दिखता है')+'\n'+String(m.t).slice(0,-MYTAG.length).trim()};
    return dh+`<div class="bub ${my?'me':'them'}${m.by==='ai'?' aib':''}${tg&&tg.k==='result'&&side!=='s'?' rpb':''}">${whoLbl(m,my,side)}${hp?helpBub(hp,side):m.file&&okUrl(m.file.u)?fileCard(m.file)+(m.t.includes('\n')?`<div style="margin-top:6px">${linkify(m.t.slice(m.t.indexOf('\n')+1))}</div>`:''):tg?ttBub(tg,m,side):side==='s'&&typN(m)>=0&&typN(m)<m.t.length?`<span id="aityp">${typCut(m.t,typN(m))}</span>`:linkify(m.t)}${side==='s'&&(m.by==='t'||m.by==='e')&&String(m.t).startsWith(ST_INV)?`<button class="btn y stinv" data-st="inv">📝 ${T('Start the test','टेस्ट शुरू करें')}</button>`:''}${side==='s'&&m.by!=='s'?invBtn(m):''}${side==='s'&&m.by==='ai'?`<button type="button" class="aiflag" data-aiflag="${m.at||0}">🚩 ${T('Report this answer','ग़लत जवाब? बताएँ')}</button>`:''}<small>${dt.toLocaleTimeString(LOC(),{hour:'numeric',minute:'2-digit'})}</small></div>`}).join('');
  if(side==='s'&&aiBusy)M.innerHTML+=`<div class="bub them aib"><b class="who2">🤖 ConsultBaat AI</b><span class="dots" aria-label="${T('typing','लिख रहा है')}"><i></i><i></i><i></i></span></div>`;
  if(near||aiBusy){const e=M.lastElementChild;M.scrollTop=e?.classList.contains('rpb')?e.offsetTop-M.offsetTop-8:M.scrollHeight;M._init=1}
  if(side!=='s')drawReg(arr);
  const anyH=arr.some(m=>parseHelp(m.t));if((!TS||(side!=='s'||anyH)&&!ppts)&&(anyH||arr.some(m=>parseTag(m.t))))Promise.all([loadTests(),side==='s'&&!anyH||loadPpt()]).then(()=>drawMsgs(side)).catch(()=>{});
}
/* ---------- PPT / PDF / file link (Expert → छात्र) ---------- */
function fileIcon(f){const x=((f.n||'')+' '+(f.u||'')).toLowerCase();
  return /\.pptx?\b|presentation|slides|canva/.test(x)?'📊':/\.pdf\b/.test(x)?'📄':/\.(docx?|txt)\b|document/.test(x)?'📝':/\.(xlsx?|csv)\b|spreadsheets/.test(x)?'📈':/\.(png|jpe?g|webp)\b/.test(x)?'🖼️':/youtu/.test(x)?'▶️':'📎'}
const okUrl=u=>/^https:\/\/[^\s"'<>]+$/.test(String(u||''));
function fileCard(f){if(!f||!okUrl(f.u))return '';
  const did=deckId(f.u);if(did)return deckCard(did,f);
  if(upRef(f.u))return `<button type="button" class="fatt" data-up="open" data-upu="${esc(f.u)}" data-upn="${esc(f.n)}"><span class="fi">${fileIcon({n:f.n})}</span><span class="fn"><b>${esc(nb(f.n))}</b><small>${T('Tap to open','खोलने के लिए tap करें')} · ${upSize(upRef(f.u).size)}</small></span><span class="fo">↗</span></button>`;
  return `<a class="fatt" href="${esc(f.u)}" target="_blank" rel="noopener noreferrer"><span class="fi">${fileIcon(f)}</span><span class="fn"><b>${esc(nb(f.n))}</b><small>${T('Tap to open','खोलने के लिए tap करें')}</small></span><span class="fo">↗</span></a>`}
function drawDocs(){
  const E=$('#cdocs');if(!E)return;
  const fs=(chat.msgs||[]).filter(m=>(m.by==='t'||m.by==='e')&&m.file&&okUrl(m.file.u)).reverse();
  if(!fs.length){E.innerHTML='';return}
  E.innerHTML=`<details class="panel" style="margin-bottom:14px" ${E.dataset.op?'open':''}><summary><b>📂 ${T('Files from your expert','आपके Expert की भेजी Files')}</b> (${fs.length})</summary>
   <div class="flist">${fs.map(m=>fileCard(m.file)+`<small class="m">${fmtDT(m.at)}</small>`).join('')}</div></details>`;
  E.querySelector('details').addEventListener('toggle',ev=>{E.dataset.op=ev.target.open?'1':''});
}
function sendFileForm(){
  const E=$('#tsendf');if(!E)return;
  if($('#sendff')){E.innerHTML='';return}
  E.innerHTML=`<form id="sendff" class="panel slotf" style="margin-top:12px"><b>📎 ${T('Send PPT / PDF / file','PPT / PDF / File भेजें')}</b>
   <p class="m" style="margin:4px 0 8px">${T('Upload the file to Google Drive (or Slides / OneDrive / Canva) → Share → "Anyone with the link" → Copy link, and paste it here.','File को Google Drive (या Slides / OneDrive / Canva) पर डालें → Share → "Anyone with the link" → Copy link, और यहाँ paste करें।')}</p>
   <input class="in" id="sf-n" maxlength="120" required placeholder="${T('File name, e.g. NEET study plan.pptx','File का नाम, जैसे NEET study plan.pptx')}">
   <input class="in" id="sf-u" type="url" maxlength="500" required placeholder="https://drive.google.com/...">
   <input class="in" id="sf-t" maxlength="300" placeholder="${T('Message (optional)','संदेश (ज़रूरी नहीं)')}">
   <div class="acts2"><button class="btn y" type="submit">📤 ${T('Send to student','छात्र को भेजें')}</button><button class="btn s o" type="button" data-sfile>${T('Cancel','रद्द')}</button></div></form>`;
  $('#sf-n').focus();
}
async function sendFile(){
  const side=route()==='xp'?'e':'t',id=side==='e'?xp.cid:team.cid;if(!id)return;
  const n=$('#sf-n').value.trim(),u=$('#sf-u').value.trim(),note=$('#sf-t').value.trim();
  if(!n)return toast(T('Write the file name','File का नाम लिखें'));
  if(!okUrl(u)||u.length>500)return toast(T('Paste a full link starting with https://','https:// से शुरू होने वाला पूरा link paste करें'));
  const b=$('#sendff button[type=submit]');b.disabled=true;
  try{
    const t=('📎 '+n+(note?'\n'+note:'')).slice(0,1000);
    if(side==='e'&&hasContact(n+' '+note))return b.disabled=false,toast(noContactMsg());
    await withTimeout(pushMsg(id,side,t,{n:n.slice(0,120),u}));
    $('#tsendf').innerHTML='';toast(T('File sent ✓','File भेज दी ✓'));
  }catch(e){b.disabled=false;toast(T('Failed. Publish the new Firestore rules and try again.','नहीं हो सका। नई Firestore rules publish करके फिर कोशिश करें।'))}
}
/* ---------- PPT लाइब्रेरी: Expert/टीम keyword से खोजकर छात्र की live chat में भेजें ----------
   फ़ाइलें ppt/ में हैं: pdf/ (भेजने वाली), pptx/ (बदलने लायक), s/ (PDF के पेज की फ़ोटो: h1-h3 हिंदी, e1-e3 English; c0/c1 छोटी cover)। PDF बनाना: scripts/ppt/brief/build.js */
let ppts=null,pptP=null,pptUi={q:'',c:'all'},deckL=0;
const canPpt=()=>isTeam||!!myX;
const loadPpt=()=>pptP||(pptP=fetch('ppt/index.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>ppts=prepare(j)).catch(e=>{pptP=null;throw e}));
const pptErr=()=>`<div class="empty">${T('Could not load the PPTs. Check the internet and open this again.','PPT नहीं खुलीं। Internet देखें और दोबारा खोलें।')}</div>`;
const pptBase=()=>new URL('ppt/',location.origin+location.pathname).href;
const pptUrl=(id,k='pdf')=>pptBase()+k+'/'+id+'.'+k;
const deckId=u=>{u=newB(u);const b=pptBase();if(!String(u).startsWith(b))return '';const m=String(u).slice(b.length).match(/^(?:pdf|pptx)\/([a-z0-9-]+)\.(?:pdf|pptx)$/);return m?m[1]:''};
const deckImg=(id,l)=>`<img class="dkt" src="ppt/s/${id}-c${l}.webp" alt="" loading="lazy" width="320" height="180">`;
const dLang=()=>LANG==='hi'?0:1;
const deckCard=(id,f)=>`<div class="deck"><button type="button" data-ppt="view|${id}">${deckImg(id,dLang())}<b>${esc(nb(f.n))}</b><small>▶️ ${T('Tap to read all pages (Hindi & English)','पूरे पेज पढ़ने के लिए दबाएँ (हिंदी और English)')}</small></button>${canPpt()?`<a href="${esc(f.u)}" target="_blank" rel="noopener noreferrer">${/\.pptx$/.test(f.u)?'📊 PPT':'📄 PDF'} ${T('open / save','खोलें / save करें')} ↗</a>`:''}</div>`;
const pptConv=()=>route()==='xp'?xp.cid:route()==='team'?team.cid:null;
function vPpt(){
  const head=`<div class="pg"><div class="wrap"><a class="back" href="#">← ${T('Home','होम')}</a><h2>📊 ${canPpt()?T('PPT library','PPT लाइब्रेरी'):T('Free guides (PPT / PDF)','मुफ़्त Guide (PPT / PDF)')}</h2>`;
  if(!ready)return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!uid)return head+loginBox(T('Login once and every guide is free: careers, exams, courses, jobs and life.','एक बार Login करें, सारी Guide मुफ़्त हैं: करियर, परीक्षा, कोर्स, नौकरी और जीवन।'))+`</div></div>`;
  if(!$('#pptcats'))pptUi={q:'',c:'all'};
  if(!canPpt())return head+`<p class="lead">${T('Tap a guide to read it here in Hindi or English.','Guide पर दबाकर यहीं हिंदी या English में पढ़ें।')}</p>${pptPanel()}${bookBox()}</div></div>`;
  return head+`<p class="lead">${T('To send one to a student, open their chat and tap "Send a PPT / PDF".','छात्र को भेजने के लिए उनकी chat खोलें और "PPT / PDF भेजें" दबाएँ।')}</p>${pptPanel()}</div></div>`;
}
const pptPanel=()=>`<input class="in" id="pptq" type="search" autocomplete="off" value="${esc(pptUi.q)}" placeholder="${T('Search: 12th maths, after BCA, NEET 400, RAS…','खोजें: 12वीं maths, BCA के बाद, NEET 400, RAS…')}">
  <div class="chips hs" id="pptcats" style="margin:10px 0"></div><div id="pptlist"><p class="m">${T('Loading…','लोड हो रहा है…')}</p></div>`;
function pptRow(g){
  const send=!!pptConv(),l=dLang();
  return `<div class="pptr"><button type="button" class="pv" data-ppt="view|${g.id}" aria-label="${T('See pages','पेज देखें')}">${deckImg(g.id,l)}</button><div><b>${esc(L(g.t))}</b><div class="acts2">${send?`<button type="button" class="btn s y" data-ppt="send|${g.id}">📤 ${T('Send PDF','PDF भेजें')}</button>${g.pg?'':`<button type="button" class="btn s o" data-ppt="sendx|${g.id}">${T('Send PPT','PPT भेजें')}</button>`}`
   :!canPpt()?`<button type="button" class="btn s y" data-ppt="view|${g.id}">📖 ${T('Read','पढ़ें')}</button>`
   :`<button type="button" class="btn s y" data-ppt="share|${g.id}">📤 ${T('Share PDF','PDF Share करें')}</button>${g.pg?'':`<a class="btn s o" href="${pptUrl(g.id,'pptx')}" download="ConsultBaat-${g.id}.pptx">⬇ PPT</a>`}`}</div></div></div>`;
}
function drawPptLib(){
  const E=$('#pptlist'),C=$('#pptcats');if(!E||!C||!ppts)return;E._run=null;
  const n=c=>c==='all'?ppts.length:ppts.filter(g=>g.c===c).length;
  C.innerHTML=[['all',['📚',['All','सभी']]],...Object.entries(PCAT)].map(([k,[ic,t]])=>`<button type="button" class="chip ${pptUi.c===k?'on':''}" data-ppt="cat|${k}">${ic} ${esc(L(t))} (${n(k)})</button>`).join('');
  const q=pptUi.q.trim(),ok=g=>pptUi.c==='all'||g.c===pptUi.c;
  if(q){const r=pptFind(ppts,q).map(x=>x.g).filter(ok).slice(0,30);
    E.innerHTML=r.length?`<div class="pptl">${r.map(pptRow).join('')}</div>`:`<div class="empty">${T('No PPT found for this word. Try the exam or course name, or pick a section above.','इस शब्द पर PPT नहीं मिली। परीक्षा या कोर्स का नाम लिखें, या ऊपर से section चुनें।')}</div>`;return}
  // 305 PPT एक साथ नहीं: पहले कुछ, बाक़ी टुकड़ों में
  const all=[],aw=pptUi.c==='all';if(aw)ppts.filter(g=>g.top).forEach((g,i)=>all.push(['top',i?'':`<h3 class="subh">⭐ ${T('Read these first','सबसे पहले ये पढ़ें')}</h3>`,g]));Object.entries(PCAT).filter(([k])=>aw||pptUi.c===k).forEach(([k,[ic,t]])=>ppts.filter(g=>g.c===k&&!(aw&&g.top)).forEach((g,i)=>all.push([k,i?'':`<h3 class="subh">${ic} ${esc(L(t))}</h3>`,g])));
  E.innerHTML='';const run=E._run={};let at=0,box=null;
  const more=n=>{if(E._run!==run||!E.isConnected)return;let h='';
    for(const [,hd,g] of all.slice(at,at+n)){if(hd){if(h&&box)box.insertAdjacentHTML('beforeend',h);h='';E.insertAdjacentHTML('beforeend',hd+'<div class="pptl"></div>');box=E.lastElementChild}h+=pptRow(g)}
    if(h&&box)box.insertAdjacentHTML('beforeend',h);at+=n;if(at<all.length)setTimeout(()=>more(40),60)};
  more(18);
}
const lastAsk=arr=>{const m=(arr||[]).filter(m=>m.by==='s').slice(-1)[0],g=m&&parseTag(m.t);return m?g?readForm(g.t).w||'':String(m.t):''};
/* chat खुलते ही पीछे से मँगा लें, ताकि बटन दबाते ही खुले */
const warm=()=>setTimeout(()=>{loadPpt().catch(()=>{});loadTests().catch(()=>{})},400);
function pptOpen(own){
  const E=$('#tsendf');if(!E)return;
  if($('#pptq')&&!own){E.innerHTML='';return}
  const ask=lastAsk(route()==='xp'?xp.cmsgs:team.cmsgs);pptUi={q:'',c:'all'};upF=null;
  E.innerHTML=`<div class="panel pptbox"><div class="ppth"><b>${own?'📎 '+T('Send a photo or file','फ़ोटो या File भेजें'):'📊 '+T('Find a PPT and send it','PPT खोजें और भेजें')}</b><button type="button" class="btn s o" data-ppt="open">✖ ${T('Close','बंद करें')}</button></div>
     <div class="uptab"><button type="button" class="on" data-up="tab|lib">📚 ${T('From the library','लाइब्रेरी से')}</button><button type="button" data-up="tab|own">📱 ${T('From my phone','मेरे फ़ोन से')}</button></div>
     <div id="uplib">${pptPanel()}</div><div id="upown" hidden></div></div>`;
  if(own===1)upClick($('.uptab [data-up="tab|own"]'));if(!phone())E.scrollIntoView({block:'nearest',behavior:'smooth'});
  const Q=$('#pptq'),fill=()=>{if($('#pptq')!==Q)return;if(!Q.value&&ask&&pptSuggest(ppts,ask).length)Q.value=pptUi.q=ask.slice(0,120);drawPptLib()};
  // पहले panel दिखे, फिर सूची बने
  if(ppts)requestAnimationFrame(()=>setTimeout(fill));else loadPpt().then(fill).catch(()=>{const x=$('#pptlist');if(x)x.innerHTML=pptErr()});
}
/* ---------- अपने फ़ोन की file सीधे भेजना ----------
   Firebase Storage (paid plan) के बिना: file के टुकड़े chats/{छात्र}/files में, और message में link …/#f/<id>.<ext>/<टुकड़े>/<bytes> */
const UP_MAX=5*1048576,UP_PART=700000;
const UP_MIME={pdf:'application/pdf',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
const upBase=()=>location.origin+location.pathname+'#f/';
const upRef=u=>{const b=upBase();if(!String(u).startsWith(b))return null;const m=String(u).slice(b.length).match(/^([a-z0-9]{6,40})\.([a-z]{3,4})\/([1-9]\d?)\/(\d{1,8})$/);return m&&UP_MIME[m[2]]?{id:m[1],ext:m[2],n:+m[3],size:+m[4]}:null};
const upSize=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(1)+' MB';
let upF=null,upBusy=false,upUrl='';
function drawUp(msg){
  const E=$('#upown');if(!E)return;
  E.innerHTML=upF?`<div class="upsel"><span class="fi">${fileIcon({n:'x.'+upF.ext})}</span><div><b>.${upF.ext}</b> · ${upSize(upF.blob.size)}</div><button type="button" class="btn s o" data-up="pick" ${upBusy?'disabled':''}>${T('Change','बदलें')}</button></div>
    <input class="in" id="up-n" maxlength="100" value="${esc(upF.name)}" aria-label="${T('File name','File का नाम')}" ${upBusy?'disabled':''}>
    <input class="in" id="up-t" maxlength="300" placeholder="${T('Message (optional)','संदेश (ज़रूरी नहीं)')}" value="${esc(upF.note||'')}" ${upBusy?'disabled':''} style="margin-top:8px">
    <button type="button" class="btn y" data-up="send" style="margin-top:10px" ${upBusy?'disabled':''}>${upBusy?esc(msg||T('Sending…','भेज रहे हैं…')):'📤 '+T('Send to student','छात्र को भेजें')}</button>`
   :`<button type="button" class="btn y" data-up="pick">📱 ${T('Choose a file','File चुनें')}</button><p class="m" style="margin:10px 0 0">${T('PDF, PPT, Word, Excel or photo, up to 5 MB.','PDF, PPT, Word, Excel या फ़ोटो, 5 MB तक।')} <button type="button" class="lg xs" data-sfile>${T('Bigger file? Send a link','File बड़ी है? link भेजें')}</button></p>`;
}
function upPick(cam){ // input body में रहता है ताकि chat दोबारा draw होने पर चुनी हुई file खो न जाए
  let i=$('#upin');if(!i){i=document.createElement('input');i.type='file';i.id='upin';i.hidden=true;i.accept=Object.keys(UP_MIME).map(x=>'.'+x).join(',')+',image/*';document.body.appendChild(i);i.addEventListener('change',()=>upChosen(i))}
  i.accept=cam==='cam'||cam==='photo'?'image/*':Object.keys(UP_MIME).filter(x=>cam!=='doc'||!/^image/.test(UP_MIME[x])).map(x=>'.'+x).join(',')+(cam==='doc'?'':',image/*');if(cam==='cam')i.setAttribute('capture','environment');else i.removeAttribute('capture');
  i.value='';i.dataset.cid=pptConv()||'';i.click();
}
async function upShrink(f){
  const b=await createImageBitmap(f),k=Math.min(1,2000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);
  return new Promise((ok,no)=>c.toBlob(r=>r?ok(r):no(Error('img')),'image/jpeg',.85));
}
async function upChosen(i){
  const f=i.files&&i.files[0],cid=i.dataset.cid;if(!f||cid!==pptConv())return;
  let ext=(f.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'',blob=f;
  try{if((/^image\//.test(f.type)||/^(heic|heif)$/.test(ext))&&(!UP_MIME[ext]||f.size>600000)){blob=await upShrink(f);ext='jpg'}}
  catch(e){return toast(T('Could not read this photo. Try another.','यह फ़ोटो नहीं खुली। दूसरी चुनें।'))}
  if(!UP_MIME[ext])return toast(T('This type of file cannot be sent. Choose a PDF, PPT, Word, Excel file or a photo.','यह file नहीं भेजी जा सकती। PDF, PPT, Word, Excel या फ़ोटो चुनें।'));
  if(!blob.size)return toast(T('This file is empty.','यह file ख़ाली है।'));
  if(blob.size>UP_MAX)return toast(T(`This file is ${upSize(blob.size)}. The limit is 5 MB; send bigger files as a link.`,`यह file ${upSize(blob.size)} की है। सीमा 5 MB है, बड़ी file link से भेजें।`),6000);
  let name=f.name.replace(/\.[^.]*$/,'').replace(/[_\s]+/g,' ').trim().slice(0,100);
  if(!name||hasContact(name))name=/^image/.test(UP_MIME[ext])?'Photo':'File'; // "IMG 2026…" या "WhatsApp Image" जैसे नाम chat के नियम में रुक जाते हैं
  upF={cid,ext,blob,name};drawUp();
}
async function upSend(){
  const F=upF,cid=pptConv(),side=route()==='xp'?'e':'t';if(!F||upBusy)return;
  if(F.cid!==cid){upF=null;return drawUp()}
  F.name=$('#up-n').value.trim();F.note=$('#up-t').value.trim();
  if(!F.name)return toast(T('Write the file name','File का नाम लिखें'));
  if(side==='e'&&hasContact(F.name+' '+F.note))return toast(noContactMsg());
  if(side==='e'){const c=(xp.inbox||[]).find(x=>x.id===cid)||{};if(!isOpen(c)&&!c.live)return toast(T('This student has no open session. They need to start a paid session or live chat first.','इस छात्र का कोई सेशन चालू नहीं है। पहले उन्हें paid सेशन या Live Chat शुरू करना होगा।'))}
  upBusy=true;drawUp();
  try{
    const a=new Uint8Array(await F.blob.arrayBuffer()),n=Math.ceil(a.length/UP_PART),id=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
    for(let i=0;i<n;i++){drawUp(T('Sending…','भेज रहे हैं…')+' '+Math.round(i/n*100)+'%');
      const f={d:Bytes.fromUint8Array(a.slice(i*UP_PART,(i+1)*UP_PART)),at:Date.now(),from:uid},ps=paySid(curChat(cid,side)),ref=db.doc('chats/'+cid+'/files/'+id+'_'+i);
      try{await withTimeout(ref.set(ps?{...f,s:ps}:f),90000)}catch(e){if(!ps||e.code!=='permission-denied')throw e;await withTimeout(ref.set(f),90000)}}
    const nm=F.name+'.'+F.ext;
    await withTimeout(pushMsg(cid,side,'📎 '+nm+(F.note?'\n'+F.note:''),{n:nm,u:upBase()+id+'.'+F.ext+'/'+n+'/'+a.length}),30000);
    upF=null;if($('#upown')&&pptConv()===cid)$('#tsendf').innerHTML='';toast(T('File sent ✓','File भेज दी ✓'));
  }catch(e){console.warn('up',e);toast(e.code==='permission-denied'?T('Not sent. Either the session has ended, or the new Firestore rules are not published yet.','File नहीं गई। या तो सेशन ख़त्म हो गया है, या नई Firestore rules अभी publish नहीं हुई हैं।'):T('Not sent. Check the internet and try again.','File नहीं गई। Internet देखें और फिर कोशिश करें।'),6000)}
  finally{upBusy=false;drawUp()}
}
async function upOpen(u,name){
  const r=upRef(u),cid=pptConv()||uid;if(!r||!cid)return;
  closeDeck();const D=document.createElement('div');D.id='deckv';D.setAttribute('role','dialog');D.setAttribute('aria-modal','true');document.body.appendChild(D);document.body.style.overflow='hidden';
  const show=(b,acts='')=>{D.innerHTML=`<div class="dkh"><b class="upt">${esc(name)}</b>${acts}<button type="button" class="btn s o" data-ppt="close" aria-label="${T('Close','बंद करें')}">✖</button></div><div class="dks upb">${b}</div>`};
  show(`<p>${T('Opening…','खुल रही है…')}</p>`);
  try{
    const ps=await withTimeout(Promise.all(Array.from({length:r.n},(_,i)=>db.doc('chats/'+cid+'/files/'+r.id+'_'+i).get())),90000);
    if(ps.some(p=>!p.exists))throw Error('missing');
    const b=new Blob(ps.map(p=>p.data().d.toUint8Array()),{type:UP_MIME[r.ext]});if(b.size!==r.size)throw Error('size');
    if(!D.isConnected)return;
    if(upUrl)URL.revokeObjectURL(upUrl);upUrl=URL.createObjectURL(b);
    const f=new File([b],name,{type:b.type}),img=/^image/.test(b.type),sh=navigator.canShare&&navigator.canShare({files:[f]});
    show(img?`<img src="${upUrl}" alt="${esc(name)}">`:`<p style="font-size:54px;margin:20px 0 6px">${fileIcon({n:name})}</p><p>${upSize(b.size)}</p>${r.ext==='pdf'?`<a class="btn y" href="${upUrl}" target="_blank" rel="noopener">📄 ${T('Open PDF','PDF खोलें')}</a>`:''}`,
      sh?`<button type="button" class="btn s y" id="upshare">⬇ ${T('Save','Save करें')}</button>`:`<a class="btn s y" href="${upUrl}" download="${esc(name)}">⬇ ${T('Save','Save करें')}</a>`);
    if(sh)$('#upshare').onclick=()=>navigator.share({files:[f]}).catch(()=>{});
  }catch(e){console.warn('up',e);if(D.isConnected)show(`<p>${T('This file did not open. Check the internet and try again.','File नहीं खुली। Internet देखें और फिर कोशिश करें।')}</p>`)}
}
function upClick(b){
  const [a,x]=b.dataset.up.split('|');
  if(a==='pick')return upPick();if(a==='send')return upSend();if(a==='open')return upOpen(b.dataset.upu,b.dataset.upn);
  if(a==='tab'){$$('.uptab button').forEach(t=>t.classList.toggle('on',t===b));$('#uplib').hidden=x!=='lib';$('#upown').hidden=x!=='own';if(x==='own')drawUp()}
}
let pptBusy=false;
async function pptSend(id,k){
  const cid=pptConv(),g=(ppts||[]).find(x=>x.id===id);if(!cid||!g||pptBusy)return;
  const side=route()==='xp'?'e':'t';
  if(side==='e'){const c=(xp.inbox||[]).find(x=>x.id===cid)||{};if(!isOpen(c)&&!c.live)return toast(T('This student has no open session. They need to start a paid session or live chat first.','इस छात्र का कोई सेशन चालू नहीं है। पहले उन्हें paid सेशन या Live Chat शुरू करना होगा।'))}
  pptBusy=true;if($('#pptq'))$('#tsendf').innerHTML='';toast(T('Sending…','भेज रहे हैं…'),9000);
  try{await withTimeout(pushMsg(cid,side,'📊 '+L(g.t)+'\n'+(g.pg?T('First '+g.pg[0]+' pages in Hindi, then the same '+g.pg[0]+' in English.','पहले '+g.pg[0]+' पेज हिंदी में, फिर वही '+g.pg[0]+' English में।'):T(k==='pdf'?'First 3 pages in Hindi, then the same 3 in English: data, checklist and answers to your questions.':'Slides in Hindi and English.',k==='pdf'?'पहले 3 पेज हिंदी में, फिर वही 3 English में: आँकड़े, checklist और आपके सवालों के जवाब।':'स्लाइड हिंदी और English में।')),{n:L(g.t).slice(0,120),u:pptUrl(id,k)}));
    toast(T('PPT sent ✓','PPT भेज दी ✓'))}
  catch(e){console.warn(e);toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}
  finally{pptBusy=false}
}
async function pptShare(id){
  if(!canPpt())return;
  const g=(ppts||[]).find(x=>x.id===id);if(!g)return;const u=pptUrl(id);
  try{const f=new File([await (await fetch(u)).blob()],'ConsultBaat-'+id+'.pdf',{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:L(g.t)});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast(T('PDF saved ✓','PDF save हो गई ✓'))}
  catch(e){if(e.name==='AbortError')return;window.open(u,'_blank','noopener')}
}
function closeDeck(){const D=$('#deckv');if(D){D.remove();document.body.style.overflow=''}}
/* pg = [हर भाषा के पेज, चौड़ाई, ऊँचाई]: लंबी PDF, जैसे job-market-2032 */
function openDeck(id,l){
  const pg=((ppts||[]).find(g=>g.id===id)||{}).pg,[pn,pw,ph]=pg||[3,794,1123];
  if(!ppts)loadPpt().then(j=>{if($('#deckv')&&j.some(g=>g.id===id&&g.pg))openDeck(id,deckL)}).catch(()=>{});
  deckL=l;let D=$('#deckv');if(!D){D=document.createElement('div');D.id='deckv';D.setAttribute('role','dialog');D.setAttribute('aria-modal','true');document.body.appendChild(D);document.body.style.overflow='hidden'}
  D.innerHTML=`<div class="dkh"><span class="lang inl">${[['हिंदी',0],['English',1]].map(([n,i])=>`<button type="button" data-ppt="lang|${id}|${i}" class="${l===i?'on':''}">${n}</button>`).join('')}</span>${canPpt()?`<a class="btn s y" href="${pptUrl(id)}" target="_blank" rel="noopener noreferrer">📄 PDF</a>`:''}<button type="button" class="btn s o" data-ppt="close" aria-label="${T('Close','बंद करें')}">✖</button></div>
   <div class="dks">${Array.from({length:pn},(_,i)=>i+1).map(i=>`<img src="ppt/s/${id}-${l?'e':'h'}${i}.webp" alt="${T('Page','पेज')} ${i}" width="${pw}" height="${ph}"${i>3?' loading="lazy"':''}>`).join('')}</div>`;
}
function drawGuidePpt(){
  const E=$('#gppt');if(!E||!ppts||!uid)return;
  const r=(GUIDE_PPT[decodeURIComponent(location.hash.split('/')[1]||'')]||[]).map(id=>ppts.find(g=>g.id===id)).filter(Boolean);
  E.innerHTML=r.length?`<h3 class="subh">📊 ${T('Free guides on this topic','इस विषय की मुफ़्त Guide')}</h3><div class="pptl">${r.map(pptRow).join('')}</div>`:'';
}
function pptClick(v){
  const [a,id,x]=v.split('|');
  if(a==='open')return pptOpen();if(a==='own')return pptOpen(1);if(a==='close')return closeDeck();
  if(a==='view')return openDeck(id,dLang());if(a==='lang')return openDeck(id,+x);
  if(a==='cat'){pptUi.c=id;return drawPptLib()}
  if(a==='send')return pptSend(id,'pdf');if(a==='sendx')return pptSend(id,'pptx');if(a==='share')return pptShare(id);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDeck()});
/* छात्र Guide और टेस्ट सिर्फ़ app में देखे: पेज दबाकर save नहीं, print नहीं (screenshot कोई website नहीं रोक सकती) */
document.addEventListener('contextmenu',e=>{if(!canPpt()&&e.target.closest?.('#deckv,.deck,.pptr,#tkbox'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(!canPpt()&&e.target.closest?.('#deckv,.deck,.pptr'))e.preventDefault()});
addEventListener('beforeprint',()=>document.documentElement.classList.toggle('nosave',!canPpt()&&(!!$('#deckv')||['t','test','tests','ppt','chat','guide'].includes(route()))));
/* ---------- Paid 1-to-1 chat: चलते समय ही दिखे, पूरी होते ही सबके पास से मिट जाए ----------
   संदेश chats/{छात्र}/paid/{सेशन नंबर} में (rules: सेशन के बाहर कोई नहीं पढ़ सकता)। AI और मुफ़्त chat पहले जैसी msgs में */
const PAIDK=['sess','paid','plan'];
const paySid=c=>!c?0:isOpen(c)&&PAIDK.includes(c.sessKind)?(c.sessAt||0):c.live&&Date.now()<(c.liveAt||0)+(c.paidMin||0)*60000+90000?(c.liveAt||0):0;
const pw={s:{},e:{},t:{}};
const pwOf=k=>k==='s'?[uid,mine.chat]:k==='e'?[xp.cid,(xp.inbox||[]).find(x=>x.id===xp.cid)]:[team.cid,(team.inbox||[]).find(x=>x.id===team.cid)];
function pMix(k,base){const w=pw[k];if(base)w.base=k==='s'?base.filter(m=>!isMine(m)):base;return [...(w.base||[]),...(w.m||[]).map(m=>({...m,p:1}))].sort((a,b)=>(a.at||0)-(b.at||0))}
function pStop(k){const w=pw[k];w.un&&w.un();pw[k]={}}
function pShow(k){
  if(!pw[k].base)return;
  if(k==='s'){chat.msgs=pMix(k);if(route()==='chat'){drawMsgs('s');drawDocs();drawCbar.last&&drawCbar(drawCbar.last[0]);if(!document.hidden)markSeen()}}
  else if(k==='e'){xp.cmsgs=pMix(k);if(route()==='xp'){drawMsgs('e');xSeen()}}
  else{team.cmsgs=pMix(k);if(route()==='team'){drawMsgs('t');if(!document.hidden)markSeenT()}}
}
function paidSync(k){
  const [cid,c]=pwOf(k),w=pw[k];if(!db||!cid||!w.base)return;
  const sid=paySid(c);if(w.sid===sid&&w.cid===cid)return;
  const had=w.sid>0;w.un&&w.un();w.un=null;w.m=[];w.cid=cid;w.sid=sid;
  if(sid){let bad=0;const go=()=>{w.un=db.doc('chats/'+cid+'/paid/'+sid).onSnapshot(d=>{if(pw[k]!==w||w.sid!==sid)return;w.m=d.exists?d.data().m||[]:[];pShow(k)},()=>{if(++bad<4)setTimeout(()=>{if(pw[k]===w&&w.sid===sid)go()},4000)})};go()}
  pShow(k);if(had&&!sid){closeDeck();toast(T('Paid chat over. It has been deleted for everyone.','Paid chat पूरी हुई। सबके पास से हटा दी गई।'),5000);purgePaid(cid,c)}
}
const purged=new Set();
async function purgePaid(cid,c){
  if(!db||!cid||!c||paySid(c))return;
  const ids=[PAIDK.includes(c.sessKind)&&c.sessAt,c.liveAt&&(!c.live||Date.now()>c.liveAt+(c.paidMin||0)*60000+600000)&&c.liveAt].filter(n=>n>0),pd=Math.max(0,...ids),k=cid+'_'+ids.join('_');
  if(!pd||c.pd===pd||purged.has(k))return;purged.add(k);
  try{for(const id of ids){const f=await db.collection('chats/'+cid+'/files').whereGet('s',id);for(const d of f.docs)await db.doc('chats/'+cid+'/files/'+d.id).del()}
    for(const id of ids)await db.doc('chats/'+cid+'/paid/'+id).del();
    await db.doc('chats/'+cid).set({pd},true)}
  catch(e){setTimeout(()=>purged.delete(k),60000)}
}
setInterval(()=>{if(!db||!uid)return;['s','e','t'].forEach(paidSync);purgePaid(uid,mine.chat);(xp.inbox||[]).forEach(c=>purgePaid(c.id,c));(team.inbox||[]).forEach(c=>purgePaid(c.id,c))},1500);
const curChat=(cid,side)=>side==='s'?mine.chat:((side==='e'?xp.inbox:team.inbox)||[]).find(x=>x.id===cid);
async function putMsg(cid,side,m){
  const k=side,paid=n=>{const cur=pw[k].cid===cid&&pw[k].sid===n?pw[k].m||[]:[],r=db.doc('chats/'+cid+'/paid/'+n);return cur.length>=250?r.set({m:[...cur.slice(-150),m]}):r.set({m:db.union(m)},true)},free=()=>db.collection('chats/'+cid+'/msgs').add(m);
  const s=paySid(curChat(cid,side));
  try{await(s?paid(s):free());return s}
  catch(e){if(e.code!=='permission-denied')throw e;
    const d=await db.doc('chats/'+cid).get(),n=paySid(d.exists?d.data():null);
    if(n&&n!==s){await paid(n);return n}
    if(n===s&&s){await free();return 0} // नई rules publish होने से पहले
    throw e}
}
// AI का ग़लत या बुरा जवाब: app के अंदर से टीम को बताएँ (Google Play का नियम)
async function aiFlag(at){
  const m=(chat.msgs||[]).find(x=>x.by==='ai'&&x.at===at);if(!m||!uid)return;
  const x=prompt(T('What is wrong with this AI answer? (wrong, harmful or offensive) This answer and what you write go to the ConsultBaat team.','AI के इस जवाब में क्या ग़लत है? (ग़लत, नुक़सानदेह या बुरा) यह जवाब और आप जो लिखेंगे, ConsultBaat टीम को जाएगा।'));
  if(x===null)return;const now=Date.now(),v={t:(`🚩 AI जवाब की शिकायत\n${x.trim().slice(0,300)||'(कुछ नहीं लिखा)'}\n\nAI: ${String(m.t).replace(HTAG,'').trim()}`).slice(0,1000),name:meName().slice(0,80),at:now};
  try{await withTimeout(db.doc('feedback/'+uid+'_'+now).set(v));toast(T('Thank you. The team will check this answer ✓','धन्यवाद। टीम यह जवाब जाँचेगी ✓'))}
  catch(e){toast(T('Could not send, try again','भेजा नहीं जा सका, फिर कोशिश करें'))}
}
async function complain(){
  const c=mine.chat||{},x=String(prompt(T('What went wrong? The ConsultBaat team will read this. (Your chat text is not sent, only what you write here.)','क्या दिक़्क़त हुई? ConsultBaat टीम इसे पढ़ेगी। (आपकी chat नहीं जाती, सिर्फ़ जो यहाँ लिखेंगे।)'))||'').trim();
  if(x.length<3)return;if(hasContact(x))return toast(noContactMsg());
  const now=Date.now(),v={t:(`🚩 Paid chat शिकायत · ${c.cons||'ConsultBaat टीम'} · ${new Date(c.live?c.liveAt:c.sessAt||now).toLocaleString('en-IN')}\n`+x).slice(0,1000),name:meName().slice(0,80),at:now};
  try{try{await withTimeout(db.doc('feedback/'+uid+'_'+now).set(v))}catch(e){if(e.code!=='permission-denied')throw e;await withTimeout(db.doc('feedback/'+uid).set(v))}toast(T('Complaint sent to the team ✓','शिकायत टीम को भेज दी ✓'))}
  catch(e){toast(T('Could not send, try again','भेजा नहीं जा सका, फिर कोशिश करें'))}
}
async function pushMsg(cid,side,t,file){
  const now=Date.now();t=String(t).slice(0,1000);
  const meta={last:t.slice(0,120),lastAt:now,lastBy:side};
  if(side==='s'){meta.seenS=now;meta.name=meName()}
  else if(side==='e'){meta.seenE=now;const c=myCons();if(myX?.consId)meta.eRep=myX.consId;if(c&&(+c.busyUntil||0)<now+8*60000)db.doc('consultants/'+c.id).set({busyUntil:now+10*60000},true).catch(()=>{})}
  else{meta.seenT=now;const c=(team.inbox||[]).find(x=>x.id===cid),r=(team.rows||[]).find(x=>x.id===cid);if(!c?.name&&r)meta.name=String(r.e.name).slice(0,80)}
  const m={t,by:side,at:now,from:uid};if(file)m.file=file;
  if(await putMsg(cid,side,m))meta.last=file?'📎 File':'💬 '+T('Paid chat message','Paid chat का संदेश');
  await db.doc('chats/'+cid).set(meta,true);
}
/* ---------- App के अंदर Video call (WebRTC, Firestore से signaling) ---------- */
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
let vcNo=0,vc=null,vcWatch={id:null,unsub:null,doc:null};
const callCid=()=>route()==='xp'?xp.cid:route()==='team'?team.cid:uid;
const callRole=()=>route()==='xp'?'e':route()==='team'?'t':'s';
function watchCall(cid,role){
  if(!db||!cid||vcWatch.id===cid+role)return;
  vcWatch.unsub&&vcWatch.unsub();vcWatch={id:cid+role,unsub:null,doc:null};
  vcWatch.unsub=db.doc('calls/'+cid).onSnapshot(d=>{vcWatch.doc=d.exists?d.data():null;onCallDoc(cid,role)},()=>{});
}
function onCallDoc(cid,role){
  const d=vcWatch.doc;
  if(vc&&vc.cid===cid){
    if(d&&d.end&&d.end>=vc.at){endCall(true,T('Call ended','Call ख़त्म'));return}
    if(vc.caller&&d&&d.at===vc.at&&d.answer&&!vc.answered){vc.answered=true;vc.pc.setRemoteDescription(JSON.parse(d.answer)).catch(e=>console.warn(e));setVcStatus(T('Connecting…','जुड़ रहा है…'))}
    return;
  }
  const ring=d&&d.offer&&!d.answer&&!d.end&&d.from!==role&&(role==='s'||d.from==='s')&&Date.now()-(d.at||0)<90000;
  let R=$('#vring');
  if(ring){if(!R){R=document.createElement('div');R.id='vring';document.body.appendChild(R)}
    const nm=d.by||T('ConsultBaat','ConsultBaat'),au=audOnly(d);if(vcWatch.pending?.doc.at!==d.at)ringOn();
    R.innerHTML=`<div class="vring"><div class="vwho"><span class="vav">${ini2(nm)}</span><b>${esc(nm)}</b><span>${au?T('ConsultBaat voice call','ConsultBaat आवाज़ वाली call'):T('ConsultBaat video call','ConsultBaat video call')}…</span></div>
     <div class="vbar"><div><button class="vbtn vend" data-vend aria-label="${T('Decline','काटें')}">${ICO(I_TEL,28)}</button><span>${T('Decline','काटें')}</span></div><div><button class="vbtn vyes" data-vjoin aria-label="${T('Answer','उठाएँ')}">${ICO(au?I_TEL:I_VID,28)}</button><span>${T('Answer','उठाएँ')}</span></div></div></div>`;
    vcWatch.pending={cid,role,doc:d};
  }else if(R){R.remove();ringOff();vcWatch.pending=null}
}
const audOnly=d=>!/m=video/.test(d?.offer||'');
const callWith=()=>{const p=vcWatch.pending;if(p&&!vc?.caller&&p.doc.by)return p.doc.by;const c=convChat()||{};return route()==='xp'||route()==='team'?String(c.name||T('Student','छात्र')).split(/\s+/)[0]:(consById(c.consId)?.name||c.cons||T('ConsultBaat team','ConsultBaat टीम'))};
const ini2=n=>esc(String(n).trim().split(/\s+/).slice(0,2).map(x=>[...x][0]||'').join('').toUpperCase());
/* घंटी: फ़ोन इजाज़त दे तो आवाज़ और vibration */
let ringT=null,ringA=null;
function ringOn(out){ringOff();try{ringA=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
  const beep=()=>{try{if(!out)navigator.vibrate?.([400,200,400]);if(!ringA||ringA.state!=='running')return;for(const [f,t] of out?[[425,0]]:[[660,0],[880,.22],[660,.44]]){const o=ringA.createOscillator(),g=ringA.createGain();o.frequency.value=f;g.gain.setValueAtTime(out?.05:.14,ringA.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ringA.currentTime+t+(out?.9:.2));o.connect(g).connect(ringA.destination);o.start(ringA.currentTime+t);o.stop(ringA.currentTime+t+1)}}catch(e){}};
  setTimeout(beep,60);ringT=setInterval(beep,out?3000:1800)}
function ringOff(){clearInterval(ringT);ringT=null;try{navigator.vibrate?.(0)}catch(e){}try{ringA&&ringA.close()}catch(e){}ringA=null}
function vcUi(aud){
  let V=$('#vcall');if(V)return V;
  V=document.createElement('div');V.id='vcall';if(aud)V.className='aud';
  const nm=callWith();
  V.innerHTML=`<video id="vremote" autoplay playsinline></video><video id="vlocal" autoplay playsinline muted></video><div class="vwho"><span class="vav">${ini2(nm)}</span><b>${esc(nm)}</b><span id="vstat"></span><span id="vtime"></span></div>
   <div class="vbar"><button class="vbtn" data-vmic aria-label="Mic">${ICO(I_MIC,26)}</button><button class="vbtn" data-vcam aria-label="Camera">${ICO(I_CAM,26)}</button><button class="vbtn vend" data-vend aria-label="${T('End','ख़त्म करें')}">${ICO(I_TEL,28)}</button></div>`;
  document.body.appendChild(V);document.body.classList.add('incall');return V;
}
function setVcStatus(t){const e=$('#vstat');if(e)e.textContent=t}
async function vcMedia(aud){
  if(aud)return navigator.mediaDevices.getUserMedia({audio:true});
  try{return await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:true})}
  catch(e){try{return await navigator.mediaDevices.getUserMedia({audio:true})}catch(e2){throw e}}
}
function vcPc(cid,role,at){
  const pc=new RTCPeerConnection(ICE);
  pc.onicecandidate=e=>{if(e.candidate)db.collection('calls/'+cid+'/c').add({r:role,k:at,c:JSON.stringify(e.candidate.toJSON())}).catch(()=>{})};
  pc.ontrack=e=>{const v=$('#vremote');if(v&&v.srcObject!==e.streams[0]){v.srcObject=e.streams[0];setVcStatus('')}};
  pc.onconnectionstatechange=()=>{const s=pc.connectionState;if(s==='connected'){ringOff();clearTimeout(vcNo);setVcStatus('');$('#vcall')?.classList.add('talk');const t=$('#vtime');if(t&&!t.dataset.since)t.dataset.since=Date.now();sessTick()}else if(s==='failed')setVcStatus(T('Could not connect. Check internet, or use the meeting link.','जुड़ नहीं सका। Internet देखें, या meeting link इस्तेमाल करें।'))};
  const seen=new Set();
  const un=db.collection('calls/'+cid+'/c').onSnapshot(q=>{q.docs.forEach(d=>{const x=d.data();if(x.k!==at||x.r===role||seen.has(d.id))return;seen.add(d.id);try{pc.addIceCandidate(JSON.parse(x.c)).catch(()=>{})}catch(e){}})},()=>{});
  return {pc,un};
}
const vidOk=c=>!!c&&((isOpen(c)&&c.sessKind==='sess')||(c.live&&c.liveKind==='video'));
const convChat=()=>route()==='xp'?(xp.inbox||[]).find(x=>x.id===xp.cid):route()==='team'?(team.inbox||[]).find(x=>x.id===team.cid):mine.chat;
const vidNo=()=>toast(T('Calls are only for a paid session.','Call सिर्फ़ paid सेशन में होती है।'),3500);
/* expert / टीम: call या link */
function videoPanel(){
  const E=$('#tsendf');if(!E)return;
  if(!vidOk(convChat())){const x=myCons();E.innerHTML=`<div class="panel pptbox" style="margin-top:12px"><div class="ppth"><b>📹 ${T('Calls are for paid sessions','Call paid सेशन में होती है')}</b><button type="button" class="btn s o" data-vopt="x">✖ ${T('Close','बंद करें')}</button></div>
    <p>${T('This student is in a free chat. Once they book a session or a paid video starts, the call button opens here.','यह छात्र मुफ़्त chat में है। सेशन Book होते ही या paid video शुरू होते ही यहाँ call का बटन खुल जाएगा।')}</p>
    ${route()==='xp'&&x&&!(+x.sFee>0)?`<p class="note">⚠️ ${T('Your session fee is not set, so students cannot book you. Set it on your dashboard under "My session fee".','आपकी सेशन fee तय नहीं है, इसलिए छात्र आपको Book नहीं कर सकते। डैशबोर्ड पर "मेरी सेशन fee" में भरें।')}</p>`:''}
    <button type="button" class="btn y vbig" data-vask>💬 ${T('Tell the student how to book a call','छात्र को बताएँ कि call कैसे Book करें')}</button></div>`;return}
  E.innerHTML=`<div class="panel pptbox" style="margin-top:12px"><div class="ppth"><b>📹 ${T('Video or voice call','Video या आवाज़ वाली call')}</b><button type="button" class="btn s o" data-vopt="x">✖ ${T('Close','बंद करें')}</button></div>
   <button type="button" class="btn ok vbig" data-vcall>📹 ${T('Video call now, inside the app','अभी Video call करें, app में ही')}</button><button type="button" class="btn d vbig" data-vcall="aud">📞 ${T('Voice call only','सिर्फ़ आवाज़ वाली call')}</button><p class="m">${T('It rings on the student\'s phone at once if their app is open.','छात्र का app खुला हो तो उसके फ़ोन पर तुरंत call आएगी।')}</p>
   <button type="button" class="btn y vbig" data-vlink>🔗 ${T('Send a video link','Video link भेजें')}</button><p class="m">${T('Goes into the chat; both of you open it. You may be asked to sign in with Google once to start the room.','Chat में जाएगा; दोनों उसे खोलें। शुरू करने के लिए आपसे एक बार Google login माँगा जा सकता है।')}</p>
   <label class="f" for="vl-own">${T('Or paste your Google Meet link','या अपना Google Meet link डालें')}</label><input class="in" id="vl-own" maxlength="200" placeholder="https://meet.google.com/..."></div>`;
}
async function askInv(k){
  const cid=callCid();if(!cid||vlBusy)return;vlBusy=true;$('#tsendf').innerHTML='';
  const bk=k!=='enq';
  try{await withTimeout(pushMsg(cid,callRole(),bk?`${BK_INV}: Expert से call / video call पर बात करने के लिए नीचे का button दबाकर सेशन Book करें। Chat मुफ़्त रहेगी।\nBook a session with the button below to talk on a voice or video call. Chat stays free.`
    :`${EQ_INV}: नीचे का button दबाकर अपनी जानकारी भरें, ताकि हम सही मार्गदर्शन दे सकें।\nPlease fill in your details with the button below so that we can guide you better.`));toast(T('Sent ✓','भेज दिया ✓'))}
  catch(e){toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}finally{vlBusy=false}
}
let vlBusy=false;
async function sendVideoLink(){
  const c=convChat(),cid=callCid();if(!cid||vlBusy)return;if(!vidOk(c))return vidNo();
  const own=($('#vl-own')?.value||'').trim();if(own&&!/^https:\/\/meet\.google\.com\/[a-z-]{6,40}(\?\S*)?$/i.test(own))return toast(T('Paste a Google Meet link, or leave the box empty.','Google Meet का link डालें, या डिब्बा ख़ाली छोड़ें।'));
  const room=[...crypto.getRandomValues(new Uint8Array(14))].map(x=>'abcdefghjkmnpqrstuvwxyz'[x%23]).join('');
  vlBusy=true;
  try{await withTimeout(pushMsg(cid,callRole(),`📹 ${T('Join the ConsultBaat video call','ConsultBaat Video Call से जुड़ें')}:\n${own||'https://meet.jit.si/ConsultBaat-'+room}`));$('#tsendf').innerHTML='';toast(T('Video link sent ✓','Video link भेज दिया ✓'))}
  catch(e){console.warn(e);toast(T('Not sent, try again','नहीं गया, फिर कोशिश करें'))}finally{vlBusy=false}
}
/* Call सिर्फ़ paid: छात्र यहीं से सेशन book करे या मिनट वाली video माँगे */
function callSheet(bk){
  const E=$('#tsendf');if(!E)return;if(PLAY){E.innerHTML=`<div class="panel pptbox" id="csheet"><div class="ppth"><b>📅 ${T('1-to-1 session','1-to-1 सेशन')}</b><button type="button" class="btn s o" data-vopt="x">✖ ${T('Close','बंद करें')}</button></div>${playReq()}</div>`;return};const c=mine.chat||{},cat=c.cat||chat.sel.cat,bal=mine.wallet?.bal||0,me1=c.consId||chat.sel.cons?.id,
    ex=(cons?consActive():[]).filter(x=>+x.sFee>0).sort((a,b)=>(b.id===me1)-(a.id===me1)).slice(0,6);
  E.innerHTML=`<div class="panel pptbox" id="csheet"><div class="ppth"><b>${bk===1?'📅 '+T('Book a session','सेशन Book करें'):'📹 '+T('Video / voice call','Video / आवाज़ वाली call')}</b><button type="button" class="btn s o" data-vopt="x">✖ ${T('Close','बंद करें')}</button></div>
   <p>${FREE()?T('Chat is free. A call with an expert is paid.','Chat मुफ़्त है। Expert से call paid है।'):T('A call needs a paid session.','Call के लिए paid सेशन चाहिए।')} <a href="#plans">👛 Wallet: <b>${rupee(bal)}</b> · ${T('Recharge','Recharge करें')}</a></p>
   ${c.liveReq&&!c.live?`<div class="note">⏳ ${T('Your video request has gone. Nothing is deducted until the expert starts.','आपकी video request जा चुकी है। Expert के शुरू करने तक कुछ नहीं कटेगा।')}<br><button type="button" class="btn s o" style="margin-top:8px" data-lcancel>${T('Cancel request','Request रद्द करें')}</button></div>`:`
   ${ex.length?`<h3 class="subh">📅 ${T('Book a full session','पूरा सेशन Book करें')}</h3>${ex.map(x=>`<div class="mrow" style="margin-bottom:8px">${avatar(x)}<div style="flex:1;min-width:0"><b>${esc(x.name)}</b><div class="m">${+x.sMin||30} ${T('min · chat, voice and video','मिनट · chat, आवाज़ और video')}</div></div><button type="button" class="btn s y" data-book="${esc(x.id)}">${T('Book','Book करें')} ${rupee(+x.sFee)}</button></div>`).join('')}`:''}
   ${LVE()?`   <h3 class="subh">⏱ ${T('Or pay by the minute','या मिनट के हिसाब से')}</h3><p class="m">${T('Paid from your wallet only for the time you talk.','जितनी देर बात, उतना ही Wallet से कटेगा।')}</p>
   <div class="chips">${CATS.map(([k,i,t])=>`<button type="button" class="chip ${cat===k?'on':''}" data-ccat="${k}">${i} ${L(t)} · ${rupee(rate(k,'video'))}${T('/min','/मिनट')}</button>`).join('')}</div>
   ${cat?`<button type="button" class="btn ok vbig" data-lreq="video">📹 ${T('Ask for a video call','Video call माँगें')} · ${rupee(rate(cat,'video'))}${T('/min','/मिनट')}</button>`:`<p class="m">${T('Choose who you are to continue.','आगे के लिए चुनें, आप कौन हैं।')}</p>`}`:soonBox()}`}</div>`;
  if(!phone()||!$('.chat.full'))E.scrollIntoView({block:'start',behavior:'smooth'});
}
/* छात्र: paid सेशन में सीधे call */
async function stuVideo(aud){return vidOk(mine.chat)?startCall(aud):callSheet()}
async function startCall(aud){
  const cid=callCid(),role=callRole();if(!cid||vc)return;if(!vidOk(convChat()))return vidNo();if($('#tsendf'))$('#tsendf').innerHTML='';
  if(!navigator.mediaDevices?.getUserMedia)return toast(T('This browser cannot make video calls. Use Chrome or Safari.','यह browser video call नहीं कर सकता। Chrome या Safari इस्तेमाल करें।'));
  vcWatch.pending=null;vcUi(aud);setVcStatus(aud?T('Starting…','शुरू हो रहा है…'):T('Starting camera…','Camera चालू हो रहा है…'));
  try{
    const local=await vcMedia(aud);$('#vlocal').srcObject=local;
    const at=Date.now(),{pc,un}=vcPc(cid,role,at);vc={cid,role,at,pc,un,local,caller:true};
    local.getTracks().forEach(t=>pc.addTrack(t,local));
    const off=await pc.createOffer();await pc.setLocalDescription(off);
    const by=role==='s'?String(meName()).split(/\s+/)[0]:role==='t'?T('ConsultBaat team','ConsultBaat टीम'):(myCons()?.name||T('Your expert','आपका expert'));
    await withTimeout(db.doc('calls/'+cid).set({offer:JSON.stringify(off),answer:'',from:role,at,end:0,by:String(by).slice(0,60)}));
    setVcStatus(T('Ringing…','घंटी जा रही है…'));ringOn(1);clearTimeout(vcNo);vcNo=setTimeout(()=>{if(vc&&vc.at===at&&!vc.answered){db.doc('calls/'+cid).set({end:Date.now()},true).catch(()=>{});endCall(true,T('No answer. Send a message in the chat.','जवाब नहीं मिला। Chat में संदेश भेज दें।'))}},75000);
    pushMsg(cid,role,(aud?'📞 ':'📹 ')+T('I am calling you here. Open the app and press "Answer".','मैं यहीं call कर रहा/रही हूँ। App खोलकर "उठाएँ" दबाएँ।')).catch(()=>{});
  }catch(e){console.warn(e);endCall(true,T('Could not start the call. Allow camera and microphone.','Call शुरू नहीं हुई। Camera और Microphone की इजाज़त दें।'))}
}
async function joinCall(){
  const p=vcWatch.pending;if(!p||vc)return;ringOff();$('#vring')?.remove();
  const aud=audOnly(p.doc);vcUi(aud);setVcStatus(T('Joining…','जुड़ रहे हैं…'));
  try{
    const local=await vcMedia(aud);$('#vlocal').srcObject=local;
    const at=p.doc.at,{pc,un}=vcPc(p.cid,p.role,at);vc={cid:p.cid,role:p.role,at,pc,un,local,caller:false};
    local.getTracks().forEach(t=>pc.addTrack(t,local));
    await pc.setRemoteDescription(JSON.parse(p.doc.offer));
    const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
    await withTimeout(db.doc('calls/'+p.cid).set({answer:JSON.stringify(ans)},true));
  }catch(e){console.warn(e);endCall(true,T('Could not join. Allow camera and microphone.','जुड़ नहीं सके। Camera और Microphone की इजाज़त दें।'))}
}
function sessTick(){const c=convChat();if(callRole()==='e'&&c?.sessKind==='sess'&&!c.sessGo&&isOpen(c))db.doc('chats/'+xp.cid).set({sessGo:Date.now()},true).catch(e=>console.warn(e))}
let vcBad=0;
setInterval(()=>{if(!vc||vc.role==='t'){vcBad=0;return}
  const c=convChat();if(!c)return;const end=c.sessKind==='sess'&&c.sessGo&&!c.live?freeEnd(c):0;
  if(end&&!vc.warn&&end-Date.now()<120000&&end>Date.now()){vc.warn=1;setVcStatus(T('⏳ 2 minutes left','⏳ 2 मिनट बाकी'))}
  if(vidOk(c)){vcBad=0;return}
  if(++vcBad>=4){vcBad=0;const id=vc.cid;endCall(true,T('The paid time is over, so the call ended. ','Paid समय पूरा हुआ, इसलिए call बंद हुई।'));db.doc('calls/'+id).set({end:Date.now()},true).catch(()=>{})}
},5000);
function toggleTrack(kind,b){if(!vc)return;const tr=vc.local.getTracks().filter(t=>t.kind===kind);tr.forEach(t=>t.enabled=!t.enabled);b.classList.toggle('off',tr.length&&!tr[0].enabled)}
function endCall(quiet,msg){
  ringOff();clearTimeout(vcNo);
  const p=vcWatch.pending;
  if(!vc&&p&&!quiet){db.doc('calls/'+p.cid).set({end:Date.now()},true).catch(()=>{});vcWatch.pending=null;$('#vring')?.remove();return}
  $('#vring')?.remove();
  if(vc){const {cid,pc,un,local}=vc;try{un&&un()}catch(e){}try{pc.close()}catch(e){}local&&local.getTracks().forEach(t=>t.stop());
    if(!quiet||msg===undefined)db.doc('calls/'+cid).set({end:Date.now()},true).catch(()=>{});vc=null}
  vcWatch.pending=null;$('#vcall')?.remove();document.body.classList.remove('incall');if(msg)toast(msg);
}
/* ---------- ConsultBaat AI: टीम offline हो तो Gemini (Firebase AI Logic, free tier) जवाब देता है ---------- */
const AI_DAY_MAX=25,AI_SESS_MAX=12;
const aiUsed=()=>{const c=mine.chat||{};return (chat.msgs||[]).filter(m=>m.by==='ai'&&(m.at||0)>=(c.sessAt||0)&&!parseTag(m.t)&&(isRep(m)||!parseHelp(m.t))&&!/#experts$/.test(m.t)).length};
// AI सभी छात्रों के लिए (Class 10/12 भी); 11 सवाल, 12वाँ जवाब = बातचीत की report + टेस्ट, फिर Enquiry form
const aiFor=c=>!!c;
const humanRecent=c=>(chat.msgs||[]).some(m=>(m.by==='t'||m.by==='e')&&(m.at||0)>=(c?.sessAt||0)&&(m.at||0)>Date.now()-15*60000);
const aiQuiet=c=>!c||paySid(c)>0||c.sessKind==='sess'||humanRecent(c)||(!!c.consId&&(consLive(consById(c.consId))||consBusy(consById(c.consId))));
const enqUrl=()=>location.origin+location.pathname+'#enquiry';
const enqLine=()=>mine.enq?'':'\n📝 '+T('To let our expert contact you, fill the Enquiry form: ','हमारा expert आपसे संपर्क कर सके, इसके लिए Enquiry form भरें: ')+enqUrl();
function aiCount(add){const k='pathora_ai_'+new Date().toISOString().slice(0,10);const n=+(localStorage.getItem(k)||0)+(add||0);if(add)localStorage.setItem(k,n);return n}
let aiMod=null,aiAlt=null;
// Settings वाला model; Google उसे बंद कर दे (404 / not found) तो अपने-आप यह नया model
const AI_FALLBACK='gemini-3.5-flash-lite';
const aiName=()=>aiAlt||site.aiModel||'gemini-2.5-flash';
const aiGone=e=>/\b404\b|not[ _-]?found|is not supported|deprecated|retired/i.test(String(e&&e.message||e));
async function aiLoad(){
  await appCheckReady;
  if(firebaseConfig.appCheckKey&&!appCheck)throw new Error('App Check: could not load');
  if(appCheck)try{await withTimeout(appCheck.m.getToken(appCheck.ac),15000)}catch(e){throw new Error('App Check token: '+String(e&&(e.code||e.message)||e).slice(0,120))}
  if(!aiMod){const m=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-ai.js');aiMod={m,ai:m.getAI(fbApp,{backend:new m.GoogleAIBackend()})}}
  return aiMod;
}
async function aiGen(opts,req){
  const {m,ai}=await aiLoad();
  const go=()=>withTimeout(m.getGenerativeModel(ai,{...opts,model:aiName()}).generateContent(req),45000);
  try{return await go()}catch(e){
    if(!aiAlt&&aiName()!==AI_FALLBACK&&aiGone(e)){console.warn('AI model',aiName(),'unavailable, trying',AI_FALLBACK,e);aiAlt=AI_FALLBACK;return go()}
    throw e;
  }
}
// टीम को असली वजह दिखे, ताकि Console में क्या ठीक करना है पता चले
function aiWhy(e){
  const x=String(e&&e.message||e);
  if(/app.?check/i.test(x))return x.slice(0,160);
  if(/api.?not.?enabled|has not been used|SERVICE_DISABLED|firebasevertexai/i.test(x))return 'Firebase AI Logic is not enabled for this project';
  if(/quota|429|RESOURCE_EXHAUSTED/i.test(x))return 'Gemini free-tier limit reached';
  if(aiGone(e))return 'AI model "'+aiName()+'" not available: change it in Settings';
  return x.slice(0,160);
}
function aiSystem(){
  const c=mine.chat||{},who=L((CATS.find(x=>x[0]===c.cat)||[0,0,['','']])[2]);
  return `You are "ConsultBaat AI", the assistant of ConsultBaat, an Indian all-in-one guidance and consulting app for students, young people and families (tagline: Career • Clarity • Direction; "Can't see the way? Aao, baat karein.").
ConsultBaat helps with ALL of these areas, so never say ConsultBaat is only for career or refuse a topic because it is not about career: education and career (stream, courses, colleges, coaching), admissions and entrance exams, government jobs and defence, love and relationships (relationships, marriage, family issues), wellness (stress, sleep, motivation, healthy habits), life and personal growth (goals, confidence, decisions), business and jobs, and agriculture.
For any of these, listen with care and give warm, practical, respectful guidance, and say a ConsultBaat expert for that area can help further.
The human ConsultBaat team or expert is not in this chat right now. You may send at most ${AI_SESS_MAX} replies in this session; this is reply ${aiUsed()+1} of ${AI_SESS_MAX}.
Your job: give a short helpful answer to whatever they ask AND collect their basic details so the team understands them and can give them a session slot with the right expert:
1) name, class / qualification and city; 2) what they need help with (their problem or interest; for career: target exam or course);
3) their career goal for the next few years; 4) what they want in life (e.g. stable income, family, respect, freedom, service);
5) preferred day and time for a session, and whether they want chat, phone call or video call.
HOW TO TALK: this is a real conversation, like a caring counsellor. They write, you reply in 1 to 3 short sentences to exactly what they said, then ask ONE counter question that follows from their answer; then the next one. Never give a long list of options, courses or books while you are still finding out about them. Do not ask again for details already given.
First find out: who they are now (class / stream / degree or work), what truly interests them, what they want to become or solve, what they have tried or what is stopping them, and any limit (marks, money, family). Name, city and session time are optional: ask only if it fits naturally.
${aiLast()?'This is your LAST reply. Do not ask any question. Close warmly in one or two sentences and say a ConsultBaat expert can help further.':repDone()?'\nGuides and a test chosen for them were already sent in this chat. Continue the talk normally.':''}${c.cat==='school'?'\nThis student is in Class 10 or 12 and may be under 18: keep everything age-appropriate and simple, encourage them to involve their parents in big decisions, and never ask for personal details beyond name, class, city and interests.':!c.cat?'\nYou do not know yet who this student is. In your first reply also ask, as your one question, whether they are in Class 10/12, after graduation, or working. Until they tell you, treat them as possibly under 18: keep everything age-appropriate and encourage involving parents in big decisions.':''}
Student: ${who||'unknown'}. Topic: ${c.topic||'general guidance'}.${c.cons?' They asked for the expert '+c.cons+'.':''}
${aiLast()?'':`If they asked a direct question, answer it briefly first, then ask your one counter question. Do not offer guides, tests or books yourself: the app sends the right ones after the conversation.
${newN()<2?'You do not know enough yet: ask your counter question.':`When you are satisfied that you clearly know who they are, what they want and what is stopping them (usually after 3 to 6 of their answers), do NOT ask another question: write one or two warm sentences saying you have understood them and are now choosing the right guides and test for them, and put [ready] alone on the last line. If something important is still unclear, ask one more counter question and do not write [ready].${newN()>=6?' You have asked enough now: finish with [ready] in this reply.':''}`}
Never write a report, summary or analysis of the student in the chat. If they ask for one, say it is made by itself after this conversation and opens in "My report" in their profile.`} Never write links or file names yourself.
Reply in ${LANG==='hi'?'simple Hindi (Devanagari; English words for exam and course names are fine)':'simple English'}, unless the student writes in another language; then use theirs (Hinglish is fine).
Be warm, practical and short (under 60 words while you are still asking questions): when you advise, keep it suited to India (for career: exams, eligibility, coaching vs self-study, colleges, timelines, free resources; for relationships, wellness or life: kind, balanced, practical suggestions). Ask one question if you need details.
Write plain text only: no markdown, no ** or # symbols; use simple lines or • bullets.
Never promise results, ranks or jobs. Do not invent facts, dates, fees or cut-offs; if unsure say so and say a ConsultBaat expert will confirm.
Never ask for phone numbers, addresses, passwords, OTPs or payment details. For prices, plans or payments, ${PLAY?'say the team will tell them; never give a price, a payment method or a wallet':'say they are on the Wallet page and the team will help'}.
You are an AI, not a human; say so if asked. For health, legal or money matters give general information and suggest a doctor or professional for diagnosis, medicines or legal steps. In relationship matters stay respectful and non-judgmental, never encourage anything unsafe or illegal, and for anyone under 18 keep it age-appropriate and encourage involving parents or a trusted adult.
If a test result (📊) is in the chat: say in one or two lines what it means for them, and that the full report with a 30-day plan is already open to them for free. If they want more help, they can book a 1-to-1 session with a ConsultBaat expert.
If the student mentions self-harm, abuse or danger, reply with care and share: Tele-MANAS 14416 (free, 24x7) and emergency 112, and tell them a team member will contact them.`;
}
/* AI की बातचीत: 11 सवाल, 12वाँ जवाब report (या छात्र पहले "report" माँगे) */
const aiSessMsgs=()=>(chat.msgs||[]).filter(m=>!m.p&&(m.at||0)>=(mine.chat?.sessAt||0));
const RISK=/suicid|self.?harm|kill myself|hurt myself|marna chah|mar ja(?:u|na)|jaan de|आत्महत्या|ख़ुदकुशी|खुदकुशी|मरना चाह|मर जा|जान दे|जीना नहीं|abuse|मारपीट|छेड़/i;
// report वाला जवाब: 12वाँ जवाब, छात्र ख़ुद माँगे, या 2-3 सवाल के बाद ही chat छोड़ दे (autoRep)। जल्दी वाली report के बाद भी बातचीत चलती रहती है
let repNow=false,repT=0;const repTried=new Set();
const MYTAG='[myrep]',isMine=m=>m.by==='ai'&&String(m.t).endsWith(MYTAG); // छात्र की "मेरी रिपोर्ट": chat में नहीं, #report पर दिखती है
const isRep=m=>m.by==='ai'&&(!!parseHelp(m.t)?.r||String(m.t).startsWith('📋'));
const repDone=()=>aiSessMsgs().some(isRep);
const stuN=()=>aiSessMsgs().filter(m=>m.by==='s'&&!parseTag(m.t)).length;
const aiLast=()=>{const n=aiUsed();if(n>=AI_SESS_MAX)return false;if(repNow||n+1>=AI_SESS_MAX||(!repDone()&&newN()>=8))return true;
  const c=mine.chat||{},done=repDone();if(n>=2&&!done&&c.sessKind==='free'&&!FREE()&&freeEnd(c)-Date.now()<90000)return true;
  const m=aiSessMsgs().filter(m=>m.by==='s').pop();return stuN()>=2&&!!m&&/\breport\b|रिपोर्ट/i.test(m.t)&&(done?/\b(new|nayi|nai|phir|fir|dobara|again|update)\b|नई|फिर|दोबारा/i:/\b(do|de|dedo|dena|dijiye|bana\w*|chahiye|send|give|make|ready|now|abhi|my|meri)\b|दो|दे|बना|चाहिए|अभी|मेरी/i).test(m.t)};
/* पिछली report के बाद छात्र के कितने नए संदेश; 2 पर बटन दिखे, अपने-आप नई report 4 पर */
const newN=()=>{const S=aiSessMsgs(),i=S.findLastIndex(isRep);return S.slice(i+1).filter(m=>m.by==='s'&&!parseTag(m.t)).length};
const autoDue=()=>repDue()&&(!repDone()||newN()>=4);
const repDue=()=>{const c=mine.chat;return !!(site.aiOn&&uid&&c&&chat.msgs&&isOpen(c)&&!c.live&&!aiQuiet(c)&&aiUsed()>=1&&aiUsed()<AI_SESS_MAX&&newN()>=2&&!aiSessMsgs().some(m=>m.by==='s'&&RISK.test(m.t)))};
const repKey=()=>uid+':'+(mine.chat?.sessAt||0)+':'+aiSessMsgs().filter(isRep).length;
async function autoRep(byHand){
  const k=repKey();if(aiBusy||!(byHand?repDue():autoDue())||(!byHand&&repTried.has(k)))return;
  repTried.add(k);repNow=true;const at=Date.now();let a;
  try{a=await maybeAI(!byHand)}finally{repNow=false}
  // AI जवाब न दे सके तब भी बातचीत के हिसाब से guide, टेस्ट और किताब मिलें
  if(!a&&uid&&chat.msgs&&isOpen(mine.chat)&&!aiSessMsgs().some(m=>parseHelp(m.t)))try{await withTimeout(Promise.all([loadPpt(),loadTests()]),12000);const o=recPick(null,recCands(1));if(o.p.length||o.x.length||o.b.length)await aiSay(recMsg(o,1))}catch(e){console.warn('recs',e)}
  // इस बीच छात्र ने कुछ लिखा हो तो उसका जवाब भी दें
  const m=(chat.msgs||[]).filter(m=>m.by==='s').pop();if(m&&(m.at||0)>at)maybeAI().then(a=>autoHelp(m.t,a));
}
/* जवाब दिखने के क़रीब 15 सेकंड बाद तक छात्र कुछ न लिखे (3 सेकंड जवाब छपने के), या अधूरी chat दोबारा खोले: report अपने-आप। लिख रहा हो तो रुकें */
const REP_IDLE=18000;
// पहली ही बात के बाद छात्र रुक जाए: उसी विषय की 1-3 guide और एक टेस्ट (सेशन में एक बार)
const oneDue=()=>{const c=mine.chat;return !!(site.aiOn&&uid&&c&&chat.msgs&&isOpen(c)&&!c.live&&!aiQuiet(c)&&aiUsed()>=1&&stuN()===1&&!repDone()&&!aiSessMsgs().some(m=>parseHelp(m.t)||(m.by==='s'&&RISK.test(m.t))))};
const ONEP={c12:['decide-career'],c10:['top-10-stream-test'],grad:['govt-private','fresher-first-job']};
async function oneHelp(){
  if(aiBusy||!oneDue())return;const u=uid;try{await withTimeout(Promise.all([loadPpt(),loadTests()]),12000)}catch(e){return}
  if(uid!==u||aiBusy||!oneDue()||$('#cin')?.value)return;const q=lastQ();if(smallTalk(q))return;
  const g=genHelp(q),p=(g?ONEP[g.k]||g.p.slice(0,3):pptSuggest(ppts,bare(q)).map(x=>x.id)).filter(helpOk);if(!p.length)return;
  const x=g?g.x:pptSuggest(TS.map(t=>t.g),bare(q)).map(t=>t.id).find(helpOk)||'';
  await aiSay(recMsg({p,x:x?[x]:[],b:[]})).catch(e=>console.warn('help',e));
}
function repTimer(){clearTimeout(repT);if(!autoDue()&&!oneDue())return;const l=(chat.msgs||[]).at(-1);repT=setTimeout(()=>$('#cin')?.value?repTimer():autoDue()?autoRep():oneHelp(),Math.max(4000,REP_IDLE-(Date.now()-(l?.at||0))))}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&route()==='chat')autoRep()});
/* पहले पूरी बातचीत (एक-एक counter सवाल), फिर report, उसकी जाँच, और report के हिसाब से guide (PPT/PDF), टेस्ट और किताबें।
   बीच में सिर्फ़ तब, जब छात्र ख़ुद माँगे या पहली बात के बाद रुक जाए। tag: [help:guide,guide|test|book,book|r] (r = report के बाद) */
const HTAG=/\n?\[help:([a-z0-9-]*(?:,[a-z0-9-]+)*)\|([a-z0-9]*(?:,[a-z0-9]+)*)(?:\|([a-z0-9]*(?:,[a-z0-9]+)*)(\|r)?)?\]\s*$/;
const parseHelp=t=>{const m=String(t||'').match(HTAG);return m?{p:m[1]?m[1].split(','):[],x:m[2]?m[2].split(','):[],b:m[3]?m[3].split(','):[],r:!!m[4],t:String(t).slice(0,m.index)}:null};
/* किताबों की खोज: id नाम से बनती है, ताकि सूची का क्रम बदले तब भी पुराने संदेश सही किताब दिखाएँ */
/* हर किताब किस छात्र के लिए है। छात्र की बातों में इनमें से कोई शब्द न हो तो वह किताब नहीं जाती (NEET वाले को Lucent नहीं) */
const GOVK='ssc cgl chsl mts bank ibps sbi clerk railway rrb ntpc police constable patwari sarkari govt dsssb cds competitive gk एसएससी बैंक रेलवे पुलिस सरकारी पटवारी';
const HABK='habit focus motivation confidence stress mobile phone delay lazy concentration depression overthinking आदत ध्यान मोटिवेशन तनाव मोबाइल आलस आत्मविश्वास';
const BKR=[[/Lucent|ल्यूसेंट|Quantitative|Reasoning|Objective General|Fast Track/,GOVK],[/General Physics/,'jee iit'],[/Concepts of Physics|Fundamentals of Physics|Organic Chemistry/,'neet jee iit pcm pcb physics chemistry mbbs doctor engineer btech नीट जेईई डॉक्टर इंजीनियर'],
 [/Objective Biology|Fingertips/,'neet pcb biology bio mbbs doctor नीट बायो बायोलॉजी डॉक्टर'],[/^Mathematics \(Class/,'jee iit pcm maths nda engineer btech जेईई इंजीनियर'],[/Book Keeping/,'commerce accounts accountancy कॉमर्स'],[/Microeconomics/,'commerce economics कॉमर्स'],
 [/Class 11–12|Exemplar/,'12th 11th 12 11 boards neet jee cuet pcm pcb नीट जेईई'],[/साहित्य का इतिहास|निर्मला|चित्रलेखा/,'arts literature sahitya आर्ट्स साहित्य'],[/Word Power/,'english cuet clat अंग्रेजी'],[/After Gandhi/,'upsc ias history यूपीएससी'],[/डार्क हॉर्स/,'upsc ias यूपीएससी'],[/औघड़|मुसाफ़िर/,'novel kahani upanyas उपन्यास कहानी']];
const BKC={k10:'10th 9th 8th 10',jee:'jee iit pcm engineer btech जेईई इंजीनियर',neet:'neet pcb mbbs doctor नीट डॉक्टर',grad:HABK,govt:'upsc ias ips psc civil ras uppcs hcs यूपीएससी आईएएस',ras:'ras rajasthan rpsc patwari आरएएस राजस्थान पटवारी',uppcs:'uppcs uppsc यूपीपीएससी',hcs:'hcs hssc haryana हरियाणा',dsssb:'dsssb',teach:'teacher teaching ctet reet tet net bed professor शिक्षक टीचर बीएड',com:'invest investing investment stock share finance trading निवेश शेयर',job:'office boss promotion salary interview workplace ऑफिस बॉस इंटरव्यू',biz:'business startup dukan shop बिजनेस दुकान व्यापार',yt:'youtube content creator reels यूट्यूब',all:HABK+' anxiety sad lonely breakup relationship akela अकेला उदास'};
const bkKey=b=>(BKR.find(([re])=>re.test(b.t+' '+b.h))||[0,BKC[b.c]||''])[1];
const bookOk=(g,txt)=>{const W=words(txt),K=norm(g.k).split(' ');return W.some(w=>K.some(k=>w===k||(k.length>3&&w.startsWith(k))))};
let bkL=null;
const bkId=b=>{let h=5381;for(const c of (b.t||b.h)+b.a)h=(h*33^c.codePointAt(0))>>>0;return 'b'+h.toString(36)};
const bkList=()=>bkL||(bkL=prepare(BOOKS.filter((b,i)=>BOOKS.findIndex(x=>bkId(x)===bkId(b))===i).map(b=>({B:b,id:bkId(b),c:b.c,t:[b.t||'',b.h||''],s:[...b.w],b:b.a,k:bkKey(b)}))));
const helpOk=id=>['grad','pro'].includes(mine.chat?.cat)||!['marriage','after-marriage','breakup','love','love-family'].includes(id);
// rep: report के समय सिर्फ़ पिछली report वाली चीज़ें दोबारा नहीं; बातचीत में भेजी guide report में फिर आ सकती है
const helpHad=rep=>new Set(aiSessMsgs().flatMap(m=>{const h=parseHelp(m.t),g=parseTag(m.t);return h?rep&&!h.r?[]:[...h.p,...h.x.map(x=>'t:'+x),...h.b]:g?['t:'+g.id]:[]}));
const recTests=()=>{const sv=tkSaved();return (TS||[]).filter(t=>!sv[t.id]&&helpOk(t.id)&&!aiSessMsgs().some(m=>parseTag(m.t)?.id===t.id))};
// खोज से पहले बोलचाल के आम शब्द हटाएँ, ताकि असली विषय (RAS, NEET, BCom…) से मेल हो
const FILL=/^(card|kharab|aaya|कार्ड|ख़राब|खराब|ghar|par|se|karni|karna|kar|raha|rahi|rahe|hu|hun|report|book|books|kitab|kitabe|kitaben|ppt|pdf|guide|test|bhejo|bhej|send|give|suggest|padhunga|padhungi|padhna|taiyari|tayari|preparation|prepare|pasand|like|want|soch|meri|mera|bas|itna|aur|batao|bana|dijiye|good|achhi|acchi|achha|घर|पर|तैयारी|किताब|किताबें|गाइड|टेस्ट|रिपोर्ट|भेजो|भेजिए|पसंद|सोच|करनी|चाहता|चाहती)$/i;
const bare=q=>String(q||'').split(/[\s,.?!।]+/).filter(w=>w&&!FILL.test(w)).join(' ');
/* "इसके बाद क्या करूँ" जैसे खुले सवाल: उस रास्ते के सारे विकल्प (पढ़ाई, course, सरकारी नौकरी, teaching) की guide और एक टेस्ट।
   एक ही चीज़ पूछी हो (NEET, nursing, SSC…) तो यह सूची नहीं, सिर्फ़ उसी विषय की guide जाती है */
const PATHS={bsc:['top-bsc after-bsc bed-deled teaching ctet scientist biotech data-analyst mca-msc mba ugc-net ssc-cgl bank-po cds afcat upsc-pattern fresher-first-job','aftergrad'],
 bcom:['top-bcom after-bcom ca cma company-secretary mba banker bank-po ibps-clerk ssc-cgl tally-accounts stock-market bed-deled cds upsc-pattern fresher-first-job','aftergrad'],
 btech:['after-btech gate psu-jobs ese ssc-je mba software-eng data-analyst ai-courses cds afcat upsc-pattern fresher-first-job','afterbtech'],
 bca:['top-bca after-bca mca-msc bca-streams web-developer app-developer data-analyst cyber cloud-devops ai-courses mba ssc-cgl bank-po fresher-first-job','aftergrad'],
 bba:['top-bba mba cat-exam hr-career sales-marketing digital-marketing banker bank-po ssc-cgl start-business startup fresher-first-job','aftergrad'],
 ba:['after-ba bed-deled teaching ctet law journalism social-worker ugc-net ssc-cgl bank-po upsc-pattern cds mba fresher-first-job','aftergrad'],
 grad:['govt-private after-ba after-bsc after-bcom after-btech mba bed-deled ssc-cgl bank-po rrb-ntpc upsc-pattern cds fresher-first-job','aftergrad'],
 bio:['top-12-bio top-mbbs pcb-no-neet neet-pattern doctor neet-courses nurse bpharm-vs-nursing pharmacist physio lab-tech ayurveda vet biotech after-bsc bed-deled ssc-chsl after-12-short','pcb12'],
 pcm:['top-12-maths top-btech top-tech pcm-no-jee jee-pattern btech-branches state-eng-exam bca-btech after-bsc bed-deled nda airforce pilot merchant-navy architect ssc-chsl railway after-12-short','pcm12'],
 com:['top-12-commerce top-bba commerce-12 ca company-secretary cma bba after-bcom banker tally-accounts stock-market cuet bed-deled ssc-chsl after-12-short','com12'],
 arts:['top-12-arts arts-12 cuet clat after-ba bed-deled teaching journalism psychologist upsc-early social-worker nda ssc-chsl after-12-short','arts12'],
 c12:['top-12-maths top-12-bio top-12-commerce top-12-arts pcm-no-jee pcb-no-neet commerce-12 arts-12 cuet admission bed-deled ssc-chsl nda delhi-police after-12-short decide-career scholarship','strength'],
 c10:['top-10-stream-test top-10-pcm top-10-pcb top-10-commerce top-10-arts after-10 maths-bio humanities-subjects iti-poly iti-trades lateral-entry ssc-mts decide-career','skill10']};
const PATHRE=[['bsc',/\bbsc\b|बीएससी/i],['bcom',/\bbcom\b|बीकॉम/i],['btech',/\b(?:btech|be)\b(?= (?:ke|k|ho|kar|ki|complete|final|after|baad)|$)|बीटेक/i],['bca',/\bbca\b|बीसीए/i],['bba',/\bbba\b|बीबीए/i],['ba',/\bba\b(?! ?bsc)|बीए(?![ससी])/i],['grad',/\bgraduat\w*|ग्रेजु|स्नातक/i],
 ['c10',/\b(?:10th|class 10|10|tenth|dasvi|dasvin)\b|10वीं|10वी|दसवीं|दसवी/i],['bio',/\b(?:pcb|bio|biology)\b|बायो|जीव ?विज्ञान/i],['pcm',/\bpcm\b|non ?medical|\b12(?:th)?\b.*\bmaths?\b|\bmaths?\b.*\b12(?:th)?\b|पीसीएम|(?:12|बारह).*(?:मैथ|गणित)|(?:मैथ|गणित).*(?:12|बारह)/i],['com',/\bcommerce\b|कॉमर्स|वाणिज्य/i],['arts',/\b(?:arts|humanities)\b|आर्ट्स|कला वर्ग/i],['c12',/\b(?:12th|class 12|12|twelfth|barahvi|barvi|inter)\b|12वीं|12वी|बारहवीं|बारहवी/i]];
const ONE=/\b(?:neet|jee|iit|cuet|nurs\w*|pharm\w*|physio\w*|mbbs|doctor|engineer\w*|upsc|ias|ips|ras|ssc|cgl|chsl|bank\w*|railway|police|army|navy|air ?force|nda|cds|agniveer|teach\w*|bed|ctet|reet|law|llb|clat|ca|cs|cma|mba|msc|mca|pilot|psychology|scholarship|loan|drop\w*|fail|marks|percent|number|nios|iti|polytechnic|diploma|fees?|stress|tension|book\w*|kitab\w*|likes?|pasand)\b|नीट|जेईई|नर्सिंग|फार्मेसी|डॉक्टर|इंजीनियर|यूपीएससी|बैंक|रेलवे|पुलिस|सेना|टीचर|शिक्षक|छात्रवृत्ति|फेल|नंबर|आईटीआई|डिप्लोमा|फीस|तनाव|किताब|पसंद/i;
const OPEN=/kya|what|next|baad|after|option|complete|pass|ho ga(?:yi|ya|i)|khatam|finish|which|kaun|क्या|बाद|पूरी|पूरा|कंप्लीट|पास|हो गई|हो गया|हो गयी|विकल्प|ऑप्शन|कौन/i;
const genHelp=q0=>{const q=norm(q0);if(ONE.test(q)||/\b\d+ ?(?:baje|am|pm)\b|\d+ ?बजे/i.test(q))return null;const h=PATHRE.find(([k,re])=>re.test(q));if(!h)return null;const k=h[0],st=['bio','pcm','com','arts'].includes(k);
  if(!OPEN.test(q)&&!(st&&q.split(' ').length<=5))return null;const [p,x]=PATHS[k];return {p:p.split(' '),x,s:1,k}};
/* छोटा जवाब (नाम, शहर, "हाँ") जिसमें कोई विषय नहीं: इस पर guide / टेस्ट नहीं भेजते */
// guide चुनने में कभी गड़बड़ हो तब भी AI का जवाब न रुके
const safe=f=>{try{return f()}catch(e){console.warn('guide',e);errLog(e);return null}};
const lastQ=()=>String(aiSessMsgs().filter(m=>m.by==='s').pop()?.t||'');
const smallTalk=(q=lastQ())=>{return q.trim().split(/\s+/).length<=3&&!genHelp(q)&&!ASKS.test(q)&&!pptFind(ppts,bare(q)).some(x=>x.sc>=3)&&!pptFind(TS.map(t=>t.g),bare(q)).some(x=>x.sc>=3)};
/* पूरी बातचीत से सबसे क़रीब की चीज़ें; इन्हीं में से AI report के हिसाब से चुनता है */
function recCands(rep){
  const had=helpHad(rep),S=aiSessMsgs().filter(m=>m.by==='s').map(m=>String(m.t)),lq=S.filter(q=>!smallTalk(q)).pop(),gq=lq&&genHelp(lq);
  const I=mine.intake||{},Q=[...S.slice(-14),I.goal,I.want].filter(Boolean),txt=Q.join(' . ');
  const top=(list,n)=>{const M=new Map();for(const q of Q)pptFind(list,bare(q)).slice(0,12).forEach(x=>M.set(x.g,(M.get(x.g)||0)+Math.min(x.sc,12)));return [...M].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([g,v],i,A)=>(g._w=v/A[0][1],g))};
  const P=(ppts||[]).filter(g=>helpOk(g.id)&&!had.has(g.id)),X=recTests().filter(t=>!had.has('t:'+t.id)).map(t=>t.g),first=(ids,L0,A)=>[...new Set([...ids.map(id=>L0.find(g=>g.id===id)).filter(Boolean),...A])];
  const lp=gq||S.map(q=>genHelp(q)).filter(Boolean).pop(),tp=top(P,24); // tp = सबसे मिलती guide, p = उसके साथ छात्र के रास्ते के विकल्प
  return {tp,gp:lp?first(lp.p,P,[]):[],p:[...new Set([...tp,...(lp?first(lp.p,P,[]):[])])].slice(0,36),x:[...new Set([...first([lp?.x].filter(Boolean),X,top(X,8)),...X.filter(g=>['strength','goal'].includes(g.id))])],b:top(bkList().filter(g=>!had.has(g.id)&&bookOk(g,txt)),12)};
}
/* बातचीत का विश्लेषण: report सिर्फ़ टीम और छात्र के चुने expert के लिए (छात्र को नहीं दिखती); छात्र को ज़रूरत जितनी guide, टेस्ट और किताबें */
const oneLn=(x,n)=>aiClean(String(x||'').replace(/\*\*|__/g,'').replace(/\[[^\]]*\]?/g,'')).replace(/\s+/g,' ').trim().slice(0,n);
// report कहाँ जाती है: aireps (टीम + छात्र का चुना expert), और टीम की Student File
// टेस्ट पूरा होते ही उसका नतीजा भी उसी विश्लेषण में जुड़े
function repTest(t,R){
  const I=mine.intake||{},old=String(I.summary||''),ln=`• 📊 टेस्ट "${t.t[1]}": ${report(t,R.a0,{},x=>x[1]||x[0]).gist[0]}`;
  const b=(old.startsWith('•')&&(I.aiAt||0)>=(mine.chat?.sessAt||0)?old.split('\n').filter(x=>!x.startsWith(`• 📊 टेस्ट "${t.t[1]}"`)).join('\n').slice(0,1190-ln.length)+'\n':'')+ln;
  return saveRep(b,{p:[],x:[t.id]}).then(()=>report(t,R.a0,{},L).alert.length?0:repAgain(ln)).catch(e=>console.warn('rep',e));
}
const cutLn=(t,n)=>{t=aiClean(String(t||'').replace(/\*\*|__/g,'').replace(/\[[^\]]*\]?/g,'')).trim();return t.length<=n?t:t.slice(0,n).replace(/\n[^\n]*$/,'')};
async function saveMine(t){t=cutLn(t,900);if(t.length>40)await aiSay('📋 '+T('My report','मेरी रिपोर्ट')+'\n'+t+'\n'+MYTAG)}
// टेस्ट के बाद दोनों report दोबारा बनें, अब टेस्ट के नतीजे के साथ
const getMsgs=()=>new Promise((ok,no)=>{let un;un=db.collection('chats/'+uid+'/msgs').last('at',300,q=>{ok(q.docs.map(d=>d.data()).sort((a,b)=>(a.at||0)-(b.at||0)));setTimeout(()=>un&&un(),0)},no)});
async function repAgain(ln){
  const c=mine.chat;if(!site.aiOn||!uid||!c||!isOpen(c)||c.live||aiQuiet(c)||aiCount()>=AI_DAY_MAX)return;
  const u=uid,M=(await withTimeout(getMsgs())).filter(m=>(m.at||0)>=(c.sessAt||0)),S=M.filter(m=>m.by==='s'&&!parseTag(m.t));if(!S.length||S.some(m=>RISK.test(m.t))||uid!==u)return;
  const rv=await recReview(null,M);aiCount(1);if(uid!==u)return;await saveMine(rv.mine);await saveRep(cutLn(rv.report,1190-ln.length)+'\n'+ln,{p:[],x:[]});if(route()==='report')drawReport();
}
async function saveRep(t,o){
  const r=aiClean(String(t||'').replace(/\*\*|__/g,'')).trim().slice(0,1200);if(r.length<20)return;const at=Date.now(),I=mine.intake||{};
  await Promise.all([db.doc('aireps/'+uid).set({r,at,p:o.p.join(',').slice(0,300),x:o.x.join(',').slice(0,80)}).catch(e=>console.warn('aireps',e)),
    db.doc('intake/'+uid).set({summary:r,aiAt:at,src:I.src||'ai',at:I.at||at},true).catch(e=>console.warn('intake',e))]);
}
async function recReview(C,M=aiSessMsgs()){
  const conv=M.filter(m=>!isMine(m)).filter(m=>!parseHelp(m.t)).slice(-30).map(m=>(m.by==='s'?'Student: ':'Counsellor: ')+String(m.t||'').replace(TAG,'')).join('\n').slice(-7000),ls=(A,f)=>A.map(g=>g.id+' = '+f(g)).join('; ')||'none';
  const prompt=`You are a senior counsellor. Study this chat and do three things in order.
1) "report": a private analysis for the ConsultBaat team and the expert who will talk to this student next. The student will not see this one. Write in simple Hindi (Devanagari; course and exam names in English), 60 to 150 words, one short line each starting with "• ": who they are (name, class / degree, city if told); their real problem; what they are interested in; their goal; what they have tried and their limits (marks, money, family); the direction that seems to fit and why; what the expert should ask or check first. Use only what the student said, leave out a line if they told nothing about it, never guess, stay respectful, and do not label their health or character.
2) Re-check every line of the report against the chat and correct anything the student did not say.
3) From that analysis choose only items this student truly needs for THEIR class, interest and goal. If one is enough choose one; if more are really needed choose more: guides 1 to 5, tests 1 to 2, books 0 to 3, best first. Ignore items that only share a word. Follow what they finally want, not options they rejected.
Books must be for the exact exam or subject they are preparing for. Never choose a general-knowledge or government-exam book for a NEET, JEE, nursing, pharmacy or science student unless they said they want a government exam. If no book on the list truly fits, choose none.
If the chat tells you nothing about them, choose no guides and only a general test.
"mine": the student's own report, shown to them on the "My report" page of the app. Write to them directly and warmly in ${LANG==='hi'?'simple Hindi in Devanagari (exam and course names in English)':'simple English'}, 70 to 130 words, one short line each starting with "• " and a short label with a colon: their situation; what they asked; what they like and what is strong in them; what their test says (only if a "Test result" is in the chat); the direction that seems to fit and why; their next 3 steps; one thing to check first. Base it only on their questions, answers and test. Leave out a line you know nothing about, never guess, never criticise or label them, promise nothing, and if they are in school encourage talking to their parents. Never mention the private analysis.
"say": one or two warm sentences to the student (under 35 words, in ${LANG==='hi'?'simple Hindi in Devanagari':'simple English'} unless they write in another language, then in theirs) saying why you are sending these, for example to start with which one. Never mention a report or analysis in it.
Return JSON: {"report": string, "mine": string, "say": string, "guides": [ids], "tests": [ids], "books": [ids]}. Use only ids from these lists.
Guides: ${ls(C?.p||[],g=>g.t[0])}
Tests: ${ls(C?.x||[],g=>g.T.t[0])}
Books: ${ls(C?.b||[],g=>(g.t[0]||g.t[1])+' ('+(g.s[0]||'')+')')}

Chat:
${conv}`;
  const res=await withTimeout(aiGen({generationConfig:{responseMimeType:'application/json',maxOutputTokens:2600,temperature:0.2}},prompt),30000);
  return JSON.parse(String(res.response.text()).replace(/^```(json)?|```$/g,'').trim());
}
/* j = जाँच का जवाब (सिर्फ़ सूची वाली id मानी जाती है); न मिले तो बातचीत से सबसे मिलती कुछ ही चीज़ें */
function recPick(j,C){
  const f=(a,l,n)=>[...new Set((Array.isArray(a)?a:[]).map(x=>String(x).trim()))].filter(x=>l.some(g=>g.id===x)).slice(0,n);
  if(j&&[j.guides,j.tests,j.books].some(Array.isArray))return {p:f(j.guides,C.p,6),x:f(j.tests,C.x,2),b:f(j.books,C.b,3)};
  const p=C.tp.filter((g,i)=>!i||g._w>.5);
  return {p:(p.length?p:C.gp).slice(0,3).map(g=>g.id),x:C.x.slice(0,1).map(g=>g.id),b:C.b.filter((g,i)=>!i||g._w>.6).slice(0,2).map(g=>g.id)};
}
const recMsg=(o,rep,say)=>`${rep?'🎯 '+(oneLn(say,300)||T('From what you told me, start with these. All free.','आपने जो बताया, उसके हिसाब से पहले ये देखें। सब मुफ़्त।')):'📚 '+T('Free help for your question','आपके सवाल से जुड़ी मुफ़्त मदद')}\n${T('Need more help? Book a 1-to-1 session with our expert.','और मदद चाहिए? हमारे expert के साथ 1-to-1 सेशन बुक करें।')}${rep?' '+T('The expert you choose can see this chat, so you will not have to repeat everything.','आप जिस expert को चुनेंगे, वे यह बातचीत देख सकेंगे, इसलिए सब कुछ दोबारा नहीं बताना पड़ेगा।')+enqLine():''}\n[help:${o.p.join(',')}|${o.x.join(',')}|${o.b.join(',')}${rep?'|r':''}]`;
const helpSent=new Set();
const FQ=[['Tell me first: which class or course are you in, and which subjects (Maths, Biology, Commerce, Arts)?','पहले यह बताइए: आप अभी किस कक्षा या course में हैं, और कौन-से विषय हैं (Maths, Biology, Commerce, Arts)?'],['What do you enjoy most, and what do you want to become? Is there an exam or course in your mind?','आपको सबसे ज़्यादा क्या पसंद है और आप क्या बनना चाहते हैं? कोई परीक्षा या course सोचा है?'],['What is stopping you right now: marks, money, family or confusion? What have you tried so far?','अभी सबसे बड़ी रुकावट क्या है: नंबर, पैसे, परिवार या उलझन? अब तक क्या कोशिश की है?']];
const ASKS=/\b(ppt|pdf|guide|book|books|kitab|kitabe|kitaben|test)\b|पीपीटी|पीडीएफ|गाइड|किताब|टेस्ट/i,ASKV=/\b(do|dedo|dena|dijiye|bhej\w*|chahiye|send|give|suggest\w*|bata\w*|padh\w*|dikha\w*)\b|दो|दीजिए|भेज|चाहिए|बता|पढ़ूँ|पढ़ूं|दिखा/i;
async function autoHelp(q,answered){
  const c=mine.chat;if(!q||!uid||!c||!isOpen(c)||c.live)return;
  const from=c.sessAt||0,u=uid;
  // ख़तरे की बात: AI चले या न चले, helpline हर हाल में दिखे (सेशन में एक बार)
  if(RISK.test(q)){if(helpSent.has(from+'risk'))return;helpSent.add(from+'risk');return aiSay('🤝 '+T('You are not alone.','आप अकेले नहीं हैं।')+' '+L(HELP)).catch(()=>helpSent.delete(from+'risk'))}
  const ask=ASKS.test(q)&&ASKV.test(q);
  if(aiQuiet(c)||answered==='report'||answered==='ready'||answered==='busy')return;
  try{await withTimeout(Promise.all([loadPpt(),loadTests()]),12000)}catch(e){return}
  if(uid!==u)return;
  const got=helpHad(),had=k=>got.has(k)||helpSent.has(from+k);
  if(!ask){ // AI जवाब न दे सका: ये 3 सवाल पूछें, फिर उनके जवाब के हिसाब से guide
    if(answered||repDone()||aiUsed()>=AI_SESS_MAX||aiSessMsgs().some(m=>parseHelp(m.t)))return;
    const M=aiSessMsgs(),S=M.filter(m=>m.by==='s').map(m=>norm(m.t)),nx=FQ.find((f,i)=>!M.some(m=>m.by==='ai'&&f.includes(m.t))&&!(i===0&&S.some(t=>PATHRE.some(([,re])=>re.test(t)))));
    if(nx)return aiSay(L(nx)).catch(e=>console.warn('help',e));
  }
  let o;const C=recCands();
  if(ask){const near=(l,A)=>{const F=pptFind(l,bare(q)).filter(x=>x.sc>=3).map(x=>x.g);return F.length?F:A},txt=aiSessMsgs().filter(m=>m.by==='s').map(m=>m.t).join(' . '),nm=words(bare(q)).filter(w=>w.length>3);
    C.p=near(ppts.filter(g=>helpOk(g.id)),C.tp);C.x=near(recTests().map(t=>t.g),C.x);C.b=near(bkList().filter(g=>bookOk(g,txt)||nm.some(w=>g._t.includes(' '+w))),C.b);
    o={p:C.p.map(g=>g.id).filter(id=>!had(id)).slice(0,3),x:C.x.map(g=>g.id).filter(id=>!had('t:'+id)).slice(0,1),b:C.b.map(g=>g.id).filter(id=>!had(id)).slice(0,3)};
    // जो माँगा वही दें
    const w={p:/\b(ppt|pdf|guide)\b|पीपीटी|पीडीएफ|गाइड/i.test(q),x:/\btest\b|टेस्ट/i.test(q),b:/\b(book|kitab)\w*|किताब/i.test(q)};if(!w.p)o.p=[];if(!w.x)o.x=[];if(!w.b)o.b=[]}
  else o=recPick(null,C);
  if(!o.p.length&&!o.x.length&&!o.b.length)return;
  [...o.p,...o.x.map(x=>'t:'+x),...o.b].forEach(k=>helpSent.add(from+k));
  await aiSay(recMsg(o)).catch(e=>console.warn('help',e));
}
function helpBub(h,side){
  const [a,...b]=h.t.split('\n'),X=h.x.map(tById).filter(Boolean),B=h.b.map(id=>bkList().find(g=>g.id===id)?.B).filter(Boolean),H=t=>`<div style="margin:12px 0 6px"><b>${t}</b></div>`;
  return linkify(a)
   +(X.length?H('🧩 '+T('Test','टेस्ट'))+X.map(x=>side==='s'?`<button type="button" class="btn y stinv" style="margin-bottom:6px" data-tt="${tkSaved()[x.id]?.sent?'res':'inv'}|${x.id}">${tkSaved()[x.id]?.sent?'✅':'📝'} ${esc(L(x.t))}</button>`:`<div>${esc(L(x.t))}</div>`).join(''):'')
   +(h.p.length?H('📊 '+T('Guides (PPT / PDF)','Guide (PPT / PDF)')):'')+(h.p.length>1?`<small class="m">${h.p.length} ${T('guides · swipe to see all →','Guide · सब देखने के लिए खिसकाएँ →')}</small><div class="dkrow">`:'')+h.p.map(id=>{const g=(ppts||[]).find(z=>z.id===id);return deckCard(id,{n:g?L(g.t):T('Guide','Guide'),u:pptUrl(id)})}).join('')+(h.p.length>1?'</div>':'')
   +(B.length?H('📖 '+T('Books to read','पढ़ने लायक किताबें'))+B.map(bCard).join(''):'')
   +(side==='s'?`<div style="margin-top:10px">${linkify(b.join('\n'))}</div>${h.r?`<a class="btn o stinv" style="margin-bottom:8px" href="#report">📋 ${T('See my report','मेरी रिपोर्ट देखें')}</a>`:''}<a class="btn d stinv" href="#book">📅 ${T('Book a 1-to-1 session','1-to-1 सेशन बुक करें')}</a>`:'');
}
const aiSay=t=>db.collection('chats/'+uid+'/msgs').add({t:t.slice(0,1000),by:'ai',at:Date.now(),from:uid});
/* टेस्ट के बाद chat में: क्या निकला और "कैसे करना है" के लिए expert */
function afterTest(t,R){
  if(!site.aiOn||aiQuiet(mine.chat))return;
  if(R.alert.length)return aiSay('🤝 '+T('You are not alone.','आप अकेले नहीं हैं।')+' '+L(HELP));
  const x=L(t.a[R.rank[0]][0]),{list,matched}=matchCons(mine.intake||{});
  return aiSay((t.k==='c'?T(`Your test leans towards “${x}”.`,`आपके टेस्ट में झुकाव “${x}” की तरफ़ है।`):level(R.all)?T(`Your test says to work first on “${x}”.`,`आपके टेस्ट के हिसाब से सबसे पहले “${x}” पर काम करना है।`):T('Your test looks fine overall.','आपका टेस्ट कुल मिलाकर ठीक है।'))
   +'\n'+T('Your full report with a 30-day plan is open now. For more help, book a 1-to-1 session with our expert.','30 दिन के प्लान वाली आपकी पूरी रिपोर्ट खुली है। और मदद चाहिए तो हमारे expert के साथ 1-to-1 सेशन बुक करें।')
   +(FREE()?'\n🎁 '+T('Chat is free right now.','Chat अभी मुफ़्त है।'):'')+(matched&&list.length?'\n👩‍🏫 '+list.slice(0,3).map(c=>c.name).join(', '):'')+`\n👉 ${location.origin+location.pathname}#experts`);
}
function aiHistory(){
  const arr=(chat.msgs||[]).filter(m=>!m.p).slice(-30),out=[];
  for(const m of arr){const role=m.by==='s'?'user':'model',t=String(m.t||'').replace(TAG,'').replace(HTAG,'');if(!t)continue;
    if(out.length&&out[out.length-1].role===role)out[out.length-1].parts[0].text+='\n'+t;else out.push({role,parts:[{text:t}]})}
  while(out.length&&out[0].role!=='user')out.shift();
  return out;
}
// AI के जवाब में भी लंबे फ़ोन नंबर / email / WhatsApp link नहीं (rules यही माँगते हैं)। 14416, 112 जैसे छोटे helpline नंबर बने रहते हैं
const aiClean=t=>String(t).replace(/[0-9](?:[^0-9a-zA-Z]{0,3}[0-9]){9,}/g,'…').replace(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z.]{2,}/gi,'…').replace(/(?:https?:\/\/)?(?:wa\.me|t\.me\/|(?:www\.)?instagram\.com)\S*/gi,'…').replace(/whatsapp|telegram/gi,'chat');
let typ=null;
const typN=m=>typ&&m.by==='ai'&&m.at===typ.at?Math.min(m.t.length,Math.floor((Date.now()-typ.t0)/typ.ms*m.t.length)):-1;
const typCut=(t,n)=>esc(nb(t).slice(0,n).replace(/\S*$/,''));
function typStart(at,t){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const me=typ={at,t0:Date.now(),ms:Math.min(3200,Math.max(500,t.length*14))};
  const tick=()=>{if(typ!==me)return;const e=$('#aityp'),m=(chat.msgs||[]).find(x=>x.by==='ai'&&x.at===at),n=m?typN(m):0;
    if(m&&n>=m.t.length){typ=null;drawMsgs('s');return}
    if(e&&m){e.innerHTML=typCut(m.t,n);const M=$('#msgs');if(M&&M.scrollHeight-M.scrollTop-M.clientHeight<90)M.scrollTop=M.scrollHeight}
    if(Date.now()-me.t0>9000){typ=null;return}setTimeout(tick,40)};setTimeout(tick,40);
}
let aiMiss=false; // AI लिख रहा था तभी छात्र ने और लिखा: उसका जवाब भी दें
async function maybeAI(quiet){
  const c=mine.chat;
  if(aiBusy){aiMiss=true;return 'busy'}
  if(!site.aiOn||!uid||!c||!isOpen(c)||c.live||aiQuiet(c)||!aiFor(c))return;
  if(aiUsed()>=AI_SESS_MAX)return;
  if(aiCount()>=AI_DAY_MAX)return quiet?undefined:toast(T('Today\'s AI limit is over. The team will reply soon.','आज की AI limit पूरी हो गई। टीम जल्द जवाब देगी।'));
  aiBusy=true;aiMiss=false;const byRep=repNow;let seen=0;drawMsgs('s');
  try{
    await new Promise(r=>setTimeout(r,700)); // नया संदेश chat.msgs में आ जाए
    const h=aiHistory();seen=Math.max(0,...(chat.msgs||[]).filter(m=>m.by==='s').map(m=>m.at||0));if(repNow&&h.length&&h[h.length-1].role!=='user')h.push({role:'user',parts:[{text:'(No reply yet.)'}]});if(!h.length||h[h.length-1].role!=='user')return;
    const last=aiLast();await withTimeout(Promise.all([loadTests(),loadPpt()]),last?12000:6000).catch(()=>{});const C=ppts&&TS&&!aiSessMsgs().some(m=>m.by==='s'&&RISK.test(m.t))?safe(()=>recCands(last)):null;
    if(last&&C){ // बातचीत पूरी: विश्लेषण (टीम और expert के लिए), छात्र को सिर्फ़ सही guide, टेस्ट और किताब
      const rv=await recReview(C).catch(e=>{console.warn('review',e);if(aiGone(e)||/quota|429|app.?check/i.test(e))errLog({name:'AI',code:'ai/'+(/app.?check/i.test(e)?'app-check':aiGone(e)?'model-gone':'limit')});return null}),o=safe(()=>recPick(rv,C))||{p:[],x:[],b:[]};aiCount(1);
      [...o.p,...o.x.map(x=>'t:'+x),...o.b].forEach(k=>helpSent.add((c.sessAt||0)+k));
      if(rv){saveRep(rv.report,o);await saveMine(rv.mine).catch(e=>console.warn('mine',e))}await aiSay(recMsg(o,1,rv?.say));
      aiBusy=false;drawMsgs('s');setTimeout(()=>{if(chat.msgs)aiFile().catch(e=>console.warn('AI file',e))},900);return 'report';
    }
    const res=await aiGen({systemInstruction:aiSystem(),generationConfig:{maxOutputTokens:700,temperature:0.6}},{contents:h});
    let t=String(res.response.text()||'').replace(/\*\*|__/g,'').replace(/^#{1,6}\s*/gm,'').replace(/^\s*\*\s+/gm,'• ').trim();const ready=!last&&/\[ready\]?/i.test(t)&&newN()>=3,cl=x=>x.replace(/\[(?:test|result|full|pick|help):[^\]]*\]?|\[ready\]?/gi,'').trim();t=cl(t)||(ready?T('Thank you, I have understood you. I am choosing the right guides and test for you.','धन्यवाद, मैं आपकी बात समझ गया। अब आपके लिए सही guide और टेस्ट चुन रहा हूँ।'):'');if(!t)throw new Error('empty');
    aiCount(1);
    const out=(aiClean(t)||'👍').slice(0,1000),outAt=Date.now();typStart(outAt,out);
    await db.collection('chats/'+uid+'/msgs').add({t:out,by:'ai',at:outAt,from:uid});
    aiBusy=false;drawMsgs('s');
    setTimeout(()=>{const n=aiUsed();if(chat.msgs&&n>=2&&(n%2===0||n>=AI_SESS_MAX))aiFile().catch(e=>console.warn('AI file',e))},900);
    if(ready)setTimeout(()=>autoRep(1),1500);
    return ready?'ready':true;
  }catch(e){console.warn('AI',e);errLog({name:'AI',code:'ai/'+(/app.?check/i.test(e)?'app-check':/quota|429|RESOURCE_EXHAUSTED/i.test(e)?'limit':aiGone(e)?'model-gone':/timeout/i.test(e)?'timeout':/not.?enabled|not been used/i.test(e)?'not-enabled':'other')});if(!quiet)toast(T('AI could not answer right now. The team will reply soon.','AI अभी जवाब नहीं दे सका। टीम जल्द जवाब देगी।')+' ['+aiWhy(e)+']',8000)}
  finally{aiBusy=false;drawMsgs('s');if(aiMiss&&!byRep){aiMiss=false;setTimeout(()=>{if((chat.msgs||[]).some(m=>m.by==='s'&&(m.at||0)>seen)&&seen)maybeAI().then(a=>autoHelp(lastQ(),a))},900)}}
}
/* बातचीत से Student file (JSON) बनाना; छात्र ने form में जो भरा है वह नहीं बदलता */
async function aiFile(){
  const c=mine.chat||{},msgs=(chat.msgs||[]).filter(m=>!m.p&&(m.at||0)>=(c.sessAt||0)).slice(-32);
  const conv=msgs.map(m=>(m.by==='s'?'Student: ':m.by==='ai'?'AI: ':'Team: ')+String(m.t||'')).join('\n');
  const prompt=`From this chat between an Indian student and a guidance assistant (career, relationships, wellness or life), extract the student's details for the team. Use only what the student said; use "" when unknown.
Return JSON with string keys: name, cls (one of: ${CLS.map(x=>x[0]).join(', ')}; or ""), goal (target exam or course), want (what they want to do), career (career goal), life (what they want in life), city, q (main question, max 200 chars), day (preferred date as YYYY-MM-DD if a clear date was given, else ""), time (preferred time of day in words), mode ("chat", "call", "video" or ""), fields (array of up to 3 matching area keys from: ${FIELDS.map(f=>f[0]+'='+f[2][0]).join('; ')}), summary (3-5 short lines in English for the team: who they are, what they want in career and life, what they need, what to prepare for the session).
Today is ${new Date().toISOString().slice(0,10)}.

Chat:
${conv}`;
  const res=await aiGen({generationConfig:{responseMimeType:'application/json',maxOutputTokens:600,temperature:0.1}},prompt);
  let j;try{j=JSON.parse(String(res.response.text()).replace(/^```(json)?|```$/g,'').trim())}catch(e){return}
  const S=(x,n)=>String(x==null?'':x).trim().slice(0,n);
  const g={name:S(j.name,80),cls:CLS.some(x=>x[0]===j.cls)?j.cls:'',goal:S(j.goal,120),want:S(j.want,200),career:S(j.career,200),life:S(j.life,200),city:S(j.city,60),q:S(j.q,600),day:/^\d{4}-\d{2}-\d{2}$/.test(j.day)?j.day:'',time:S(j.time,40),mode:['chat','call','video'].includes(j.mode)?j.mode:'',summary:S(j.summary,1200)};
  const old=mine.intake||{},d={...(String(old.summary||'').startsWith('•')&&(old.aiAt||0)>=(c.sessAt||0)?{}:{summary:g.summary}),aiAt:Date.now(),src:old.src||'ai',at:old.at||Date.now()};
  const fl=Array.isArray(j.fields)?j.fields.filter(k=>FIELDS.some(f=>f[0]===k)).slice(0,3):[];if(fl.length)d.fields=fl;
  for(const k of ['name','cls','goal','want','career','life','city','q','day','time','mode'])if(g[k]&&!(old.src==='form'&&old[k]))d[k]=g[k];
  await db.doc('intake/'+uid).set(d,true);
}
/* Phone / WhatsApp / email / UPI chat में नहीं: सारी बात और payment ConsultBaat से ही */
function hasContact(t){
  const x=String(t||'').toLowerCase();
  if(/[0-9](?:[^0-9a-z]{0,3}[0-9]){9,}/.test(x))return true;
  if(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z.]{2,}/.test(x))return true;
  if(/[a-z0-9._-]{2,}@(?:ok[a-z]+|ybl|ibl|axl|apl|upi|paytm|icici|sbi|hdfcbank|axisbank|kotak|yesbank|jupiteraxis|fam|slc|waaxis|wahdfcbank|wasbi|waicici)\b/.test(x))return true;
  if(/wa\.me|whats\s*app|telegram|t\.me\/|instagram|insta\s*id|snapchat|facebook\.com|(?:my|mera|meri)\s*(?:number|no\.?|nambar|नंबर)|मेरा\s*नंबर|g\s*pay|phone\s*pe|phonepe|paytm/.test(x))return true;
  return false;
}
const noContactMsg=()=>T('For your safety, phone numbers, WhatsApp, email or UPI IDs cannot be shared in chat. Please talk, video call and pay only through ConsultBaat.','आपकी सुरक्षा के लिए chat में फ़ोन नंबर, WhatsApp, email या UPI ID नहीं भेज सकते। बात, Video Call और payment सिर्फ़ ConsultBaat से ही करें।');
async function sendChat(){
  const I=$('#cin');if(!I)return;const t=I.value.trim();if(!t)return;
  const side=route()==='team'?'t':route()==='xp'?'e':'s',cid=side==='t'?team.cid:side==='e'?xp.cid:uid;if(!cid)return;
  if(side!=='t'&&hasContact(t))return toast(noContactMsg());
  if(side==='e'){const c=(xp.inbox||[]).find(x=>x.id===cid)||{};if(!isOpen(c)&&!c.live)return toast(T('This student has no open session. They need to start a paid session or live chat first.','इस छात्र का कोई सेशन चालू नहीं है। पहले उन्हें paid सेशन या Live Chat शुरू करना होगा।'))}
  if(rec){micOff();recStop='sent'}I.value='';I.style.height='';cinSync();plusShow(false);
  try{await pushMsg(cid,side,t);if(side==='s')maybeAI().then(a=>autoHelp(t,a))}catch(e){toast(side==='s'&&!isOpen(mine.chat)&&!mine.chat?.live?T('Session is closed, start a new one','सेशन बंद है, नया सेशन लें'):T('Message not sent, try again','संदेश नहीं गया, फिर कोशिश करें'));if(!I.value){I.value=t;cinSync()}}
}
async function quickMsg(){
  let ph=mine.enq?.phone;
  if(!ph){ph=(prompt(T('Your 10-digit mobile number for the team to call:','आपका 10 अंकों का मोबाइल नंबर, जिस पर टीम Call करे:'))||'').replace(/\D/g,'');if(!/^[6-9]\d{9}$/.test(ph))return toast(T('Enter a valid 10-digit number','सही 10 अंकों का नंबर डालें'))}
  try{await db.doc('intake/'+uid).set({phone:ph,note:'Call-back requested',at:mine.intake?.at||Date.now()},true);
    await pushMsg(uid,'s',T('📞 Please call me. (My number is shared privately with the ConsultBaat team.)','📞 कृपया मुझे Call करें। (मेरा नंबर सिर्फ़ ConsultBaat टीम को निजी तौर पर भेजा गया है।)'));toast(T('Sent to the team ✓','टीम को भेज दिया ✓'))}catch(e){toast(T('Could not send','भेजा नहीं जा सका'))}
}

/* ======== Expert बनने की application ======== */
const JSTEPS=[['Registration','Registration'],['Document check','Documents की जाँच'],['Interview','Interview'],['Probation (30 days)','Probation (30 दिन)'],['Live on ConsultBaat','ConsultBaat पर Live']];
const JSTAT={new:[1,['Received: the team will check your documents','मिल गई: टीम आपके documents जाँचेगी']],interview:[2,['Interview: the team will call you','Interview: टीम आपको Call करेगी']],probation:[3,['Probation: you are on ConsultBaat for a trial period','Probation: आप trial के तौर पर ConsultBaat पर हैं']],approved:[4,['Approved: you are live on ConsultBaat','मंज़ूर: आप ConsultBaat पर Live हैं']],rejected:[-1,['Not approved this time','इस बार मंज़ूर नहीं हुई']]};
let jSel=[],myApp,appMine=null;
function vJoin(){
  const head=`<div class="wrap pg" style="max-width:760px"><a class="back" href="#">← ${T('Home','होम')}</a><h2>🧑‍🏫 ${T('Join ConsultBaat as an expert','ConsultBaat से Expert के रूप में जुड़ें')}</h2>
   <p class="lead">${T('Guide students and earn from every session. Students pay ConsultBaat; ConsultBaat pays you your share.','छात्रों का मार्गदर्शन करें और हर session से कमाएँ। छात्र ConsultBaat को pay करते हैं; ConsultBaat आपको आपका हिस्सा देता है।')}</p>
   <div class="jsteps">${JSTEPS.map((x,i)=>`<div><b>${i+1}</b><span>${esc(L(x))}</span></div>`).join('')}</div>`;
  if(!ready)return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div>`;
  if(!uid)return head+loginBox(T('Login with your Gmail to apply. This Gmail will be your expert login.','Apply करने के लिए अपने Gmail से Login करें। यही Gmail आपका Expert login होगा।'))+`</div>`;
  if(myX)return head+`<div class="panel">✅ ${T('You are already a ConsultBaat expert.','आप पहले से ConsultBaat expert हैं।')} <a href="#xp">${T('Open Expert dashboard →','Expert डैशबोर्ड खोलें →')}</a></div></div>`;
  if(myApp===undefined){if(!appMine)appMine=db.doc('apply/'+uid).onSnapshot(d=>{myApp=d.exists?d.data():null;if(route()==='join'&&!$('#joinf'))render(true)},()=>{myApp=null;appMine=null;render(true)});return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div>`}
  if(myApp&&!chat.jEdit){const st=JSTAT[myApp.status]||JSTAT.new;
    return head+`<div class="panel"><h3 style="margin-top:0">📄 ${T('Your application','आपकी Application')}</h3><p><b>${esc(L(st[1]))}</b></p>
     <div class="jsteps">${JSTEPS.map((x,i)=>`<div class="${st[0]>=i?'on':''}"><b>${st[0]>i?'✓':i+1}</b><span>${esc(L(x))}</span></div>`).join('')}</div>
     ${myApp.note?`<p class="note">${esc(myApp.note)}</p>`:''}${myApp.status==='new'?`<button class="btn s o" data-jedit>✏️ ${T('Edit application','Application बदलें')}</button>`:''}</div></div>`}
  const a=myApp||{};if(!jSel.length&&a.fields)jSel=[...a.fields];
  return head+`<form id="joinf" class="panel form">
   <div><label class="f" for="j-name">${T('Full name','पूरा नाम')} *</label><input class="in" id="j-name" maxlength="80" value="${esc(a.name||me?.displayName||'')}"></div>
   <div><label class="f" for="j-ph">${T('Mobile (only the ConsultBaat team sees it)','मोबाइल (सिर्फ़ ConsultBaat टीम देखेगी)')} *</label><input class="in" id="j-ph" inputmode="numeric" maxlength="10" value="${esc(a.phone||'')}"></div>
   <div class="full"><label class="f">${T('Your fields','आपके fields')} * <small>(${T('up to 6','6 तक')})</small></label><div class="chips">${FIELDS.map(f=>`<button type="button" class="chip ${jSel.includes(f[0])?'on':''}" data-jf="${f[0]}">${f[1]} ${esc(L(f[2]))}</button>`).join('')}</div></div>
   <div><label class="f" for="j-title">${T('Qualification / role','योग्यता / पद')}</label><input class="in" id="j-title" maxlength="120" placeholder="M.Sc, B.Ed, Career Counsellor" value="${esc(a.title||'')}"></div>
   <div><label class="f" for="j-exp">${T('Experience (years)','अनुभव (साल)')}</label><input class="in" id="j-exp" inputmode="numeric" maxlength="2" value="${esc(a.exp||'')}"></div>
   <div><label class="f" for="j-langs">${T('Languages','भाषाएँ')}</label><input class="in" id="j-langs" maxlength="80" placeholder="Hindi, English" value="${esc(a.langs||'')}"></div>
   <div><label class="f" for="j-city">${T('City','शहर')}</label><input class="in" id="j-city" maxlength="60" value="${esc(a.city||'')}"></div>
   <div class="full"><label class="f" for="j-about">${T('About you and how you help students','आपके बारे में और आप छात्रों की कैसे मदद करते हैं')}</label><textarea class="in" id="j-about" maxlength="800" rows="3">${esc(a.about||'')}</textarea></div>
   <div class="full"><label class="f" for="j-doc">${T('Documents link (ID + degree / certificates on Google Drive, "Anyone with the link")','Documents का link (ID + degree / certificates, Google Drive पर "Anyone with the link")')}</label><input class="in" id="j-doc" type="url" maxlength="500" placeholder="https://drive.google.com/..." value="${esc(a.doc||'')}"></div>
   <div class="full"><label class="ck"><input type="checkbox" id="j-ok" ${myApp?'checked':''}> ${T('I agree: I will talk to students and take payments only through ConsultBaat, and never share my phone, WhatsApp or UPI with them.','मैं सहमत हूँ: छात्रों से बात और payment सिर्फ़ ConsultBaat से ही होगा, मैं उन्हें अपना फ़ोन, WhatsApp या UPI नहीं दूँगा/दूँगी।')}</label></div>
   <p class="err" id="j-err"></p><div class="full"><button class="btn y" type="submit">${T('Send application','Application भेजें')}</button></div></form></div>`;
}
async function saveJoin(){
  const v=id=>$('#'+id).value.trim(),err=t=>{$('#j-err').textContent=t};
  const d={name:v('j-name'),phone:v('j-ph').replace(/\D/g,''),email:String(me?.email||'').toLowerCase().slice(0,120),fields:jSel.slice(0,6),exp:v('j-exp').replace(/\D/g,'').slice(0,2),langs:v('j-langs'),city:v('j-city'),title:v('j-title'),about:v('j-about'),doc:v('j-doc'),status:myApp?.status||'new',at:myApp?.at||Date.now()};
  if(d.name.length<2)return err(T('Enter your full name.','पूरा नाम लिखें।'));
  if(!/^[6-9]\d{9}$/.test(d.phone))return err(T('Mobile number must be 10 digits.','मोबाइल नंबर 10 अंकों का होना चाहिए।'));
  if(!d.fields.length)return err(T('Choose at least one field.','कम से कम एक field चुनें।'));
  if(d.doc&&!httpsOk(d.doc))return err(T('Documents link must start with https://','Documents link https:// से शुरू होना चाहिए।'));
  if(!$('#j-ok').checked)return err(T('Please tick the agreement.','कृपया सहमति पर ✔ लगाएँ।'));
  try{await withTimeout(db.doc('apply/'+uid).set(d));myApp=d;chat.jEdit=false;render(true);toast(T('Application sent ✓','Application भेज दी ✓'))}
  catch(e){err(T('Could not send. Try again.','भेजी नहीं जा सकी। फिर कोशिश करें।'))}
}
/* टीम: applications देखें, Interview / Probation / Approve / Reject */
let apps=null;
let appsUnsub=null;
function loadApps(){if(appsUnsub)return;appsUnsub=db.collection('apply').onSnapshot(q=>{apps=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at||0)-(a.at||0));if(route()==='team'&&team.tab==='cons')drawApps()},()=>{apps=[];appsUnsub=null})}
let books=null;
let bills=[];
function loadBooks(){db.collection('bills').get().then(q=>{bills=q.docs.map(d=>d.data()).sort((a,b)=>(b.at||0)-(a.at||0));drawBooks()}).catch(()=>{});db.collection('book').get().then(q=>{books=q.docs.map(d=>d.data()).sort((a,b)=>(b.at||0)-(a.at||0));drawBooks()}).catch(()=>{books=[]})}
function billBox(){
  const amt=x=>(+x.min||0)*(+x.rate||0),sum=a=>a.reduce((n,x)=>n+amt(x),0),by={};bills.forEach(x=>{const k=x.consId||'';by[k]=by[k]||{n:0,m:0,a:0,name:x.cons||T('ConsultBaat team','ConsultBaat टीम')};by[k].n++;by[k].m+=+x.min||0;by[k].a+=amt(x)});
  return bills.length?`<details class="panel" style="margin-bottom:14px"><summary><b>🧾 ${T('Live chat / video bills','Live Chat / Video के बिल')}</b> (${bills.length} · ${rupee(sum(bills))})</summary>${Object.values(by).sort((a,b)=>b.a-a.a).map(x=>`<div class="app1"><b>${esc(x.name)}</b> · ${x.n} · ${x.m} ${T('min','मिनट')} · <b>${rupee(x.a)}</b></div>`).join('')}<p class="m" style="margin-top:10px"><b>${T('Latest','हाल के')}</b></p>${bills.slice(0,20).map(x=>`<div class="m">${fmtDT(x.at)} · ${x.kind==='video'?'📹':'💬'} ${esc(x.name||'')} → ${esc(x.cons||T('ConsultBaat team','ConsultBaat टीम'))} · ${x.min} ${T('min','मिनट')} × ${rupee(x.rate)} = <b>${rupee(amt(x))}</b></div>`).join('')}</details>`:''}
function drawBooks(){
  const E=$('#books');if(!E||!books)return;
  const by={};books.forEach(x=>{const k=x.consId;by[k]=by[k]||{n:0,amt:0,name:x.cons};by[k].n++;by[k].amt+=+x.fee||0});
  const mo=new Date();mo.setDate(1);mo.setHours(0,0,0,0);const thisM=books.filter(x=>x.at>=mo.getTime());
  E.innerHTML=`<details class="panel" style="margin-bottom:14px"><summary><b>💰 ${T('Session bookings','सेशन bookings')}</b> (${books.length} · ${rupee(books.reduce((a,x)=>a+(+x.fee||0),0))}) · ${T('this month','इस महीने')}: ${thisM.length} · ${rupee(thisM.reduce((a,x)=>a+(+x.fee||0),0))}</summary>
   ${books.length?`<p class="m">${T('Students paid ConsultBaat. Pay each expert their share from these totals.','छात्रों ने ConsultBaat को pay किया। इन totals से हर expert को उनका हिस्सा दें।')}</p><div class="tbl">${Object.values(by).sort((a,b)=>b.amt-a.amt).map(x=>`<div class="app1"><b>${esc(x.name)}</b> · ${x.n} ${T('sessions','सेशन')} · <b>${rupee(x.amt)}</b></div>`).join('')}</div>
   <p class="m" style="margin-top:10px"><b>${T('Latest','हाल की')}</b></p>${books.slice(0,15).map(x=>`<div class="m">${fmtDT(x.at)} · ${esc(x.name||'')} → ${esc(x.cons)} · ${rupee(x.fee)} / ${x.min} ${T('min','मिनट')}</div>`).join('')}`:`<p class="m">${T('No bookings yet.','अभी कोई booking नहीं।')}</p>`}</details>`+billBox();
}
function drawApps(){
  const E=$('#apps');if(!E)return;
  const open=(apps||[]).filter(a=>!['approved','rejected'].includes(a.status));
  E.innerHTML=!apps?'':`<details class="panel" style="margin-bottom:14px" ${open.length?'open':''}><summary><b>📥 ${T('Expert applications','Expert applications')}</b> (${open.length} ${T('pending','बाकी')}, ${apps.length} ${T('total','कुल')})</summary>
   ${apps.length?apps.map(a=>`<div class="app1"><b>${esc(a.name)}</b> · ${esc(L((JSTAT[a.status]||JSTAT.new)[1]).split(':')[0])}<div class="m">📞 <a href="tel:+91${esc(a.phone)}">${esc(a.phone)}</a> · 📧 ${esc(a.email||'—')} · ${esc(a.city||'')} · ${esc(a.exp||'0')} ${T('yrs','साल')} · ${esc(a.langs||'')}</div>
    <div class="m">${(a.fields||[]).map(FLN).map(esc).join(', ')}${a.title?' · '+esc(a.title):''}</div>${a.about?`<p class="m">${esc(a.about)}</p>`:''}${httpsOk(a.doc)?`<a href="${esc(a.doc)}" target="_blank" rel="noopener noreferrer">📄 ${T('Documents','Documents')}</a>`:''}
    <div class="acts2" style="margin-top:6px">${['interview','probation'].map(k=>`<button class="btn s o" data-ast="${esc(a.id)}|${k}">${esc(L(JSTEPS[JSTAT[k][0]]))}</button>`).join('')}<button class="btn s ok" data-aok="${esc(a.id)}">✅ ${T('Approve & make expert','मंज़ूर करें, Expert बनाएँ')}</button><button class="btn s o" data-ast="${esc(a.id)}|rejected">✖ ${T('Reject','अस्वीकार')}</button></div></div>`).join(''):`<p class="m">${T('No applications yet. Share your website link: Home → "Are you an expert? Join now".','अभी कोई application नहीं। अपनी website का link भेजें: Home → "क्या आप expert हैं? अभी जुड़ें"।')}</p>`}</details>`;
}
async function setAppStatus(id,st){try{await withTimeout(db.doc('apply/'+id).set({status:st},true));toast(T('Updated ✓','बदल दिया ✓'))}catch(e){toast(T('Could not update','बदल नहीं सका'))}}
async function approveApp(id){
  const a=(apps||[]).find(x=>x.id===id);if(!a||!confirm(T(`Make ${a.name} a ConsultBaat expert? Set their price in Experts → Edit after this.`,`${a.name} को ConsultBaat expert बनाएँ? इसके बाद Experts → Edit में उनका दाम भरें।`)))return;
  const cid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{
    await withTimeout(db.doc('consultants/'+cid).set({name:String(a.name).slice(0,80),title:String(a.title||'').slice(0,100),fields:(a.fields||[]).slice(0,6),exp:a.exp||'',langs:a.langs||'',city:a.city||'',mode:'online',about:a.about||'',photo:'',sFee:0,sMin:30,order:99,active:true,updated:Date.now()}));
    if(a.email)await withTimeout(db.doc('experts/'+a.email).set({consId:cid,name:String(a.name).slice(0,80),at:Date.now()}));
    await withTimeout(db.doc('apply/'+id).set({status:'approved'},true));
    loadXmap(true);toast(T('Expert created ✓ Now set their price.','Expert बन गए ✓ अब उनका दाम भरें।'));setTimeout(()=>{if((cons||[]).some(x=>x.id===cid))openConsEd(cid)},900);
  }catch(e){toast(T('Could not approve','मंज़ूर नहीं हो सका'))}
}

/* ======== Expert dashboard: expert सिर्फ़ अपने छात्रों से बात करे, सब ConsultBaat के ज़रिए ======== */
const xp={inbox:null,cid:null,unsub:null,cUnsub:null,cmsgs:null};
function stopXp(){xp.unsub&&xp.unsub();xp.bunsub&&xp.bunsub();xp.bunsub=null;xp.books=null;xp.cUnsub&&xp.cUnsub();xp.unsub=xp.cUnsub=null;xp.inbox=null;xp.cmsgs=null}
const myCons=()=>myX?consById(myX.consId):null;
function vXp(){
  const head=`<div class="pg"><div class="wrap"><a class="back" href="#me">← ${T('Profile','Profile')}</a><h2>🧑‍🏫 ${T('Expert dashboard','Expert डैशबोर्ड')}</h2>`;
  if(!ready)return head+`<p>${T('Loading…','लोड हो रहा है…')}</p></div></div>`;
  if(!uid)return head+loginBox(T('Login with the Gmail the ConsultBaat team registered for you.','ConsultBaat टीम ने जो Gmail आपके लिए जोड़ा है, उससे Login करें।'))+`</div></div>`;
  if(!myX)return head+`<div class="panel empty">${T('This Gmail is not registered as a ConsultBaat expert. Ask the ConsultBaat team to add it.','यह Gmail ConsultBaat expert के रूप में जुड़ा नहीं है। ConsultBaat टीम से जुड़वाएँ।')}<p class="m">${esc(me?.email||'')}</p></div></div></div>`;
  const c=myCons()||{};
  return head+`<p class="lead">${T('Namaste','नमस्ते')} ${esc(myX.name||c.name||'')} 🙏 ${T('Reply to your students here.','यहाँ अपने छात्रों को जवाब दें।')}</p>
   <div id="xstat">${xStatHtml()}</div>
   <details class="note" style="margin-bottom:14px"><summary><b>📜 ${T('Rules for experts','Experts के नियम')}</b></summary><ul style="margin:8px 0 0;padding-left:18px">
    <li>${T('Talk, video call and send files only inside ConsultBaat.','बात, Video Call और Files सिर्फ़ ConsultBaat के अंदर।')}</li>
    <li>${T('Never share or ask for phone numbers, WhatsApp, email or UPI. Students pay only ConsultBaat; ConsultBaat pays you your share.','फ़ोन नंबर, WhatsApp, email या UPI न दें, न माँगें। छात्र सिर्फ़ ConsultBaat को pay करते हैं; ConsultBaat आपको आपका हिस्सा देता है।')}</li>
    <li>${T('Chats are checked by the ConsultBaat team. Breaking these rules ends the partnership.','Chats ConsultBaat टीम देखती है। नियम तोड़ने पर साझेदारी ख़त्म।')}</li></ul></details>
   <div id="xbody"></div></div></div>`;
}
function xStatHtml(){const c=myCons()||{},bk=xp.books||[];return `<div class="panel" style="margin-bottom:14px">${bk.length?`<p style="margin:0 0 8px">💰 ${T('Your booked sessions','आपके booked सेशन')}: <b>${bk.length}</b> · ${rupee(bk.reduce((a,x)=>a+(+x.fee||0),0))} ${T('paid to ConsultBaat','ConsultBaat को मिले')}</p>`:''}<div class="acts2" style="align-items:center"><b>${consLive(c)?'<span class="onl on">● '+T('You are live','आप Live हैं')+'</span> · '+T('till','तक')+' '+new Date(c.liveUntil).toLocaleTimeString(LOC(),{hour:'numeric',minute:'2-digit'}):'○ '+T('You are offline','आप Offline हैं')}</b>
    <button class="btn s ${consLive(c)?'o':'ok'}" data-xlive>${consLive(c)?T('Go offline','Offline हों'):T('Go live for 3 hours','3 घंटे के लिए Live हों')}</button></div>
    <details style="margin-top:10px"${c.sFee||ownRate(c,'chat')?'':' open'}><summary><b>💰 ${T('My prices & free minutes','मेरे दाम और मुफ़्त मिनट')}</b></summary>
    <div class="form" style="margin-top:10px">
     <div><label class="f" for="xs-cr">💬 ${T('Chat ₹ per minute','Chat ₹ प्रति मिनट')}</label><input class="in" id="xs-cr" inputmode="numeric" maxlength="3" placeholder="${T('ConsultBaat rate','ConsultBaat का दाम')}" value="${ownRate(c,'chat')||''}"></div>
     <div><label class="f" for="xs-vr">📹 ${T('Video ₹ per minute','Video ₹ प्रति मिनट')}</label><input class="in" id="xs-vr" inputmode="numeric" maxlength="4" placeholder="${T('ConsultBaat rate','ConsultBaat का दाम')}" value="${ownRate(c,'video')||''}"></div>
     <div><label class="f" for="xs-fm">🎁 ${T('Free minutes for each new student','हर नए छात्र को मुफ़्त मिनट')}</label><select class="in" id="xs-fm">${[...new Set([0,1,2,3,5,7,10,15,20,30,consFree(c)])].sort((a,b)=>a-b).map(n=>`<option value="${n}" ${consFree(c)===n?'selected':''}>${n?n+' '+T('min','मिनट'):T('No free minutes','मुफ़्त नहीं')}</option>`).join('')}</select></div>
     <div><label class="f" for="xs-fee">📅 ${T('Full session fee ₹','पूरे सेशन की fee ₹')}</label><input class="in" id="xs-fee" inputmode="numeric" maxlength="5" value="${esc(c.sFee||'')}"></div>
     <div><label class="f" for="xs-min">${T('Session minutes','सेशन के मिनट')}</label><select class="in" id="xs-min">${[15,20,30,45,60].map(n=>`<option value="${n}" ${(+c.sMin||30)===n?'selected':''}>${n}</option>`).join('')}</select></div></div>
    <button class="btn s y" style="margin-top:10px" data-xfee>${T('Save','सेव करें')}</button>
    <p class="m" style="margin:8px 0 0;font-size:13px">${FREE()?'🎁 '+T('Right now chat is free for everyone. Your chat price and free minutes start when ConsultBaat turns on paid chat.','अभी Chat सबके लिए मुफ़्त है। आपका chat दाम और मुफ़्त मिनट तब लागू होंगे जब ConsultBaat Paid Chat चालू करेगा।'):T('Each student gets your free minutes once, then pays your price per minute from their wallet.','हर छात्र को आपके मुफ़्त मिनट एक बार मिलते हैं, फिर वह wallet से आपका प्रति मिनट दाम देता है।')} ${T('Paid chats are deleted for everyone when they end.','Paid chat पूरी होते ही सबके पास से हट जाती है।')}</p></details></div>`}
function xpBody(){
  if(!myX||!db||!$('#xbody'))return;
  if(!xp.bunsub)xp.bunsub=db.collection('book').whereSnap('consId',myX.consId,q=>{xp.books=q.docs.map(d=>d.data());xp.cbooks=xp.books.filter(x=>x.uid===xp.cid);if(route()==='xp'&&xp.cid&&!$('#xslotform'))drawXHead();xStatDraw()},()=>{});
  if(!xp.unsub)xp.unsub=db.collection('chats').whereSnap('consId',myX.consId,q=>{
    const old=xp.inbox;xp.inbox=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>Math.max(b.lastAt||0,b.liveReq||0)-Math.max(a.lastAt||0,a.liveReq||0));
    if(old){const n=xp.inbox.find(c=>c.lastBy==='s'&&(c.lastAt||0)>((old.find(o=>o.id===c.id)||{}).lastAt||0));if(n&&xp.cid!==n.id){toast('💬 '+(n.name||T('Student','छात्र'))+T(': new message',': नया संदेश'));notify('ConsultBaat: '+(n.name||''),n.last||'')}}
    if(route()==='xp'){xp.cid?drawXHead():drawXInbox()}
  },()=>{xp.inbox=[];drawXInbox()});
  xp.cid?drawXConv():drawXInbox();
}
const xUnread=c=>c.lastBy==='s'&&(c.lastAt||0)>(c.seenE||0);
function drawXInbox(){
  const B=$('#xbody');if(!B)return;const Lb=xp.inbox;
  if(!Lb){B.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;return}
  B.innerHTML=`<div class="acts2" style="margin:0 0 12px">${notifyBtn()}</div>`+(Lb.length?`<div class="list">${Lb.map(c=>`<button class="row" data-xconv="${esc(c.id)}"><span class="id">${c.liveReq&&!c.live?'🔔':c.live?'⏱':xUnread(c)?'🔴':'💬'}</span>
    <span><b>${esc(String(c.name||T('Student','छात्र')).split(/\s+/)[0])}</b><br><span class="m">${sessTag(c)}</span><br><span class="m">${c.lastBy==='e'?T('You: ','आप: '):''}${esc(nb(c.last))}</span></span><span class="m">${fmtDT(c.lastAt)}</span></button>`).join('')}</div>`
   :`<div class="panel empty"><div style="font-size:40px">💬</div>${T('No students yet. When a student chooses you, or the team assigns a student to you, the chat appears here.','अभी कोई छात्र नहीं। जब कोई छात्र आपको चुनेगा या टीम आपको छात्र सौंपेगी, chat यहाँ दिखेगी।')}</div>`);
}
function drawXConv(){
  const B=$('#xbody');if(!B)return;
  B.innerHTML=`<div id="tsendf"></div><div id="chatwrap" class="chat full"><div class="chd" id="xhead"></div><div id="xrep"></div><div id="treg"></div><div class="msgs" id="msgs"></div>${chatInput()}${sendBar()}</div>`;
  drawXHead();drawXRep();drawMsgs('e');
  if(!xp.cUnsub)xp.cUnsub=db.collection('chats/'+xp.cid+'/msgs').last('at',300,q=>{xp.cmsgs=pMix('e',q.docs.map(d=>d.data()));paidSync('e');drawMsgs('e');xSeen()},()=>{xp.cmsgs=[];drawMsgs('e')});
}
/* छात्र पहले AI से बात कर चुका हो: उसका विश्लेषण expert को सबसे ऊपर; पूरी बातचीत नीचे chat में ही है */
async function drawXRep(){
  const id=xp.cid;let d;try{const s=await db.doc('aireps/'+id).get();d=s.exists?s.data():null}catch(e){return}
  const E=$('#xrep');if(!E||xp.cid!==id||!d?.r)return;
  E.innerHTML=`<details class="treg" open><summary>🧠 ${T('About this student (from the AI chat)','छात्र के बारे में (AI से हुई बातचीत से)')} · ${fmtDT(d.at)}</summary><div style="white-space:pre-line;padding:8px 12px;max-height:34vh;overflow:auto">${esc(d.r)}\n<small class="m">${T('Only you and the ConsultBaat team see this. AI can be wrong; the full chat is below.','यह सिर्फ़ आपको और ConsultBaat टीम को दिखता है। AI से ग़लती हो सकती है; पूरी बातचीत नीचे है।')}</small></div></details>`;
}
function xSeen(){const c=(xp.inbox||[]).find(x=>x.id===xp.cid);if(c&&xUnread(c)&&!document.hidden){c.seenE=Date.now();db.doc('chats/'+xp.cid).set({seenE:c.seenE},true).catch(()=>{})}}
/* फ़ोन में chat: ऊपर सिर्फ़ नाम, बाक़ी काम ⋮ में */
let moreOn=false;
const phone=()=>matchMedia('(max-width:760px)').matches;
const moreBtn=h=>h?`<button class="x" data-more aria-expanded="${moreOn}" aria-label="${T('More options','और विकल्प')}">⋮</button>`:'';
const moreBox=h=>h?`<div class="hmore" ${moreOn?'':'hidden'}>${h}</div>`:'';
function drawXHead(){
  const H=$('#xhead');if(!H)return;xp.cbooks=(xp.books||[]).filter(x=>x.uid===xp.cid);if(xp.cid)watchCall(xp.cid,'e');
  const c=(xp.inbox||[]).find(x=>x.id===xp.cid)||{},me2=myCons()||{};
  const startBtn=k=>{const r=liveRateFor({cat:c.cat,consId:myX?.consId},k);return (c.cat||ownRate(me2,k))&&(k==='video'||!FREE())?`<button class="btn s ${c.liveReq&&c.liveReqKind===k?'y':'o'}" data-xstart="${k}">▶️ ${T('Start','शुरू')} ${L(LIVEN[k])} (${rupee(r)}${T('/min','/मिनट')})</button>`:''};
  const sess=c.sessKind==='sess'&&isOpen(c),bk=(xp.cbooks||[]).find(x=>x.at===c.sessAt)||{},vid=hdCalls('xcall');
  const more=[vidOk(c)&&`<button class="btn s o" data-vopt>🔗 ${T('Send a video link','Video link भेजें')}</button>`,!c.live&&startBtn('chat'),!c.live&&startBtn('video'),sess&&`<button class="btn s o" data-xslot>🕒 ${T('Set the session time','सेशन का समय तय करें')}</button>`].filter(Boolean).join('');
  if($('#xslotform'))return;
  H.innerHTML=`<button class="x" data-xback aria-label="${T('Back','वापस')}">←</button>
   <div class="cn"><b>${esc(String(c.name||T('Student','छात्र')).split(/\s+/)[0])}</b><div class="m">${sessTag(c)}</div></div>${vid}${moreBtn(more)}
   ${sess?`<div class="hrow">📅 ${+c.sessMin||30} ${T('min','मिनट')} · ${rupee(+c.sessFee||0)} ${T('paid','paid')}${bk.slotAt?' · 🕒 '+fmtDT(bk.slotAt):''} ${c.sessGo?`· ⏳ <b data-left="${c.sessGo+(+c.sessMin||30)*60000}"></b>`:`<button class="btn s y" data-xgo>▶️ ${T('Start session','सेशन शुरू करें')}</button>`}</div>`:''}
   ${c.live?`<div class="hrow">${L(LIVEN[c.liveKind])} · <span data-since="${c.liveAt}">0:00</span> · ${c.paidMin||0} ${T('min paid','मिनट paid')} <button class="btn s y" data-xend>⏹ ${T('End','ख़त्म करें')}</button></div>`:c.liveReq?`<div class="hrow">🔔 ${T('The student wants','छात्र चाहता है')}: <b>${esc(L(LIVEN[c.liveReqKind]))}</b> ${startBtn(c.liveReqKind)}</div>`:''}
   ${moreBox(more)}<div id="xslotf"></div>`;
}
async function xStart(kind){
  const id=xp.cid,cc=(xp.inbox||[]).find(x=>x.id===id)||{},r=liveRateFor({cat:cc.cat,consId:myX?.consId},kind);if(!id||(!cc.cat&&!ownRate(myCons(),kind)))return;await purgePaid(id,cc);
  if(!confirm(T(`Start ${L(LIVEN[kind])} at ${rupee(r)}/min? The student pays from their ConsultBaat wallet.`,`${L(LIVEN[kind])} ${rupee(r)}/मिनट पर शुरू करें? छात्र अपने ConsultBaat wallet से pay करेगा।`)))return;
  try{
    let m=`▶️ ${L(LIVEN[kind])} ${T('started!','शुरू!')} ${rupee(r)} ${T('per minute from your wallet.','प्रति मिनट, आपके Wallet से।')}`;
    if(kind==='video')m+=`\n📹 ${T('Join the ConsultBaat video call','ConsultBaat Video Call से जुड़ें')}: ${jitsiLink('x'+id.slice(0,6))}`;
    await withTimeout(db.doc('chats/'+id).set({live:true,liveKind:kind,liveAt:Date.now(),liveRate:r,paidMin:0,liveReq:0},true));
    await pushMsg(id,'e',m);toast(T('Live started ✓','Live शुरू ✓'));
  }catch(e){toast(T('Could not start. The student may need to recharge their wallet first.','शुरू नहीं हो सका। शायद छात्र को पहले wallet recharge करना होगा।'))}
}
async function xGo(){
  const id=xp.cid,c=(xp.inbox||[]).find(x=>x.id===id)||{};if(!id||c.sessGo)return;
  if(!confirm(T(`Start the ${+c.sessMin||30}-minute session now? The timer starts for both of you.`,`${+c.sessMin||30} मिनट का सेशन अभी शुरू करें? दोनों के लिए समय शुरू हो जाएगा।`)))return;
  try{await withTimeout(db.doc('chats/'+id).set({sessGo:Date.now()},true));await pushMsg(id,'e',T(`▶️ Session started: ${+c.sessMin||30} minutes. Tap "Video call in app" if you want to talk on video.`,`▶️ सेशन शुरू: ${+c.sessMin||30} मिनट। Video पर बात करनी हो तो "App में Video call" दबाएँ।`)).catch(()=>{});toast(T('Session started ✓','सेशन शुरू ✓'))}
  catch(e){toast(T('Could not start','शुरू नहीं हो सका'))}
}
function xSlotForm(){
  const E=$('#xslotf');if(!E)return;const c=(xp.inbox||[]).find(x=>x.id===xp.cid)||{},bk=(xp.cbooks||[]).find(x=>x.at===c.sessAt)||{};
  const dt=bk.slotAt?new Date(bk.slotAt-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'';
  E.innerHTML=`<form id="xslotform" class="form" style="margin-top:10px"><div><label class="f" for="xs-at">🕒 ${T('Session date & time','सेशन की तारीख़ और समय')}</label><input class="in" type="datetime-local" id="xs-at" value="${dt}"></div>
   <div class="full"><label class="f" for="xs-note">${T('Note for the student (optional)','छात्र के लिए नोट (ज़रूरी नहीं)')}</label><input class="in" id="xs-note" maxlength="200" value="${esc(bk.note||'')}"></div>
   <div class="full"><button class="btn s y" type="submit">${T('Save & tell the student','सेव करें और छात्र को बताएँ')}</button> <button class="btn s o" type="button" data-xslotx>${T('Close','बंद करें')}</button></div></form>`;
}
async function saveXSlot(){
  const c=(xp.inbox||[]).find(x=>x.id===xp.cid)||{};if(!c.sessAt)return;
  const at=$('#xs-at').value?new Date($('#xs-at').value).getTime():0,link=((xp.cbooks||[]).find(x=>x.at===c.sessAt)||{}).link||'',note=$('#xs-note').value.trim();
  if(hasContact(note))return toast(noContactMsg());
  try{await withTimeout(db.doc('book/'+xp.cid+'_'+c.sessAt).set({slotAt:at,link,note},true));
    await pushMsg(xp.cid,'e',T(`📅 Your session time: ${at?fmtDT(at):'to be fixed'}${link?'. The meeting link is in your booked-session box above the chat.':''}`,`📅 आपके सेशन का समय: ${at?fmtDT(at):'जल्द तय होगा'}${link?'। Meeting link chat के ऊपर booked-सेशन box में है।':''}`)).catch(()=>{});
    $('#xslotf').innerHTML='';toast(T('Saved ✓ The student can see it.','सेव ✓ छात्र देख सकता है।'))}
  catch(e){toast(T('Could not save','सेव नहीं हो सका'))}
}
async function xEnd(){
  const id=xp.cid;if(!id||!confirm(T('End live?','Live ख़त्म करें?')))return;
  try{await withTimeout(db.doc('chats/'+id).set({live:false},true));toast(T('Live ended ✓','Live ख़त्म ✓'))}catch(e){toast(T('Could not end','ख़त्म नहीं हो सका'))}
}
async function xToggleLive(){
  const c=myCons();if(!c)return;
  try{await withTimeout(db.doc('consultants/'+c.id).set({liveUntil:consLive(c)?0:Date.now()+3*3600000},true));toast(consLive(c)?T('You are offline','आप Offline हैं'):T('You are live for 3 hours ✓','आप 3 घंटे के लिए Live हैं ✓'))}catch(e){toast(T('Could not change','बदल नहीं सका'))}
}
async function assignCons(){
  const id=team.cid,v=$('#as-cons')?.value||'',c=consById(v);if(!id)return;
  try{await withTimeout(db.doc('chats/'+id).set({consId:v,cons:c?String(c.name).slice(0,80):''},true));
    if(c)await pushMsg(id,'t',T(`👩‍🏫 ${c.name} will guide you from now on. You can talk to them here in this chat.`,`👩‍🏫 अब ${c.name} आपका मार्गदर्शन करेंगे। आप इसी chat में उनसे बात कर सकते हैं।`));
    toast(T('Assigned ✓','सौंप दिया ✓'))}catch(e){toast(T('Could not assign','सौंप नहीं सका'))}
}

/* टीम: Chat inbox */
function startInbox(){
  if(team.inUnsub||!db)return;
  if(!team.fUnsub)team.fUnsub=db.collection('intake').onSnapshot(q=>{team.files=Object.fromEntries(q.docs.map(d=>[d.id,d.data()]));if(route()==='team'&&team.tab==='chat'){if(!team.cid)drawInbox();else drawTFile()}},()=>{team.files={}});
  let first=true;
  team.inUnsub=db.collection('chats').onSnapshot(q=>{
    const old=team.inbox||[];
    team.inbox=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>Math.max(b.lastAt||0,b.liveReq||0)-Math.max(a.lastAt||0,a.liveReq||0));
    if(!first){const n=team.inbox.find(c=>c.lastBy==='s'&&(c.lastAt||0)>((old.find(o=>o.id===c.id)||{}).lastAt||0));
      if(n&&!(team.tab==='chat'&&team.cid===n.id&&!document.hidden)){toast('💬 '+(n.name||T('Student','छात्र'))+T(': new message',': नया संदेश'));notify('ConsultBaat: '+(n.name||T('Student','छात्र')),n.last)}
      const lr=team.inbox.find(c=>c.liveReq&&!c.live&&c.liveReq>((old.find(o=>o.id===c.id)||{}).liveReq||0));
      if(lr){toast('🔔 '+(lr.name||T('Student','छात्र'))+T(' wants ',' चाहता है: ')+L(LIVEN[lr.liveReqKind]||LIVEN.chat));notify('🔔 Live request: '+(lr.name||''),L(LIVEN[lr.liveReqKind]||LIVEN.chat)+' · '+topicN(lr.topic||''))}}
    first=false;drawUnread();
    if(route()==='team'&&team.tab==='chat'){if(!team.cid)drawInbox();else{markSeenT();drawConvHead()}}
  },()=>{team.inbox=[];drawUnread()});
}
function stopConv(){pStop('t');team.cUnsub&&team.cUnsub();team.wUnsub&&team.wUnsub();team.cUnsub=team.wUnsub=null;team.cmsgs=null;team.cwallet=undefined}
function stopTeamChat(){team.inUnsub&&team.inUnsub();team.inUnsub=null;team.fUnsub&&team.fUnsub();team.fUnsub=null;team.files=null;team.inbox=null;stopConv()}
const msgUnread=c=>c.lastBy==='s'&&(c.lastAt||0)>(c.seenT||0);
const tUnread=c=>msgUnread(c)||!!(c.liveReq&&!c.live);
function drawUnread(){const e=$('#tunread');if(e){const n=(team.inbox||[]).filter(tUnread).length;e.textContent=n||''}}
const sessTag=c=>`${c.live?'<b style="color:var(--red)">🔴 '+esc(L(LIVEN[c.liveKind])||'Live')+T(' running',' चल रहा है')+'</b> · ':c.liveReq?'<b style="color:var(--red)">🔔 '+esc(L(LIVEN[c.liveReqKind])||'Live')+' request</b> · ':''}${freeOver(c)?'⌛ '+T(`Free ${FM()} min over`,`मुफ़्त ${FM()} मिनट पूरे`):c.open?'🟢 '+esc(L(SESSN[c.sessKind])||T('Open','चालू')):c.live?'':'⚪ '+T('Closed','बंद')}${c.cat?' · '+esc(CATN(c.cat)):''}${c.topic?' · '+esc(topicN(c.topic)):''}${c.cons?' · 👩‍🏫 '+esc(c.cons):''}`;
function drawInbox(){
  const B=$('#tbody');if(!B)return;const Lb=team.inbox;
  if(!Lb){B.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;return}
  const rid=id=>{const r=(team.rows||[]).find(x=>x.id===id);return r?` <span class="m">· ${esc(r.e.rid)}</span>`:''};
  const F=team.files||{},need=Object.entries(F).filter(([,f])=>!slotOk(f)).sort((a,b)=>(a[1].at||0)-(b[1].at||0));
  const fileTag=id=>{const f=F[id];return f?(f.consName?` <span class="tagf ok">👩‍🏫 ${esc(f.consName)}</span>`:'')+(slotOk(f)?` <span class="tagf ok">📅 ${fmtDT(f.slotAt)}</span>`:` <span class="tagf">📋 ${T('File · needs slot','File · slot देना है')}</span>`):''};
  B.innerHTML=`<div class="acts2" style="margin:12px 0">${notifyBtn()}</div>`
   +(need.length?`<div class="panel" style="margin-bottom:14px"><b>📋 ${T('Files waiting for a slot','Slot का इंतज़ार कर रही files')} (${need.length})</b><div class="chips" style="margin-top:8px">${need.map(([id,f])=>`<button class="chip" data-conv="${esc(id)}">${esc(f.name||T('Student','छात्र'))}${f.goal||f.want?' · '+esc((f.goal||f.want).slice(0,30)):''}</button>`).join('')}</div></div>`:'')
   +(Lb.length?`<div class="list">${Lb.map(c=>`<button class="row" data-conv="${esc(c.id)}"><span class="id">${c.liveReq&&!c.live?'🔔':c.live?'⏱':tUnread(c)?'🔴':'💬'}</span>
   <span><b>${esc(c.name||T('Student','छात्र'))}</b>${rid(c.id)}${fileTag(c.id)}<br><span class="m">${sessTag(c)}</span><br><span class="m">${c.lastBy==='t'?T('You: ','आप: '):c.lastBy==='e'?'👩‍🏫 '+esc(c.cons||'')+': ':''}${esc(nb(c.last))}</span></span><span class="m">${fmtDT(c.lastAt)}</span></button>`).join('')}</div>`
   :`<div class="panel empty"><div style="font-size:40px">💬</div>${T('No chats yet. Students will start a free chat from "Chat", or you can start one from an enquiry.','अभी कोई Chat नहीं। छात्र "💬 Chat" से मुफ़्त Chat शुरू करेंगे, या आप किसी Enquiry से Chat शुरू कर सकते हैं।')}</div>`);
}
function openConv(id){
  closeEd();stopConv();team.tab='chat';team.cid=id;
  moreOn=false;if(route()!=='team')location.hash='team';else{convPush();teamBody()}warm()
}
function ensureConv(){
  if(team.cUnsub||!team.cid)return;
  team.wUnsub=db.doc('wallet/'+team.cid).onSnapshot(s=>{team.cwallet=s.exists?s.data():null;drawConvHead()},()=>{team.cwallet=null});
  team.cUnsub=db.collection('chats/'+team.cid+'/msgs').last('at',300,q=>{team.cmsgs=pMix('t',q.docs.map(d=>d.data()));paidSync('t');drawMsgs('t');if(!document.hidden)markSeenT()},()=>{team.cmsgs=[];drawMsgs('t')});
}
function markSeenT(){const c=(team.inbox||[]).find(x=>x.id===team.cid);if(c&&msgUnread(c)){c.seenT=Date.now();drawUnread();db.doc('chats/'+team.cid).set({seenT:c.seenT},true).catch(()=>{})}}
function drawConv(){
  const B=$('#tbody');if(!B)return;
  B.innerHTML=`<div id="tfile" class="tf" style="margin-top:12px"></div><div id="tsendf"></div><div id="chatwrap" class="chat full" style="margin-top:12px"><div class="chd" id="convhead"></div><div id="treg"></div><div class="msgs" id="msgs"></div>${chatInput()}${sendBar()}</div>`;
  drawConvHead();ensureConv();drawMsgs('t');drawTFile();
}
/* टीम: Student file देखें, download करें, slot दें */
function drawTFile(){
  const E=$('#tfile');if(!E||E.querySelector('#slotf:focus-within'))return;drawTFileIn(E);E.insertAdjacentHTML('afterbegin',`<button type="button" class="btn s o tfx" data-sfopen>✖ ${T('Close','बंद करें')}</button>`);
}
function drawTFileIn(E){
  const f=(team.files||{})[team.cid];
  if(!f){E.innerHTML=`<div class="note">📋 ${T('No file yet. The student can fill one from the chat page, or AI makes it when the team is offline.','अभी कोई file नहीं। छात्र Chat page से भर सकता है, या टीम offline होने पर AI बनाता है।')}</div>`;return}
  const now=new Date(Date.now()+330*60000).toISOString().slice(0,16);
  E.innerHTML=`<details class="panel" ${f.slotAt?'':'open'}><summary><b>📋 ${T('Student file','Student File')}</b> · ${f.src==='ai'?'🤖 AI':'📝 '+T('Form','Form')} · ${fmtDT(f.aiAt||f.at)} ${f.slotAt?'· 📅 '+fmtDT(f.slotAt):`· <b style="color:var(--red)">${T('needs slot','slot देना है')}</b>`}</summary>
   ${f.consName?`<p style="margin:10px 0 0">👩‍🏫 ${T('Student chose','छात्र ने चुना')}: <b>${esc(f.consName)}</b> ${consLive(consById(f.consId))?'<span class="onl on">● Live</span>':''}</p>`:''}
   ${f.summary?`<p class="note" style="margin:10px 0;white-space:pre-line"><b>🧠 ${T('AI analysis (only for the team and the expert)','AI का विश्लेषण (सिर्फ़ टीम और expert के लिए)')}</b>\n${esc(f.summary)}</p>`:''}
   <dl class="fdl">${fileRows(f).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
   <button class="btn s o" data-fdl>⬇ ${T('Download file','File download करें')}</button>
   <form id="slotf" class="slotf"><b>📅 ${f.slotAt?T('Change slot','Slot बदलें'):T('Give a slot','Slot दें')}</b>
    <label class="f" for="sl-at">🕒 ${T('Session date & time','सेशन की तारीख़ और समय')}</label>
    <input class="in" id="sl-at" type="datetime-local" min="${now}" value="${esc(f.slotAt||'')}">
    <select class="in" id="sl-md">${Object.keys(FMODE).map(k=>`<option value="${k}" ${(f.slotMode||f.mode||'chat')===k?'selected':''}>${L(FMODE[k])}</option>`).join('')}</select>
    <input class="in" id="sl-note" maxlength="200" placeholder="${T('Note for student (optional)','छात्र के लिए नोट (ज़रूरी नहीं)')}" value="${esc(f.slotNote||'')}">
    <button class="btn y" type="submit">${T('Save & tell student','सेव करें और छात्र को बताएँ')}</button></form></details>`;
}
async function toggleLive(id){
  const c=consById(id);if(!c)return;
  const on=!consLive(c);
  try{await withTimeout(db.doc('consultants/'+id).set({liveUntil:on?Date.now()+3*3600000:0},true));toast(on?T(`${c.name} is live for 3 hours ✓`,`${c.name} 3 घंटे के लिए Live ✓`):T(`${c.name} is offline`,`${c.name} Offline`))}
  catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
}
async function giveSlot(){
  const id=team.cid,f=(team.files||{})[id];if(!id||!f)return;
  const at=$('#sl-at').value,md=$('#sl-md').value,note=$('#sl-note').value.trim().slice(0,200);
  if(!at)return toast(T('Choose date and time','तारीख़ और समय चुनें'));
  try{
    await withTimeout(db.doc('intake/'+id).set({slotAt:at,slotMode:md,slotNote:note,status:'slotted',slotBy:uid},true));
    await withTimeout(db.doc('reports/'+id).set({sessionAt:at,updated:Date.now()},true));
    let msg=T(`📅 Your session slot: ${fmtDT(at)} · ${L(FMODE[md])}`,`📅 आपका session slot: ${fmtDT(at)} · ${L(FMODE[md])}`)+(f.consName?T(` · with ${f.consName}`,` · ${f.consName} के साथ`):'');
    if(md==='video'){const link=await sendVcLink(id);msg+=`\n📹 Video Call link: ${link}`}
    if(md==='call')msg+=T('\nThe team will call you at this time.','\nटीम इसी समय आपको call करेगी।');
    if(md==='chat')msg+=T('\nCome to this chat at this time.','\nइसी समय इस Chat पर आइए।');
    if(note)msg+='\n'+note;
    await pushMsg(id,'t',msg);toast(T('Slot saved ✓ student informed','Slot सेव ✓ छात्र को बता दिया'));
  }catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
}
function downloadFile(){
  const id=team.cid,f=(team.files||{})[id];if(!f)return;
  const rows=fileRows(f).map(([k,v])=>`<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('');
  const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>ConsultBaat file - ${esc(f.name||id)}</title><style>body{font-family:system-ui,sans-serif;max-width:720px;margin:30px auto;padding:0 16px;color:#06194a}th{text-align:left;padding:6px 12px 6px 0;vertical-align:top;color:#666;width:180px}td{padding:6px 0}table{border-collapse:collapse}tr{border-bottom:1px solid #eee}.s{background:#f6f1e6;padding:12px;border-radius:10px;white-space:pre-wrap}</style></head><body>
<h1>ConsultBaat · Student file</h1><p>${esc(f.src==='ai'?'Made by ConsultBaat AI':'Filled by student')} · ${esc(fmtDT(f.aiAt||f.at))}${f.slotAt?' · Slot: '+esc(fmtDT(f.slotAt)):''}</p>
${f.summary?`<div class="s">${esc(f.summary)}</div>`:''}<table>${rows}</table></body></html>`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='ConsultBaat-file-'+String(f.name||id).replace(/[^\w\u0900-\u097F-]+/g,'-').slice(0,40)+'.html';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
const liveRateFor=(c,kind)=>ownRate(consById(c.consId),kind)||rate(c.cat||'school',kind);
function drawConvHead(){
  if(team.cid)watchCall(team.cid,'t');const H=$('#convhead');if(!H||H.contains(document.activeElement)&&document.activeElement.id==='as-cons')return;
  const c=(team.inbox||[]).find(x=>x.id===team.cid)||{},row=(team.rows||[]).find(x=>x.id===team.cid),ph=row?.e.phone,w=team.cwallet;
  const live=c.live?'':`<span class="acts2">${(FREE()?['video']:['chat','video']).map(k=>`<button class="btn s ${c.liveReq&&c.liveReqKind===k?'y':'o'}" data-tlive="${k}">▶️ ${T('Start','शुरू')} ${L(LIVEN[k])} (${rupee(liveRateFor(c,k))}${T('/min','/मिनट')})</button>`).join('')}</span>`;
  H.innerHTML=`<button class="x" data-convback aria-label="${T('Back','वापस')}">←</button>
   <div class="cn"><b>${esc(c.name||row?.e.name||T('Student','छात्र'))}</b><div class="m">${sessTag(c)}</div></div>${hdCalls('xcall')}${moreBtn(1)}
   ${c.live?`<div class="hrow">${liveBar(c,w,'t')}</div>`:c.liveReq?`<div class="hrow">🔔 ${T('The student wants','छात्र चाहता है')}: <b>${esc(L(LIVEN[c.liveReqKind]))}</b></div>`:''}
   ${moreBox(`<div class="m" style="flex-basis:100%">${row?esc(row.e.rid)+' · ':''}👛 Wallet: <b>${w===undefined?'…':rupee(w?.bal||0)}</b>${c.live?` · ${T('Student has paid for','छात्र ने भुगतान किया')} ${c.paidMin||0} ${T('min','मिनट')}`:''}</div>${subLine(team.cid)}
   <button class="btn s o" data-sfopen>📋 ${T('Student file','Student File')}</button>${c.live?'':c.open?`<button class="btn s y" data-sclose>✅ ${T('End session','सेशन पूरा करें')}</button>`:`<button class="btn s o" data-sopen>🔓 ${T('Open session (no payment)','सेशन खोलें (बिना payment)')}</button>`}
   <button class="btn s o" data-svc2>📹 ${T('Send video link','Video link भेजें')}</button>
   <span class="acts2"><select class="in s" id="as-cons" style="width:auto;padding:6px 10px"><option value="">👩‍🏫 ${T('Expert: none','Expert: कोई नहीं')}</option>${consActive().map(x=>`<option value="${esc(x.id)}" ${c.consId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn s o" data-assign>${T('Assign','सौंपें')}</button></span>
   ${ph?`<a class="btn s o" href="tel:+91${esc(ph)}">📞 Call</a>`:''}${row?`<button class="btn s o" data-open="${esc(row.id)}">Enquiry</button>`:''}
   ${live}`)}`;
}
async function setSess(open){
  const id=team.cid,f=(team.files||{})[id];if(!id)return;
  if(!open&&!confirm(T('End this session? The student will need a new (paid) session to continue.','यह सेशन पूरा करें? छात्र को आगे बात करने के लिए नया सेशन (Pay) लेना होगा।')))return;
  try{
    await withTimeout(db.doc('chats/'+id).set(open?{open:true,sessKind:'gift',sessAt:Date.now(),...(f?.consId?{consId:f.consId,cons:String(f.consName||'').slice(0,80)}:{})}:{open:false},true)); // छात्र का चुना expert भी इस chat से जुड़ जाए
    await pushMsg(id,'t',open?T('🔓 The team has opened your chat session. You can send messages now.','🔓 टीम ने आपका Chat सेशन खोल दिया है। अब आप संदेश भेज सकते हैं।'):T('🙏 This session has ended. Thank you for talking to ConsultBaat! To talk more, start a new session from the chat page.','🙏 यह सेशन पूरा हुआ। ConsultBaat से बात करने के लिए धन्यवाद! आगे बात करनी हो तो Chat पेज से नया सेशन लें।'));
    toast(open?T('Session opened ✓','सेशन खुला ✓'):T('Session ended ✓','सेशन पूरा ✓'));
  }catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
}
async function sendVcLink(id){
  const row=(team.rows||[]).find(x=>x.id===id),link=jitsiLink(row?.e.rid||id.slice(0,8));
  await withTimeout(db.doc('reports/'+id).set({meet:link,updated:Date.now()},true));
  if(row)row.r.meet=link;
  return link;
}
async function teamStartLive(kind){
  const id=team.cid,c=(team.inbox||[]).find(x=>x.id===id)||{},bal=team.cwallet?.bal||0,r=liveRateFor(c,kind);
  if(bal<r)return toast(T(`The student's wallet does not have even ${rupee(r)} (1 min). Ask them to recharge.`,`छात्र के wallet में ${rupee(r)} (1 मिनट) भी नहीं है। पहले Recharge करवाएँ।`));
  if(!confirm(T(`Start ${L(LIVEN[kind])}? ${rupee(r)}/min, wallet ${rupee(bal)} (~${Math.floor(bal/r)} min)`,`${L(LIVEN[kind])} शुरू करें? ${rupee(r)}/मिनट, Wallet ${rupee(bal)} (~${Math.floor(bal/r)} मिनट)`)))return;
  try{
    await withTimeout(db.doc('chats/'+id).set({live:true,liveKind:kind,liveAt:Date.now(),liveRate:r,paidMin:0,liveReq:0},true));
    let m=`▶️ ${L(LIVEN[kind])} ${T('started!','शुरू!')} ${rupee(r)} ${T('per minute. Your wallet has','प्रति मिनट। आपके Wallet में')} ${rupee(bal)} (~${Math.floor(bal/r)} ${T('min','मिनट')}).`;
    if(kind==='video'){const l=await sendVcLink(id);m+=`\n📹 ${T('Join now on this link','अभी इस link पर जुड़ें')}: ${l}`}
    await pushMsg(id,'t',m);toast(T('Live started ✓','Live शुरू ✓'));
  }catch(e){toast(T('Could not start','शुरू नहीं हो सका'))}
}
async function teamEndLive(){
  const id=team.cid,c=(team.inbox||[]).find(x=>x.id===id);if(!c?.live||!confirm(T('End live?','Live ख़त्म करें?')))return;
  const r=c.liveRate||0,paid=c.paidMin||0,el=Math.max(1,Math.ceil((Date.now()-(c.liveAt||Date.now()))/60000));let extra=0,mins=paid;
  try{
    // Video में छात्र का app पीछे बंद हो सकता है, इसलिए बाक़ी मिनट का हिसाब यहाँ (जितना wallet में है उतना ही)
    if(c.liveKind==='video'){mins=Math.max(el,paid);extra=Math.min(Math.max(0,el-paid)*r,team.cwallet?.bal||0);
      if(extra>0)await withTimeout(db.doc('wallet/'+id).set({bal:db.inc(-extra),updated:Date.now()},true))}
    await withTimeout(db.doc('chats/'+id).set({live:false,liveReq:0},true));toast(T('Live ended ✓','Live ख़त्म ✓'));
    await pushMsg(id,'t',`⏹ ${L(LIVEN[c.liveKind])||'Live'} ${T('ended','ख़त्म')}: ${mins} ${T('min','मिनट')} · ${T('total','कुल')} ${rupee(paid*r+extra)} ${T('deducted from wallet. Thank you!','wallet से कटे। धन्यवाद!')}`);
  }catch(e){toast(T('Failed, try again','नहीं हो सका, फिर कोशिश करें'))}
}

/* ---------- Wallet और दाम ---------- */
const plans=()=>Array.isArray(site.plans)?site.plans:[];
const subActive=s=>!!s&&(s.until||0)>Date.now();
function subLine(id){const s=team.subs&&team.subs[id];return subActive(s)?`<div class="m" style="color:var(--ok);font-weight:700">💳 ${esc(s.plan)} · ${T('till','तक')} ${fmtD(s.until)}</div>`:''}
function vPlans(){
  if(PLAY)return `<div class="pg"><div class="wrap"><a class="back" href="#">← ${T('Home','होम')}</a>${playReq()}</div></div>`;
  const head=`<div class="pg"><div class="wrap"><a class="back" href="#">← ${T('Home','होम')}</a><h2>👛 ${T('Wallet & prices','Wallet और दाम')}</h2><p class="lead">${!LVE()?T('Expert sessions are paid from this wallet.','Expert के सेशन का पैसा इसी Wallet से कटता है।'):FREE()?T('Chat is free. Voice and video calls with experts are paid from this wallet.','Chat मुफ़्त है। Expert से आवाज़ और video call का पैसा इसी Wallet से कटता है।'):`<b>${T(`First ${FM()} minutes free.`,`पहले ${FM()} मिनट मुफ़्त।`)}</b> ${T('After that, live chat / video by the minute from your wallet, or a full session at one price.','उसके बाद Wallet से मिनट के हिसाब से Live Chat / Video, या पूरा सेशन एक दाम में।')}`}</p>`;
  if(!configured)return head+`<div class="panel empty">${T('The site is not connected to Firebase yet.','वेबसाइट अभी Firebase से जुड़ी नहीं है।')}</div></div></div>`;
  const P=plans(),S=chat.sel;let top='';
  if(uid){
    const s=mine.sub,p=mine.pay;
    if(subActive(s))top+=`<div class="panel" style="border:2px solid var(--ok);margin-bottom:16px"><b style="color:var(--ok)">✅ ${T('Your plan is active','आपका Plan चालू है')}: ${esc(s.plan)}</b><div style="color:var(--mut)">${T('till','तक')} ${fmtD(s.until)}</div></div>`;
    if(p)top+=p.status==='rejected'?`<div class="note" style="margin-bottom:16px;border-left:4px solid var(--red)">❌ ${T('Your payment (UTR '+esc(p.utr)+') could not be verified. Send the correct transaction ID again or ask in chat.','आपका payment (UTR '+esc(p.utr)+') verify नहीं हो सका। सही Transaction ID डालकर फिर भेजें या Chat पर पूछें।')}</div>`
      :`<div class="note" style="margin-bottom:16px">⏳ ${T('Your payment is being checked','आपका payment जाँच में है')}: <b>${esc(p.plan)}</b> · ${rupee(p.amt)} · UTR ${esc(p.utr)}</div>`;
  }
  const wal=uid?`<div class="panel wbox" style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">👛 ${T('My wallet','मेरा Wallet')}</h3><span class="wbig">${rupee(mine.wallet?.bal||0)}</span></div>
    <p class="note" style="margin-top:10px">${!LVE()?T('Use this money to book a full session with an expert.','इस पैसे से expert का पूरा सेशन Book होता है।'):FREE()?T('Use this money for a call: book a full session, or pay by the minute.','इस पैसे से call होती है: पूरा सेशन Book करें, या मिनट के हिसाब से दें।'):T('Live chat and video calls are paid from your wallet by the minute: you pay only for the time you talk.','Wallet से मिनट के हिसाब से Live Chat / Video Call होती है: जितनी देर बात, उतना पैसा।')}</p>
    ${mine.pay&&mine.pay.status!=='rejected'?'':`<label class="f" style="margin-top:12px">${T('Add money','पैसे जोड़ें')}</label><div class="chips">${TOPUPS.map(a=>`<button type="button" class="chip ${S.kind==='topup'&&S.amt===a?'on':''}" data-topup="${a}">+ ${rupee(a)}</button>`).join('')}<button type="button" class="chip" data-topup="0">${T('Other amount','दूसरी रक़म')}</button></div>`}</div>`
    :`<div class="note" style="margin-bottom:18px">👛 ${T('To see your wallet and recharge,','Wallet देखने और Recharge के लिए')} <button class="lg" style="color:var(--tx);border-color:var(--ln)" data-login>Login</button></div>`;
  const table=!LVE()?soonBox():`<h3>${T('Prices','दाम')}</h3><div class="ptab" style="margin-top:12px">${CATS.map(([k,i,t])=>`<div class="svc"><div class="n">${i}</div><h3>${L(t)}</h3>
    ${FREE()?`<div class="prow"><span>💬 Chat</span><b>${T('Free','मुफ़्त')}</b></div><div class="prow"><span>📹 ${T('Video / voice call','Video / आवाज़ call')}</span><b>${rupee(rate(k,'video'))}<small>${T('/min','/मिनट')}</small></b></div>
    <div class="acts2" style="margin-top:12px"><button class="btn s y" data-pcall="${k}">📅 ${T('Book a call','Call Book करें')}</button>`:`<div class="prow paid"><span>⏱ Live Chat</span><b>${rupee(rate(k,'chat'))}<small>${T('/min','/मिनट')}</small></b></div><div class="prow paid"><span>📹 Live Video</span><b>${rupee(rate(k,'video'))}<small>${T('/min','/मिनट')}</small></b></div>
    <div class="prow"><span>💬 ${T('Chat session','Chat सेशन')}</span><b>${rupee(price(k,'chat'))}</b></div><div class="prow"><span>📹 ${T('Video session','Video सेशन')}</span><b>${rupee(price(k,'video'))}</b></div>
    <div class="acts2" style="margin-top:12px"><button class="btn s y" data-pcat="${k}" data-pkind="">${T('Choose → chat','यह चुनें → Chat')}</button>`}</div></div>`).join('')}</div>
    <div class="note" style="margin-top:12px">🎁 <b>${FREE()?T("Chat is completely free right now","अभी Chat बिल्कुल मुफ़्त है"):T(`First ${FM()} minutes of chat completely free`,`पहले ${FM()} मिनट की Chat बिल्कुल मुफ़्त`)}:</b> <a href="#chat">${T('start now →','अभी शुरू करें →')}</a> &nbsp;${T('Topics','विषय')}: ${TOPICS.map(t=>esc(L(t))).join(' · ')}</div>`;
  const plansH=P.length?`<h3 style="margin-top:34px">${T('Long-term plans','लंबे समय के Plans')}</h3><div class="svcs" style="margin-top:12px">${P.map((p,i)=>`<div class="svc ${planSel===i?'sel':''}"><div class="n">${esc(p.days)} ${T('days','दिन')}</div><h3>${esc(p.n)}</h3><div class="price">${rupee(p.price)}</div>
   <ul>${(p.pts||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn ${planSel===i?'y':'d'}" data-plan="${i}">${planSel===i?T('✓ Chosen','✓ चुना गया'):T('Take this plan →','यह Plan लें →')}</button></div>`).join('')}</div>`:'';
  const pb=`<div id="paybox">${S.kind==='topup'&&S.amt?payBox(payItem=topItem()):planSel>=0&&P[planSel]?payBox(payItem={kind:'plan',label:P[planSel].n,amt:+P[planSel].price,days:+P[planSel].days}):''}</div>`;
  return head+top+wal+(S.kind==='topup'?pb:'')+table+plansH+(S.kind==='topup'?'':pb)+'</div></div>';
}
function payBox(it){
  if(PLAY)return '';
  if(!uid)return `<div style="margin-top:18px">${loginBox(T('Please login before paying.','Payment के लिए पहले Login करें।'))}</div>`;
  const on=!!site.rzpOn,pend=mine.pay&&mine.pay.status!=='rejected';
  const online=on?`<div class="panel" style="margin-top:16px;border:2px solid var(--yd)"><h3>${esc(it.label)}: ${rupee(it.amt)}</h3>
   <button class="btn y" style="width:100%;justify-content:center" data-rzp ${rzpBusy?'disabled':''}>${rzpLabel(it)}</button>
   <p class="note" style="margin-top:10px">🔒 ${T('UPI, card, net banking or wallet, via Razorpay. It activates automatically right after payment.','UPI, Card, Net Banking या Wallet से, Razorpay के ज़रिए। Payment होते ही अपने-आप चालू हो जाएगा।')}</p></div>`:'';
  if(pend)return online+`<div class="note" style="margin-top:16px">⏳ ${T('One payment is already being checked','आपका एक payment पहले से जाँच में है')} (${esc(mine.pay.plan)} · ${rupee(mine.pay.amt)}). ${T('Send a new one after it is verified.','उसके verify होने के बाद नया payment भेजें।')}</div>`;
  const man=manualPay(it);
  return on?online+(site.upi?`<details class="panel" style="margin-top:12px"><summary>${T('Or pay to our UPI ID and send the UTR','या हमारी UPI ID पर pay करके UTR भेजें')}</summary>${man}</details>`:''):man;
}
function manualPay(it){
  const upi=site.upi,nm=nb(site.upiName)||'ConsultBaat';
  if(!upi)return `<div class="panel" style="margin-top:16px"><h3>${esc(it.label)}: ${rupee(it.amt)}</h3><p class="note">${T('Online payment is starting soon. For now,','Online payment जल्द शुरू होगा। अभी के लिए')} <a href="#chat">${T('message the team in chat','chat में टीम को लिखें')}</a>.</p></div>`;
  const link=`upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(nm)}&am=${encodeURIComponent(it.amt)}&cu=INR&tn=${encodeURIComponent('ConsultBaat '+it.label)}`;
  return `<div class="panel" style="margin-top:16px;border:2px solid var(--yd)"><h3>${esc(it.label)}: ${T('pay','pay करें')} ${rupee(it.amt)}</h3>
   <ol class="paysteps"><li>${T('Pay','अपने UPI app (GPay, PhonePe, Paytm आदि) में')} <b>${rupee(it.amt)}</b> ${T('in your UPI app (GPay, PhonePe, Paytm etc.) using this button.','नीचे के बटन से pay करें।')}<br><a class="btn y" style="margin-top:8px" href="${esc(link)}">${T('Pay','pay करें')} ${rupee(it.amt)} ${T('with a UPI app','UPI app से')}</a></li>
   <li>${T('Or pay to this UPI ID','या इस UPI ID पर pay करें')}: <b class="en">${esc(upi)}</b> <button type="button" class="btn s o" data-copy="${esc(upi)}">Copy</button> (${esc(nm)})</li>
   <li>${T('After paying, enter the <b>UTR / transaction ID</b> shown in your UPI app:','Payment के बाद UPI app में दिखी <b>UTR / Transaction ID</b> यहाँ डालें:')}</li></ol>
   <form id="payf" class="acts2"><input class="in" id="p-utr" maxlength="30" placeholder="${T('e.g. 412345678901','जैसे 412345678901')}" style="flex:1;min-width:200px" autocomplete="off"><button class="btn d" type="submit">${T('Send','भेजें')}</button></form>
   <div class="err" id="p-err" style="margin-top:8px"></div>
   <p class="note">${it.kind==='topup'?T('The team will check the payment and add the money to your wallet.','टीम payment जाँचकर पैसे आपके Wallet में जोड़ेगी।'):it.kind==='plan'?T('The team will check the payment and start your plan.','टीम payment जाँचकर आपका Plan चालू करेगी।'):T('The team will check the payment and open your session','टीम payment जाँचकर आपका सेशन चालू करेगी')+(it.kind==='video'?T(', and send the video call link in chat.',' और Video Call का link Chat में भेजेगी।'):'.')}</p></div>`;
}
/* Razorpay: online payment (Cloud Functions order बनाते और payment जाँचते हैं) */
let rzpBusy=false,fnMod=null;
const rzpLabel=it=>rzpBusy?T('Please wait…','रुकिए…'):`💳 ${T('Pay','Pay करें')} ${rupee(it.amt)} online`;
async function callFn(name,data){
  if(!fnMod){const m=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js');fnMod={m,f:m.getFunctions(fbApp,'asia-south1')}}
  return (await fnMod.m.httpsCallable(fnMod.f,name,{timeout:30000})(data)).data;
}
function loadRzp(){
  if(window.Razorpay)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
}
function rzpReq(it){
  const r={kind:it.kind,lang:LANG};
  if(it.kind==='topup')r.amt=+it.amt;
  else if(it.kind==='plan')r.plan=it.label;
  else{r.cat=it.cat;r.topic=it.topic;Object.assign(r,consFields())}
  return r;
}
async function rzpPay(){
  const it=payItem;if(!it||!uid||rzpBusy)return;
  const busy=v=>{rzpBusy=v;$$('[data-rzp]').forEach(b=>{b.disabled=v;b.textContent=rzpLabel(it)})};
  busy(true);
  try{
    const [o]=await Promise.all([callFn('rzpOrder',rzpReq(it)),loadRzp()]);
    const rz=new window.Razorpay({key:o.keyId,amount:o.amount,currency:o.currency,order_id:o.orderId,name:'ConsultBaat',description:o.label,
      prefill:{name:meName(),email:meEmail()},theme:{color:'#ffa312'},
      handler:async r=>{
        busy(true);toast(T('Checking payment…','Payment जाँच रहे हैं…'));
        try{await callFn('rzpVerify',{orderId:r.razorpay_order_id,paymentId:r.razorpay_payment_id,signature:r.razorpay_signature});
          planSel=-1;chat.sel.kind='';chat.sel.amt=0;busy(false);
          toast(T('✅ Payment successful!','✅ Payment हो गया!'));
          if(it.kind==='chat'||it.kind==='video')location.hash='chat';render(true);
        }catch(e){busy(false);toast(T('Payment received but not confirmed yet. It will update in a minute; if not, message us in chat.','Payment मिला पर अभी confirm नहीं हुआ। एक मिनट में अपडेट होगा, न हो तो Chat में बताएँ।'))}
      },
      modal:{ondismiss:()=>busy(false)}});
    rz.on('payment.failed',r=>{busy(false);toast(T('Payment failed: ','Payment नहीं हुआ: ')+(r?.error?.description||''))});
    rz.open();
  }catch(e){busy(false);toast(e?.code==='functions/failed-precondition'?T('Online payment is off right now.','Online payment अभी बंद है।'):T('Could not start payment, try again.','Payment शुरू नहीं हो सका, फिर कोशिश करें।'))}
}
async function submitPay(){
  const it=payItem;if(!it||!uid)return;
  const utr=$('#p-utr').value.replace(/\s/g,''),err=t=>{$('#p-err').textContent=t};
  if(!/^[A-Za-z0-9]{6,30}$/.test(utr))return err(T('Enter a valid UTR / transaction ID (letters and digits only).','सही UTR / Transaction ID डालें (सिर्फ़ अक्षर और अंक)।'));
  const d={kind:it.kind,plan:String(it.label).slice(0,60),amt:+it.amt||0,utr,at:Date.now(),name:meName()};
  if(it.kind==='plan')d.days=+it.days||30;else if(it.kind!=='topup'){d.cat=it.cat;d.topic=String(it.topic).slice(0,60)}
  try{await withTimeout(db.doc('payreq/'+uid).set(d));mine.pay=d;planSel=-1;chat.sel.kind='';chat.sel.amt=0;toast(T('Sent ✓ The team will check it','भेज दिया ✓ टीम जाँच करेगी'));render(true)}catch(e){err(T('Could not send, try again.','भेजा नहीं जा सका, फिर कोशिश करें।'))}
}
/* टीम: payments जाँचें */
const utrKey=p=>String(p.utr||'').toUpperCase();
const utrUsed=p=>!!(team.utrs||{})[utrKey(p)]||Object.values(team.subs||{}).some(s=>s.utr&&utrKey(s)===utrKey(p));
function payWarn(p){
  const w=[],k=p.kind||'plan';
  if(utrUsed(p))w.push(T('This UTR was already used','यह UTR पहले इस्तेमाल हो चुका है'));
  if((team.pays||[]).some(x=>x.id!==p.id&&x.status!=='rejected'&&utrKey(x)===utrKey(p)))w.push(T('Another student sent the same UTR','यही UTR किसी और छात्र ने भी भेजा है'));
  let e=null;
  if(k==='plan'){const P=plans().find(x=>x.n===p.plan);if(P)e=Math.round(+P.price||0);else w.push(T('This plan is not in your Settings','यह Plan आपकी Settings में नहीं है'))}
  else if(k!=='topup'&&p.cat)e=price(p.cat,k);
  if(e!=null&&e!==+p.amt)w.push(T('Price should be','दाम होना चाहिए')+' '+rupee(e));
  return w;
}
async function drawSubs(force){
  const B=$('#tbody');if(!B)return;
  if(!team.pays||force){
    B.innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;
    team.rzp=[];db.collection('rzp').getLast('paidAt',30).then(q=>{team.rzp=q.docs.map(d=>({id:d.id,...d.data()})).reverse();if(route()==='team'&&team.tab==='subs'&&$('#rzpl'))$('#rzpl').innerHTML=rzpList()}).catch(()=>{});
    try{const [ps,ss]=await withTimeout(Promise.all([db.collection('payreq').get(),db.collection('subs').get()]));
      team.pays=ps.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at||0)-(a.at||0));team.subs=Object.fromEntries(ss.docs.map(d=>[d.id,d.data()]));
      team.utrs={};await withTimeout(Promise.all(team.pays.map(p=>db.doc('utrs/'+utrKey(p)).get().then(u=>{if(u.exists)team.utrs[u.id]=u.data()})))).catch(()=>{})}
    catch(e){if($('#tbody'))$('#tbody').innerHTML=`<div class="panel empty">${T('Could not load.','लोड नहीं हो सका।')} <button class="btn s d" data-subsre>${T('Try again','फिर कोशिश करें')}</button></div>`;return}
  }
  if(route()!=='team'||team.tab!=='subs'||!$('#tbody'))return;
  const pend=team.pays.filter(p=>p.status!=='rejected');
  const act=Object.entries(team.subs||{}).filter(([,s])=>subActive(s)).sort((a,b)=>a[1].until-b[1].until);
  $('#tbody').innerHTML=`<div class="acts2" style="margin:12px 0"><button class="btn s d" data-subsre>↻ ${T('Refresh','ताज़ा करें')}</button><button class="btn s o" data-tab="set">${T('Change prices / UPI','दाम / UPI बदलें')}</button></div>
  <h3>⏳ ${T('Payments to check','जाँच के लिए payments')} (${pend.length})</h3><p class="note">${T('Match the UTR and amount in your bank / UPI app, then press Activate. Top-ups go to the wallet; chat / video sessions open automatically (video also gets a link in chat).','अपने bank / UPI app में UTR और रक़म मिलाएँ, फिर Activate दबाएँ। Top-up Wallet में जुड़ता है; Chat / Video का सेशन अपने-आप खुलता है (Video के लिए link भी Chat में जाता है)।')}</p>
  <div class="list" style="margin:10px 0 24px">${pend.length?pend.map(p=>`<div class="row" style="cursor:default"><span class="id">${rupee(p.amt)}</span><span><b>${esc(p.name||T('Student','छात्र'))}</b> · ${L(KINDN[p.kind||'plan']).split(' ')[0]} ${esc(p.plan)}<br>
   <span class="m">UTR: <b>${esc(p.utr)}</b> · ${fmtDT(p.at)}${p.topic?' · '+esc(topicN(p.topic)):''}</span>${payWarn(p).map(x=>`<br><b style="color:var(--red)">⚠ ${x}</b>`).join('')}</span>
   <span class="acts2"><button class="btn s y" data-pact="${esc(p.id)}">✅ Activate</button><button class="btn s o" data-prej="${esc(p.id)}" aria-label="Reject">❌</button></span></div>`).join(''):`<div class="panel empty">${T('No pending payments.','कोई pending payment नहीं।')}</div>`}</div>
  <h3>💳 ${T('Online payments (Razorpay), latest','Online payments (Razorpay), हाल के')}</h3><p class="note">${T('These activate automatically. Nothing to do here.','ये अपने-आप चालू हो जाते हैं, यहाँ कुछ नहीं करना।')}</p>
  <div class="list" id="rzpl" style="margin:10px 0 24px">${rzpList()}</div>
  <h3>✅ ${T('Active plans','चालू Plans')} (${act.length})</h3>
  <div class="list" style="margin-top:10px">${act.length?act.map(([id,s])=>`<div class="row" style="cursor:default"><span class="id">${esc(s.plan)}</span><span><b>${esc(s.name||T('Student','छात्र'))}</b><br><span class="m">${T('till','तक')} ${fmtD(s.until)} · ${rupee(s.amt)}</span></span><button class="btn s o" data-tchat="${esc(id)}">💬 Chat</button></div>`).join(''):`<div class="panel empty">${T('No active plans.','अभी कोई चालू Plan नहीं।')}</div>`}</div>`;
}
function rzpList(){
  const a=team.rzp||[];
  return a.length?a.map(p=>`<div class="row" style="cursor:default"><span class="id">${rupee(p.amt)}</span><span><b>${esc(p.name||T('Student','छात्र'))}</b> · ${L(KINDN[p.kind]||['',''])} ${p.kind==='plan'?esc(p.plan):p.topic?'· '+esc(topicN(p.topic)):''}<br><span class="m">${fmtDT(p.paidAt)} · ${esc(p.paymentId||'')}</span></span><button class="btn s o" data-tchat="${esc(p.uid)}">💬 Chat</button></div>`).join('')
   :`<div class="panel empty">${T('No online payments yet.','अभी कोई online payment नहीं।')}</div>`;
}
async function payAct(id){
  const p=(team.pays||[]).find(x=>x.id===id);if(!p)return;
  const kind=p.kind||'plan',nm=p.name||T('Student','छात्र'),U=utrKey(p),now=Date.now();
  const w=payWarn(p),warn=w.length?'\n\n⚠ '+w.join('\n⚠ '):'';
  try{
    if(!team.utrs)team.utrs={};
    const u=await withTimeout(db.doc('utrs/'+U).get());if(u.exists)team.utrs[U]=u.data();
    if(utrUsed(p)){alert(T(`UTR ${p.utr} was already used for an earlier payment. It cannot be activated again. Reject it if it is a repeat.`,`UTR ${p.utr} पहले के एक payment में इस्तेमाल हो चुका है। इसे दोबारा Activate नहीं कर सकते। दोहराया हुआ हो तो Reject करें।`));return drawSubs()}
    let ops,msg='',ok;
    if(kind==='topup'){
      if(!confirm(T(`Add ${rupee(p.amt)} to ${nm}'s wallet?\nUTR ${p.utr}`,`${nm} के Wallet में ${rupee(p.amt)} जोड़ें?\nUTR ${p.utr}`)+warn))return;
      ops=[['wallet/'+id,{bal:db.inc(+p.amt||0),updated:now},'set']];
      msg=T(`💰 ${rupee(p.amt)} has been added to your wallet, thank you! You can start a live chat / video call now.`,`💰 ${rupee(p.amt)} आपके Wallet में जुड़ गए, धन्यवाद! अब आप Live Chat / Video Call शुरू कर सकते हैं।`);
      ok=T('Added to wallet ✓','Wallet में जुड़ गया ✓');
    }else if(kind==='plan'){
      const P=plans().find(x=>x.n===p.plan),days=+(P?.days||p.days||30);
      if(!confirm(T(`Activate "${p.plan}" (${days} days) for ${nm}?\nUTR ${p.utr} · ${rupee(p.amt)}`,`${nm} का "${p.plan}" (${days} दिन) चालू करें?\nUTR ${p.utr} · ${rupee(p.amt)}`)+warn))return;
      const cur=(team.subs||{})[id],from=subActive(cur)?cur.until:now;
      const s={plan:p.plan,amt:p.amt,utr:p.utr,name:p.name||'',until:from+days*86400000,updated:now,by:uid};
      ops=[['subs/'+id,s,'new']];ok=T('Plan active ✓','Plan चालू ✓');
    }else{
      if(!confirm(T(`Open ${L(KINDN[kind])} for ${nm}?\nUTR ${p.utr} · ${rupee(p.amt)}`,`${nm} का ${L(KINDN[kind])} चालू करें?\nUTR ${p.utr} · ${rupee(p.amt)}`)+warn))return;
      ops=[['chats/'+id,{open:true,sessKind:'paid',sessAt:now,cat:p.cat||'',topic:p.topic||'',...(p.name?{name:p.name}:{})},'set']];
      msg=T(`✅ Payment of ${rupee(p.amt)} received, thank you! Your ${kind==='video'?'video call':'chat'} session is open.`,`✅ ${rupee(p.amt)} का payment मिल गया, धन्यवाद! आपका ${kind==='video'?'Video Call':'Chat'} सेशन चालू है।`);
      ok=T('Session open ✓ message sent to student','सेशन चालू ✓ छात्र को संदेश चला गया');
    }
    // पैसा, UTR का record और request हटाना एक साथ: या तो सब होगा या कुछ नहीं। UTR दोबारा नहीं बन सकता, इसलिए दो बार दबाने पर भी पैसा एक ही बार जुड़ता है
    const used={uid:id,amt:+p.amt||0,kind,at:now};
    await withTimeout(db.batch([...ops,['utrs/'+U,used,'new'],['payreq/'+id,null,'del']]));
    team.utrs[U]=used;if(kind==='plan')(team.subs=team.subs||{})[id]=ops[0][1];
    team.pays=team.pays.filter(x=>x.id!==id);toast(ok);drawSubs();
    try{
      if(kind==='video'){const link=await sendVcLink(id);msg+=`\n📹 Video Call link: ${link}\n`+T('The team will tell you the time; join on this link then.','टीम आपको समय बताएगी, उसी समय इस link पर जुड़ें।')}
      if(msg)await pushMsg(id,'t',msg);
    }catch(e){toast(T('Payment done, but the message to the student was not sent. Write to them in Chat.','Payment हो गया, पर छात्र को संदेश नहीं गया। Chat में ख़ुद लिख दें।'),7000)}
  }catch(e){toast(T('Not confirmed. Press Refresh and check. Pressing Activate again is safe: the money is added only once.','पक्का नहीं हुआ। "ताज़ा करें" दबाकर देखें। दोबारा Activate दबाना सुरक्षित है: पैसा एक ही बार जुड़ेगा।'),8000)}
}
async function payRej(id){
  if(!confirm(T('Reject this payment? The student will see "not verified".','यह payment reject करें? छात्र को "verify नहीं हुआ" दिखेगा।')))return;
  try{await withTimeout(db.doc('payreq/'+id).set({status:'rejected'},true));team.pays=team.pays.filter(x=>x.id!==id);toast(T('Rejected','Reject किया'));drawSubs()}catch(e){toast(T('Failed','नहीं हो सका'))}
}

/* टीम: सेटिंग्स */
function drawSettings(){
  const B=$('#tbody');if(!B)return;
  const pl=plans().map(p=>[p.n,p.price,p.days,(p.pts||[]).join('; ')].join(' | ')).join('\n');
  const grid=(pre,fn,max)=>`<div class="prices">${CATS.map(([k,i,t])=>`<div><b>${i} ${L(t)}</b><label>${pre==='rt'?'⏱':'💬'} Chat <input class="in" id="${pre}-${k}-chat" inputmode="numeric" maxlength="${max}" value="${fn(k,'chat')}"></label><label>📹 Video <input class="in" id="${pre}-${k}-video" inputmode="numeric" maxlength="${max}" value="${fn(k,'video')}"></label></div>`).join('')}</div>`;
  const sw=(k,on,t,d,b)=>`<div class="paysw ${on?'on':''}"><div><b>${t}</b><p>${d}</p></div><button type="button" class="btn ${on?'o':'y'}" data-paysw="${k}">${b}</button></div>`,fr=FREE(),pp=site.playPay===true;
  const payCard=`<div class="panel" style="margin-top:12px"><h3>💰 ${T('Free or paid','मुफ़्त या Paid')}</h3>
   ${sw('chat',!fr,fr?'🎁 '+T('Live chat is FREE now','Live Chat अभी मुफ़्त है'):'💰 '+T('Live chat is PAID now','Live Chat अभी Paid है'),fr?T(`When you turn on paid: first ${FM()} minutes free, then the per-minute price from the wallet.`,`Paid चालू करने पर: पहले ${FM()} मिनट मुफ़्त, फिर मिनट के हिसाब से Wallet से पैसे।`):T('New students get free minutes first, then pay per minute.','नए छात्र को पहले मुफ़्त मिनट, फिर मिनट के हिसाब से पैसे।'),fr?T('Turn on paid','Paid चालू करें'):T('Make it free','मुफ़्त करें'))}
   ${sw('live',LVE(),LVE()?'🔴 '+T('Live consultant is ON','Live Consultant चालू है'):'🔜 '+T('Live consultant: Coming soon','Live Consultant: Coming Soon'),LVE()?T('Students can connect live and pay by the minute.','छात्र सीधे Live जुड़ सकते हैं, मिनट के हिसाब से।'):T('Students request a session. You give the time in chat.','छात्र सेशन माँगते हैं। आप chat में समय देते हैं।'),LVE()?T('Turn off','बंद करें'):T('Turn on','चालू करें'))}
   ${sw('play',pp,'📱 '+(pp?T('Google Play app: payment is ON','Play Store वाली app: payment चालू'):T('Google Play app: payment is OFF','Play Store वाली app: payment बंद')),pp?T('Wallet and prices are shown there too.','वहाँ भी Wallet और दाम दिखते हैं।'):T('Wallet and prices are hidden there. Students send a request.','वहाँ Wallet और दाम छिपे हैं। छात्र request भेजते हैं।'),pp?T('Turn off','बंद करें'):T('Turn on','चालू करें'))}</div>`;
  B.innerHTML=`<div class="panel" style="margin-top:12px" id="uses"></div>`+payCard+`<div class="panel" style="margin-top:12px"><h3>⚙️ ${T('Settings','सेटिंग्स')}</h3><p class="note">${T('Students see this on the chat and wallet pages.','ये जानकारी छात्रों को Chat और Wallet पेज पर दिखती है।')}</p>
  <div class="form" style="margin-top:12px">
   <div><label class="f" for="s-ph">📞 ${T('Number for calls','Call के लिए नंबर')}</label><input class="in" id="s-ph" inputmode="numeric" maxlength="10" value="${esc(site.phone)}"></div>
   <div><label class="f" for="s-upi">UPI ID <small>(${T('for payments','payment के लिए')})</small></label><input class="in" id="s-upi" maxlength="60" placeholder="consultbaat@okaxis" value="${esc(site.upi)}"></div>
   <div><label class="f" for="s-upn">${T('Name shown on UPI','UPI पर दिखने वाला नाम')}</label><input class="in" id="s-upn" maxlength="60" value="${esc(nb(site.upiName))}"></div>
   <div class="full"><label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="s-rzp" style="width:20px;height:20px" ${site.rzpOn?'checked':''}> 💳 ${T('Online payment (Razorpay) on','Online payment (Razorpay) चालू')}</label><p class="note" style="margin-top:6px">${T('Turn on only after the Razorpay keys and Cloud Functions are set up (see SETUP.md). Students then pay online and everything activates automatically; the UPI + UTR option stays as a backup.','Razorpay keys और Cloud Functions सेट होने के बाद ही चालू करें (SETUP.md देखें)। फिर छात्र online pay करेंगे और सब अपने-आप चालू होगा; UPI + UTR वाला तरीका backup में रहेगा।')}</p></div>
   <div class="full"><label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="s-ai" style="width:20px;height:20px" ${site.aiOn?'checked':''}> 🤖 ${T('ConsultBaat AI answers when the team is offline','टीम offline हो तो ConsultBaat AI जवाब दे')}</label>
    <p class="note" style="margin-top:6px">${T('Uses Google Gemini through Firebase AI Logic (free tier). Turn on only after enabling AI Logic in the Firebase console (see SETUP.md). AI answers every student: up to 12 replies in one chat and 25 a day per student. The team shows as Online while this dashboard is open.','Firebase AI Logic से Google Gemini (free tier)। Firebase Console में AI Logic चालू करने के बाद ही on करें (SETUP.md देखें)। AI हर छात्र को जवाब देता है: एक chat में 12 तक, दिन में 25 तक। यह dashboard खुला रहने तक टीम Online दिखती है।')}</p>
    <label class="f" for="s-aim" style="margin-top:8px">${T('AI model','AI model')}</label><input class="in" id="s-aim" maxlength="60" placeholder="gemini-2.5-flash" value="${esc(site.aiModel||'')}"></div>
   <div><label class="f" for="s-fm">🎁 ${T('Free minutes with an expert (if the expert has not set their own)','Expert के साथ मुफ़्त मिनट (expert ने अपने न रखे हों तो)')}</label><input class="in" id="s-fm" type="number" min="1" max="60" value="${FM()}"></div>
   <div class="full"><label class="f">⏱ ${T('Live price (₹ per minute, from wallet). Each expert can also have their own price (Experts → Edit).','Live का दाम (₹ प्रति मिनट, Wallet से कटता है)। हर expert का अपना दाम भी रख सकते हैं (Experts → Edit)।')}</label>${grid('rt',rate,5)}</div>
   <div class="full"><label class="f">📦 ${T('Full session price (₹)','पूरे सेशन का दाम (₹)')} <small>(${T('first chat minutes are free','पहले मुफ़्त मिनट अलग')})</small></label>${grid('pr',price,6)}</div>
   <div class="full"><label class="f" for="s-pl">💳 ${T('Long-term plans','लंबे समय के Plans')} <small>(${T('optional. Each line: name | price | days | benefits separated by ;','ज़रूरी नहीं। हर लाइन: नाम | दाम | दिन | फ़ायदे, ; से अलग')})</small></label>
   <textarea class="in" id="s-pl" maxlength="3000" style="min-height:90px" placeholder="Monthly | 499 | 30 | Unlimited chat; 1 video call">${esc(pl)}</textarea></div>
  </div><div class="ssave"><div class="err" id="s-err"></div><span id="s-un" hidden>⚠️ ${T('Not saved yet','अभी सेव नहीं हुआ')}</span><button class="btn y" data-sset>💾 ${T('Save','सेव करें')}</button></div></div>`;
  drawUses();
}
/* एक बटन से: chat मुफ़्त / paid, और Play Store वाली app में payment चालू / बंद */
async function paySwitch(k){
  const un=$('#s-un');if(un&&!un.hidden)return toast(T('First press Save below, then change this.','पहले नीचे Save दबाएँ, फिर इसे बदलें।'),4500);
  const fr=FREE(),pp=site.playPay===true;let v,q;
  if(k==='chat'){
    if(fr&&!site.upi&&!site.rzpOn)return toast(T('First add your UPI ID below and save it, so students can pay.','पहले नीचे अपनी UPI ID डालकर Save करें, ताकि छात्र पैसे दे सकें।'),5500);
    if(fr)try{await withTimeout(db.doc('bills/check').set({at:Date.now()}));await db.doc('bills/check').del()}catch(e){return toast(T('First publish the new Firestore rules, then turn on paid chat.','पहले Firebase में नई Rules publish करें, फिर Paid Chat चालू करें।'),6000)}
    v={freeChat:!fr};q=fr?T(`Turn on paid chat? Students get ${FM()} free minutes, then pay per minute. Free chats running longer than that will stop now.`,`Paid Chat चालू करें? छात्र को ${FM()} मिनट मुफ़्त, फिर मिनट के हिसाब से पैसे। इससे लंबी चल रही मुफ़्त Chat अभी रुक जाएँगी।`):T('Make chat free for everyone?','सबके लिए Chat मुफ़्त करें?')}
  else if(k==='live'){v={liveOn:!LVE()};q=LVE()?T('Show "Coming soon" and take only session requests?','"Coming Soon" दिखाएँ और सिर्फ़ सेशन की request लें?'):T('Turn on live consultant for everyone? Experts must be online.','सबके लिए Live Consultant चालू करें? Experts को online रहना होगा।')}
  else{v={playPay:!pp};q=pp?T('Hide wallet and payment in the Google Play app?','Play Store वाली app में Wallet और payment छिपाएँ?'):T('Show wallet and payment in the Google Play app?','Play Store वाली app में Wallet और payment दिखाएँ?')}
  if(!confirm(q))return;
  try{await withTimeout(db.doc('site/settings').set({...v,updated:Date.now()},true));Object.assign(site,v);setPlay();drawSettings();toast(T('Changed ✓','बदल गया ✓'))}catch(e){toast(T('Could not change. Try again.','नहीं बदला। फिर कोशिश करें।'))}
}
async function saveSettings(btn){
  const v=id=>$('#'+id).value.trim(),err=t=>{$('#s-err').textContent=t};
  const ph=v('s-ph').replace(/\D/g,''),wa=site.wa||'',upi=v('s-upi');
  if(ph&&!/^[6-9]\d{9}$/.test(ph))return err(T('Call number must be 10 digits.','Call नंबर 10 अंकों का होना चाहिए।'));
  if(upi&&!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upi))return err(T('UPI ID does not look right (e.g. name@okaxis).','UPI ID सही नहीं लगती (जैसे name@okaxis)।'));
  const tbl=pre=>{const o={};for(const [k] of CATS){o[k]={};for(const x of ['chat','video']){const s=v(`${pre}-${k}-${x}`);if(!/^\d{1,6}$/.test(s)||+s<1)return null;o[k][x]=+s}}return o};
  const rates=tbl('rt'),prices=tbl('pr');
  if(!rates||!prices)return err(T('Write all prices as whole rupees of 1 or more.','सभी दाम 1 या उससे ज़्यादा रुपये के अंकों में लिखें।'));
  const P=[];
  for(const l of lines(v('s-pl'))){
    const a=l.split('|').map(x=>x.trim()),pr=+String(a[1]||'').replace(/\D/g,''),days=+String(a[2]||'').replace(/\D/g,'');
    if(!a[0]||!pr||!days)return err(T('This plan line is wrong: "'+l+'" (name | price | days | benefits)','यह Plan लाइन सही नहीं: "'+l+'" (नाम | दाम | दिन | फ़ायदे)'));
    P.push({n:a[0].slice(0,60),price:pr,days,pts:a.slice(3).join('|').split(';').map(x=>x.trim()).filter(Boolean).slice(0,10)});
  }
  if(new Set(P.map(p=>p.n)).size!==P.length)return err(T('Two plans cannot have the same name.','दो Plans का नाम एक जैसा नहीं हो सकता।'));
  btn.disabled=true;
  try{await withTimeout(db.doc('site/settings').set({phone:ph,wa,upi,upiName:v('s-upn'),rzpOn:!!$('#s-rzp')?.checked,aiOn:!!$('#s-ai')?.checked,freeChat:FREE(),playPay:site.playPay===true,liveOn:LVE(),freeMin:Math.min(60,Math.max(1,Math.round(+v('s-fm'))||5)),aiModel:v('s-aim').replace(/[^\w.\-]/g,'').slice(0,60),prices,rates,plans:P.slice(0,6),updated:Date.now()}));if($('#s-un'))$('#s-un').hidden=true;toast(T('Saved ✓ New prices are live','सेव हो गया ✓ नए दाम चालू'),4000)}catch(e){err(T('Could not save.','सेव नहीं हो सका।'))}
  btn.disabled=false;
}

/* ---------- टीम डैशबोर्ड के tabs ---------- */
const TT=[['enq',['📋 Enquiries','📋 Enquiry']],['chat',['💬 Chat','💬 Chat']],['cons',['👩‍🏫 Experts','👩‍🏫 Consultants']],['subs',['💳 Payments','💳 Payments']],['fb',['📣 Feedback','📣 Feedback']],['del',['🗑️ Delete requests','🗑️ Delete requests']],['set',['⚙️ Settings','⚙️ सेटिंग्स']]];
function teamBody(){
  const B=$('#tbody');if(!B||!teamOpen())return;
  $$('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===team.tab));
  startInbox();drawUnread();
  if(!team.subs)db.collection('subs').get().then(q=>{team.subs=Object.fromEntries(q.docs.map(d=>[d.id,d.data()]))}).catch(()=>{});
  if(team.tab==='enq'){
    B.innerHTML=`<div class="acts2" style="margin-top:12px"><input class="in" id="tq" placeholder="${T('Search by name, ID, number or city','नाम, ID, नंबर या शहर से खोजें')}" style="max-width:360px" value="${esc(team.q)}"><button class="btn s d" data-reload>↻ ${T('Refresh','ताज़ा करें')}</button></div>
    <div class="stats" id="tstats"></div><div class="list" id="tlist"><p>${T('Loading…','लोड हो रहा है…')}</p></div>`;
    loadTeam(false);
  }else{
    if(!team.rows)loadTeam(false);
    if(team.tab==='chat')team.cid?drawConv():drawInbox();
    else if(team.tab==='cons')drawConsAdmin();
    else if(team.tab==='subs')drawSubs();
    else if(team.tab==='fb')drawFb();
    else if(team.tab==='del')drawDels();
    else drawSettings();
  }
}

/* ---------- events ---------- */
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.id==='ed'){closeEd();return}
  if(t.closest('[data-login]')){login();return}
  if(t.closest('[data-logout]')){logout();return}
  {const up=t.closest('[data-up]');if(up){upClick(up);return}}
  {const tt=t.closest('[data-tt]');if(tt){ttClick(tt.dataset.tt);return}}
  {const pp=t.closest('[data-ppt]');if(pp){pptClick(pp.dataset.ppt);return}}
  {const st=t.closest('[data-st]');if(st){stClick(st.dataset.st);return}}
  if(t.closest('[data-cashare]')){caShare(t.closest('[data-cashare]').dataset.cashare);return}
  if(t.closest('[data-sback]')){ev.preventDefault();location.hash=backHash||'';return}
  const b=t.closest('button[data-lang],[data-sreq],[data-aiflag],[data-more],[data-sfopen],[data-smini],[data-sfull],[data-ncat],[data-spk],[data-nlg],[data-install],[data-paysw],[data-oldchat],[data-delchat],[data-cmpl],[data-rvok],[data-rvno],[data-ars],[data-arw],[data-aigo],[data-repnow],[data-vcall],[data-vopt],[data-xcall],[data-plus],[data-money],[data-cam],[data-goto],[data-vask],[data-bks],[data-pcall],[data-ccat],[data-vlink],[data-svideo],[data-sexp],[data-vend],[data-vmic],[data-vcam],[data-vjoin],[data-xgo],[data-xslot],[data-xslotx],[data-gcont],[data-book],[data-xfee],[data-tellus],[data-dept],[data-rs],[data-jf],[data-jedit],[data-ast],[data-aok],[data-sfile],[data-xconv],[data-xback],[data-xstart],[data-xend],[data-xlive],[data-assign],[data-hf],[data-callgo],[data-ccall],[data-uncons],[data-lreq],[data-lcancel],[data-lend],[data-tlend],[data-tlive],[data-topup],[data-gcat],[data-gtopic],[data-gkind],[data-gfree],[data-gplan],[data-pcat],[data-sclose],[data-sopen],[data-svc2],[data-unpref],[data-jitsi],[data-tchat],[data-tab],[data-conv],[data-convback],[data-cf],[data-cchat],[data-cedit],[data-cfield],[data-csave],[data-cdel],[data-cpdel],[data-gfil],[data-scat],[data-bcat],[data-bmed],[data-smore],[data-bopen],[data-plan],[data-copy],[data-rzp],[data-fpick],[data-clive],[data-fileed],[data-filecancel],[data-fdl],[data-pact],[data-prej],[data-delreq],[data-delcancel],[data-delwipe],[data-deldone],[data-subsre],[data-sset],[data-notify],[data-quick],[data-svc],[data-pick],[data-int],[data-print],[data-reload],[data-f],[data-open],[data-close],[data-save]');if(!b)return;
  const d=b.dataset,has=k=>k in d;
  if(has('lang')){tkForm();setLang(d.lang);return}
  if(has('nlg')){newsLg=d.nlg;render(true);return}
  if(has('install')){doInstall();return}
  if(has('oldchat')){chat.showOld=!chat.showOld;drawMsgs('s');return}
  if(has('delchat')){delChat();return}
  if(has('arw')){location.hash='help';setTimeout(()=>$('#arf')?.scrollIntoView({behavior:'smooth',block:'center'}),500);return}
  if(has('cmpl')){complain();return}
  if(has('rvok')||has('rvno')){rvSet(d.rvok||d.rvno,has('rvok'));return}
  if(has('ars')){arS=+d.ars;$$('[data-ars]').forEach(x=>x.classList.toggle('on',+x.dataset.ars<=arS));return}
  if(has('spk')){speak(b);return}
  if(has('aigo')){chat.sel.cons=null;chat.sel.want='';chat.ai=true;chat.mini=false;if(route()==='chat')tryAi();else location.hash='chat';return}
  if(has('hf')){conQ.f=d.hf;conQ.q='';location.hash='experts';return}
  if(has('sreq')){askSess(d.sreq);return}
  if(!LVE()&&((d.cchat&&!FREE())||d.ccall)&&!(isOpen(mine.chat)&&mine.chat.consId===(d.cchat||d.ccall))){askSess(d.cchat||d.ccall);return}
  if(!LVE()&&(has('ccall')||has('pcall')||has('pcat')||has('lreq')||has('gcont')||has('gkind')||(has('callgo')&&!isOpen(mine.chat)))){askSess('');return}
  if(has('callgo')){chat.sel.want='video';location.hash='chat';return}
  if(has('cchat')||has('ccall')){
    const id=d.cchat??d.ccall,c=id?(cons||[]).find(x=>x.id===id):null;
    chat.sel.cons=c?{id:c.id,name:c.name}:null;chat.sel.want=has('ccall')?'video':'chat';
    const m=mine.chat;if(c&&uid&&FREE()&&has('cchat')&&isOpen(m)&&!m.live&&m.consId!==c.id&&!bookedNow())pickCons(c.id); // खुली (AI वाली) chat भी अब इसी expert के पास जाए
    if(c&&(m?.open||m?.live))chat.draft=T(`Hello, I would like to talk to ${c.name}. `,`नमस्ते, मैं ${c.name} से बात करना चाहता/चाहती हूँ। `);
    chat.call=has('ccall')&&FREE();if(location.hash==='#chat')render();else location.hash='chat';return}
  if(has('uncons')){chat.sel.cons=null;drawChatHead();return}
  if(PLAY&&(has('bks')||has('lreq')||has('topup')||has('gkind')||has('gcont')||has('book')||has('plan')||has('pcat'))){playGo();return}
  if(has('lreq')){reqLive(d.lreq);return}
  if(has('lcancel')){cancelReq();return}
  if(has('lend')){if(confirm(T('End live?','Live ख़त्म करें?')))endLive();return}
  if(has('tlend')){teamEndLive();return}
  if(has('tlive')){teamStartLive(d.tlive);return}
  if(has('topup')){planSel=-1;pickTopup(+d.topup);return}
  if(has('gcat')){chat.sel.cat=d.gcat;drawGate();return}
  if(has('gtopic')){chat.sel.topic=d.gtopic;drawGate();return}
  if(has('gkind')){chat.sel.kind=d.gkind;drawGate();return}
  if(has('gfree')){startSess('free');return}
  if(has('gplan')){startSess('plan');return}
  if(has('pcall')){chat.sel.cat=d.pcall;chat.call=true;location.hash='chat';return}
  if(has('pcat')){chat.sel.cat=d.pcat;if(d.pkind)chat.sel.kind=d.pkind;location.hash='chat';return}
  if(has('sclose')){setSess(false);return}
  if(has('sopen')){setSess(true);return}
  if(has('vcall')){startCall(d.vcall==='aud');return}
  if(has('vopt')){if(d.vopt==='x')$('#tsendf').innerHTML='';else videoPanel();return}
  if(has('plus')){const on=$('#plus').hidden;if(on)$('#cin')?.blur();plusShow(on);if(!on)$('#cin')?.focus();return}
  if(has('money')){moneyTap();return}
  if(has('cam')){pptOpen(1);upPick(d.cam);return}
  if(has('goto')){location.hash=d.goto;return}
  if(has('xcall')){if(vidOk(convChat()))startCall(d.xcall==='aud');else videoPanel();return}
  if(has('vask')){askInv(d.vask);return}
  if(has('bks')){callSheet(1);return}
  if(has('ccat')){chat.sel.cat=d.ccat;if(mine.chat)mine.chat.cat=d.ccat;callSheet();return}
  if(has('vlink')){sendVideoLink();return}
  if(has('svideo')){stuVideo(d.svideo==='aud');return}
  if(has('sexp')){chat.mini=true;drawSHead(true);scrollTo(0,0);return}
  if(has('vjoin')){joinCall();return}
  if(has('vend')){endCall();return}
  if(has('vmic')){toggleTrack('audio',b);return}
  if(has('vcam')){toggleTrack('video',b);return}
  if(has('xgo')){xGo();return}
  if(has('xslot')){const E=$('#xslotf');if(E&&E.innerHTML)E.innerHTML='';else xSlotForm();return}
  if(has('gcont')){selfLive();return}
  if(has('book')){bookSess(d.book);return}
  if(has('xfee')){saveXFee();return}
  if(has('scat')){sCat=d.scat;render(true);return}
  if(has('gfil')){gFil=d.gfil;render(true);return}
  if(has('bcat')){bCat=d.bcat;bQ='';render(true);return}
  if(has('bmed')){bMed=d.bmed;render(true);return}
  if(has('bopen')){bCat=d.bopen;bQ='';location.hash='books';return}
  if(has('smore')){sAll=true;drawGuideExtras();return}
  if(has('cpdel')){if(cEdit){cEdit.up='';$('#c-photo').value='';$('#c-pv').textContent='📷'}return}
  if(has('ncat')){newsF=d.ncat;$$('[data-ncat]').forEach(b=>b.classList.toggle('on',b.dataset.ncat===newsF));drawNews();return}
  if(has('tellus')){chat.fileEd=true;location.hash='chat';return}
  if(has('dept')){conQ.f='d:'+d.dept;conQ.q='';location.hash='experts';return}
  if(has('rs')){chat.rs=+d.rs;$$('[data-rs]').forEach(x=>x.classList.toggle('on',+x.dataset.rs<=chat.rs));return}
  if(has('jf')){const k=d.jf;jSel=jSel.includes(k)?jSel.filter(x=>x!==k):jSel.length<6?[...jSel,k]:jSel;b.classList.toggle('on',jSel.includes(k));return}
  if(has('jedit')){chat.jEdit=true;render(true);return}
  if(has('ast')){const [id,st]=d.ast.split('|');setAppStatus(id,st);return}
  if(has('aok')){approveApp(d.aok);return}
  if(has('sfile')){sendFileForm();return}
  if(has('xconv')){moreOn=false;convPush();xp.cid=d.xconv;xp.cUnsub&&xp.cUnsub();xp.cUnsub=null;xp.cmsgs=null;drawXConv();warm();return}
  if(has('xslotx')){$('#xslotf').innerHTML='';return}
  if(has('more')){moreOn=!moreOn;const x=$('.hmore');if(x)x.hidden=!moreOn;t.closest('[data-more]').setAttribute('aria-expanded',moreOn);return}
  if(has('sfopen')){$('#tfile')?.classList.toggle('on');return}
  if(has('repnow')){autoRep(1);return}
  if(has('smini')){autoRep();chat.mini=true;drawSHead(true);scrollTo(0,0);return}
  if(has('sfull')){chat.mini=false;drawSHead(true);const M=$('#msgs');M.scrollTop=M.scrollHeight;return}
  if(has('xback')){moreOn=false;if(history.state?.conv)history.back();endCall(true);const mc=myCons();if(mc&&consBusy(mc))db.doc('consultants/'+mc.id).set({busyUntil:0},true).catch(()=>{});pStop('e');xp.cUnsub&&xp.cUnsub();xp.cUnsub=null;xp.cid=null;xp.cmsgs=null;drawXInbox();return}
  if(has('xstart')){xStart(d.xstart);return}
  if(has('xend')){xEnd();return}
  if(has('xlive')){xToggleLive();return}
  if(has('assign')){assignCons();return}
  if(has('svc2')){const id=team.cid;if(!id||!confirm(T('Create a new Jitsi video link and send it to the student in chat?','नया Jitsi Video Call link बनाकर छात्र को Chat में भेजें?')))return;sendVcLink(id).then(l=>pushMsg(id,'t',T('📹 Your video call link: ','📹 आपकी Video Call का link: ')+l+'\n'+T('Join on this link at the agreed time.','तय समय पर इस link पर जुड़ें।'))).then(()=>toast(T('Link sent ✓','Link भेज दिया ✓')),()=>toast(T('Failed','नहीं हो सका')));return}
  if(has('unpref')){form.pref=null;b.closest('.note').remove();return}
  if(has('jitsi')){$('#e-meet').value=jitsiLink(d.jitsi);toast(T('Link created, now save','Link बन गया, अब सेव करें'));return}
  if(has('tchat')){openConv(d.tchat);return}
  if(has('tab')){team.tab=d.tab;if(d.tab!=='chat'){team.cid=null;stopConv()}teamBody();return}
  if(has('conv')){openConv(d.conv);return}
  if(has('convback')){moreOn=false;if(history.state?.conv)history.back();team.cid=null;stopConv();teamBody();return}
  if(has('cf')){conQ.f=d.cf;drawCons();return}
  if(has('cedit')){openConsEd(d.cedit);return}
  if(has('cfield')){const k=d.cfield,i=cEdit.fields.indexOf(k);i<0?cEdit.fields.push(k):cEdit.fields.splice(i,1);b.classList.toggle('on',i<0);return}
  if(has('csave')){saveCons(b);return}
  if(has('cdel')){delCons();return}
  if(has('plan')){planSel=+d.plan;chat.sel.kind='';render(true);const p=$('#paybox');p&&p.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(has('fpick')){pickCons(d.fpick);return}
  if(has('clive')){toggleLive(d.clive);return}
  if(has('fileed')){chat.fileEd=true;drawFile();$('#cfile')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(has('filecancel')){chat.fileEd=false;if(route()==='book'&&!mine.intake){location.hash='';return}drawFile();return}
  if(has('fdl')){downloadFile();return}
  if(has('rzp')){rzpPay();return}
  if(has('aiflag')){aiFlag(+d.aiflag);return}
  if(has('copy')){navigator.clipboard?.writeText(d.copy).then(()=>toast(T('Copied ✓','Copy हो गया ✓')),()=>toast(d.copy));return}
  if(has('pact')){payAct(d.pact);return}
  if(has('prej')){payRej(d.prej);return}
  if(has('delreq')){sendDel();return}
  if(has('delcancel')){cancelDel();return}
  if(has('delwipe')){wipeUser(d.delwipe);return}
  if(has('deldone')){delDone(d.deldone);return}
  if(has('subsre')){drawSubs(true);return}
  if(has('sset')){saveSettings(b);return}
  if(has('paysw')){paySwitch(d.paysw);return}
  if(has('notify')){askNotify();return}
  if(has('quick')){quickMsg();return}
  if(has('svc')){form.svc=d.svc;location.hash='enquiry';return}
  if(has('pick')){form.svc=d.pick;$$('[data-pick]').forEach(o=>o.classList.toggle('on',o===b));return}
  if(has('int')){const c=d.int,i=form.ints.indexOf(c);i<0?form.ints.push(c):form.ints.splice(i,1);b.classList.toggle('on',i<0);return}
  if(has('print')){window.print();return}
  if(has('reload')){$('#tlist').innerHTML=`<p>${T('Loading…','लोड हो रहा है…')}</p>`;loadTeam(true);return}
  if(has('f')){team.filter=d.f;drawTeam();return}
  if(has('open')){openEd(d.open);return}
  if(has('close')){closeEd();return}
  if(has('save')){saveEd(b);return}
});
document.addEventListener('change',ev=>{if(ev.target.id==='f-u18')$('#pbox').hidden=!ev.target.checked;if(ev.target.id==='c-file')consPhoto(ev.target)});
/* Expert की फ़ोटो: browser में ही 320px तक छोटी करके (data URL) Firestore में सेव, Storage की ज़रूरत नहीं */
async function consPhoto(inp){
  const f=inp.files&&inp.files[0];inp.value='';if(!f||!cEdit)return;
  if(!/^image\//.test(f.type))return toast(T('Choose an image file','कोई फ़ोटो (image) चुनें'));
  try{
    const bmp=await createImageBitmap(f),S=320,k=Math.min(bmp.width,bmp.height),cv=document.createElement('canvas');cv.width=cv.height=S;
    cv.getContext('2d').drawImage(bmp,(bmp.width-k)/2,(bmp.height-k)/2,k,k,0,0,S,S);
    let q=.85,u=cv.toDataURL('image/jpeg',q);while(u.length>60000&&q>.4){q-=.1;u=cv.toDataURL('image/jpeg',q)}
    cEdit.up=u;$('#c-pv').innerHTML=`<img src="${u}" alt="">`;$('#c-photo').value='';toast(T('Photo ready: press Save','फ़ोटो तैयार: अब Save दबाएँ'));
  }catch(e){toast(T('Could not read this photo. Try another.','यह फ़ोटो नहीं खुली। दूसरी चुनें।'))}
}
document.addEventListener('input',ev=>{const t=ev.target;
  if(t.id==='fbq'){fbQ=t.value.trim();$('#fbl').innerHTML=fbAll();return}
  if(t.id==='bq'){bQ=t.value.trim();$('#blst').innerHTML=bList();return}
  if(t.id==='ttq'){ttUi.q=t.value;drawTests();return}
  if(t.id==='pptq'){pptUi.q=t.value;drawPptLib();return}
  if(t.id==='cq'){conQ.q=t.value;drawCons()}
  if(t.id==='cin'){cinSync();t.style.height='';t.style.height=Math.min(t.scrollHeight,140)+'px'}
  if(t.id==='tq'){team.q=t.value;drawTeam()}
  if(t.id==='f-ph')t.value=t.value.replace(/\D/g,'').slice(0,10)});
document.addEventListener('submit',ev=>{const id=ev.target.id;
  if(['fbf','arf','fm','pinf','cinf','payf','hsf','filef','slotf','sendff','ratef','joinf','xslotform'].includes(id))ev.preventDefault();
  if(id==='fbf')sendFb();
  if(id==='arf')sendAr();
  if(id==='filef')saveFile();if(id==='slotf')giveSlot();if(id==='sendff')sendFile();if(id==='ratef')saveRate();if(id==='xslotform')saveXSlot();if(id==='joinf')saveJoin();
  if(id==='fm')submitForm();if(id==='pinf')submitPin();if(id==='cinf')sendChat();if(id==='payf')submitPay();
  if(id==='hsf'){const q=$('#hq').value.trim(),f=fieldFromQ(q);conQ.f=f||'all';conQ.q=f?'':q;location.hash='experts'}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#ed').classList.contains('on'))closeEd();if(ev.target.id==='cin'&&ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&!matchMedia('(pointer:coarse)').matches){ev.preventDefault();sendChat()}});
document.documentElement.lang=LANG;
// किसी ने link भेजा है (नया link, या ?s वाला) तो वही page खुले; browser का अपने-आप खोला हुआ पुराना page नहीं
function openLink(){
  const q=new URLSearchParams(location.search),nav=(performance.getEntriesByType('navigation')[0]||{}).type;let last=null,keep=false;
  try{last=localStorage.getItem('pLast');keep=sessionStorage.getItem('pKeep')===location.hash;sessionStorage.removeItem('pKeep')}catch(e){}
  if(q.has('s')){q.delete('s');const r=q.toString();history.replaceState(null,'',location.pathname+(r?'?'+r:'')+location.hash);return true}
  return keep||(nav==='navigate'&&location.hash!==last);
}
// पहली बार खुलने पर Home (browser पिछला page, जैसे किसी expert की profile, फिर से खोल देता है)
if(['expert','experts','call','services','me','news','book','help','guides','guide','stories','story','books','ncert','papers','freebooks','lg','ns','n'].includes(route())){
  if(!openLink())history.replaceState(null,'',location.pathname+location.search);
}
staticText();
render();

/* ---------- PWA ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'){
  // नया version आते ही एक बार अपने-आप reload, ताकि पुराना cache न दिखे
  const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW&&!reloaded){reloaded=true;try{sessionStorage.setItem('pKeep',location.hash)}catch(e){}location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
}
let deferred=null;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;window._defInst=e;$('#inst').hidden=isApp()});
$('#inst').addEventListener('click',async()=>{if(!deferred)return doInstall();window._defInst=null;deferred.prompt();const r=await deferred.userChoice.catch(()=>null);deferred=null;$('#inst').hidden=true;if(r&&r.outcome==='accepted'){localStorage.setItem('pInst','1');render(true)}});
addEventListener('appinstalled',()=>{$('#inst').hidden=true;localStorage.setItem('pInst','1');window._defInst=null;render(true);toast(T('ConsultBaat installed ✓','ConsultBaat इंस्टॉल हो गया ✓'))});
