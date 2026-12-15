import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc as fdoc, collection as fcol, getDoc, getDocs, setDoc, deleteDoc, addDoc, onSnapshot, query, orderBy, limitToLast, writeBatch, increment } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MK='<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#mk"/></svg>';

const SVC=[
 {id:'career',ic:'🧭',n:'01',t:'Career Consulting',h:'करियर की दिशा',pts:['10वीं और 12वीं के बाद करियर चयन','Science, Commerce, Arts की जानकारी','कॉलेज और कोर्स की जानकारी','NEET, JEE एवं अन्य प्रवेश परीक्षाओं की जानकारी']},
 {id:'education',ic:'🎓',n:'02',t:'Education Consulting',h:'शिक्षा के विकल्प',pts:['कॉलेज एडमिशन की जानकारी','यूनिवर्सिटी की तुलना','स्कॉलरशिप और सरकारी योजनाएँ','विदेश में पढ़ाई की सामान्य जानकारी']},
 {id:'life',ic:'🎯',n:'03',t:'Personal Development & Life Guidance',h:'लक्ष्य एवं निर्णय',pts:['Goal setting','Time management','Decision making','Communication skills','Confidence building']}
];
const SVCN=Object.fromEntries(SVC.map(s=>[s.id,s.t]));
const CLS=['9वीं','10वीं','11वीं','12वीं','12वीं पास','Graduation चल रहा है','Graduate','नौकरी में','अन्य'];
const INT=['Science / Maths','Biology / Medical','Commerce / Business','Arts / Humanities','Computer / IT','सरकारी नौकरी','Defence','Design / Creative','Law','Teaching','Sports','अभी तय नहीं'];
const ST=[['new','नया'],['contacted','संपर्क किया'],['scheduled','सेशन तय'],['done','सेशन हुआ'],['report','रिपोर्ट भेजी']];
const STN=Object.fromEntries(ST);
const MODE={online:'ऑनलाइन',offline:'ऑफ़लाइन',any:'कोई भी'};
/* Consultants के field (field-wise search इन्हीं से होता है) */
const FIELDS=[['eng','⚙️','Engineering / JEE'],['med','🩺','Medical / NEET'],['govt','🏛️','सरकारी नौकरी (UPSC, SSC, Bank)'],['com','📊','Commerce / CA / Business'],
 ['arts','📚','Arts / Humanities'],['it','💻','Computer / IT'],['law','⚖️','Law / CLAT'],['def','🎖️','Defence (NDA, CDS)'],['design','🎨','Design / Creative'],
 ['abroad','✈️','विदेश में पढ़ाई'],['skill','🛠️','Skill / Vocational'],['life','🎯','Life Guidance / Motivation']];
const FLN=Object.fromEntries(FIELDS.map(f=>[f[0],f[1]+' '+f[2]]));
const linkify=t=>esc(t).replace(/https:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const httpsOk=u=>/^https:\/\/\S+$/.test(u||'');
const digits=v=>String(v||'').replace(/\D/g,'').slice(-10);

let db=null,uid=null,me=null,isTeam=false,ready=false;
let mine={enq:undefined,rep:undefined,chat:null,sub:null,pay:null,wallet:undefined},subbed=[];
let site={},cons=null,chat={msgs:null,unsub:null,draft:'',sel:{cat:'',topic:'',kind:''}},conQ={f:'all',q:''},planSel=-1;
let team={rows:null,err:null,filter:'all',q:'',tab:'enq',inbox:null,inUnsub:null,cid:null,cmsgs:null,cUnsub:null,subs:null,pays:null};
let form={svc:'career',ints:[],pref:null};
const configured=!!(firebaseConfig&&firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith('YOUR_'));
let auth=null;

/* Firestore को छोटे wrapper में रखा है ताकि बाक़ी कोड सरल रहे */
function wrap(s){return {id:s.id,exists:s.exists(),data:()=>s.data()}}
function makeDb(fs){return {
  doc:p=>{const r=fdoc(fs,p);return {get:async()=>wrap(await getDoc(r)),set:(v,m)=>m?setDoc(r,v,{merge:true}):setDoc(r,v),del:()=>deleteDoc(r),onSnapshot:(f,e)=>onSnapshot(r,s=>f(wrap(s)),e)}},
  batch:async ops=>{const b=writeBatch(fs);ops.forEach(([p,v])=>b.update(fdoc(fs,p),v));await b.commit()},
  inc:n=>increment(n),
  collection:p=>{const c=fcol(fs,p),W=f=>q=>f({docs:q.docs.map(wrap)});return {
    get:async()=>{const q=await getDocs(c);return {docs:q.docs.map(wrap)}},
    add:v=>addDoc(c,v),
    onSnapshot:(f,e)=>onSnapshot(c,W(f),e),
    last:(field,n,f,e)=>onSnapshot(query(c,orderBy(field),limitToLast(n)),W(f),e)}}
}}

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2600)}
function fmtD(ms){if(!ms)return'—';const d=new Date(ms);return d.toLocaleDateString('hi-IN',{day:'numeric',month:'short',year:'numeric'})}
function fmtDT(v){if(!v)return'—';const d=new Date(v);if(isNaN(d))return esc(v);return d.toLocaleString('hi-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}
function lines(t){return String(t||'').split('\n').map(s=>s.trim()).filter(Boolean)}
function newRid(){const d=new Date(),p=n=>String(n).padStart(2,'0');const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let r='';const c=crypto.getRandomValues(new Uint32Array(5));for(let i=0;i<5;i++)r+=a[c[i]%a.length];return 'PTH-'+String(d.getFullYear()).slice(2)+p(d.getMonth()+1)+p(d.getDate())+'-'+r}
const withTimeout=(p,ms=12000)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);

/* ---------- connect ---------- */
if(configured){
  const app=initializeApp(firebaseConfig);
  auth=getAuth(app);auth.languageCode='hi';
  db=makeDb(getFirestore(app));
  // सबके लिए खुली जानकारी: सेटिंग्स (फ़ोन, UPI, Plans) और Consultants
  db.doc('site/settings').onSnapshot(s=>{site=s.exists?s.data():{};if(['plans','chat','my'].includes(route()))softRender()},()=>{});
  db.collection('consultants').onSnapshot(q=>{cons=q.docs.map(d=>({id:d.id,...d.data()}));if(route()==='consultants')drawCons();if(route()==='team'&&team.tab==='cons')teamBody()},()=>{cons=[]});
  onAuthStateChanged(auth,async u=>{
    subbed.forEach(f=>f());subbed=[];mine={enq:undefined,rep:undefined,chat:null,sub:null,pay:null,wallet:undefined};team.rows=null;stopChat();stopTeamChat();
    me=u;uid=u?u.uid:null;isTeam=false;
    if(u){try{isTeam=(await db.doc('admins/'+u.uid).get()).exists}catch(e){} subMine()}
    ready=true;render();
  });
}else{ready=true}

function subMine(){
  const upd=()=>{if(['my','enquiry','chat'].includes(route()))softRender()};
  const upP=()=>{if(route()==='plans')softRender()};
  subbed.push(db.doc('enquiries/'+uid).onSnapshot(s=>{mine.enq=s.exists?s.data():null;upd()},()=>{mine.enq=null;upd()}));
  subbed.push(db.doc('reports/'+uid).onSnapshot(s=>{mine.rep=s.exists?s.data():null;upd()},()=>{mine.rep=null;upd()}));
  subbed.push(db.doc('subs/'+uid).onSnapshot(s=>{mine.sub=s.exists?s.data():null;upP()},()=>{mine.sub=null}));
  subbed.push(db.doc('wallet/'+uid).onSnapshot(s=>{mine.wallet=s.exists?s.data():null;if(route()==='chat')drawChatHead();else if(route()==='plans'&&!$('#p-utr'))softRender()},()=>{mine.wallet=null}));
  subbed.push(db.doc('payreq/'+uid).onSnapshot(s=>{mine.pay=s.exists?s.data():null;upP()},()=>{mine.pay=null}));
  let first=true;
  subbed.push(db.doc('chats/'+uid).onSnapshot(s=>{
    const old=mine.chat;mine.chat=s.exists?s.data():null;const c=mine.chat;
    if(!first&&c&&c.lastBy==='t'&&(!old||c.lastAt>(old.lastAt||0))){
      if(route()==='chat'&&!document.hidden)markSeen();else{toast('💬 Pathora टीम का नया संदेश');notify('Pathora टीम का संदेश',c.last)}
    }
    first=false;nav();
    if(c&&c.live&&(!old||!old.live)){toast('🔴 टीम जुड़ गई! Live शुरू');notify('Pathora: Live शुरू',LIVEN[c.liveKind]||'');liveTick()}
    if(route()==='chat'&&(!old||['open','freeUsed','live','liveReq','paidMin'].some(k=>old[k]!==c?.[k])))drawChatHead();
  },()=>{}));
}
/* सिर्फ़ ज़रूरी हिस्सा दोबारा बनाएँ, ताकि लिखते समय input न मिटे */
function softRender(){
  const a=document.activeElement;
  if(a&&a.matches&&a.matches('input,textarea,select')&&a.id&&a.id!=='cin')return nav();
  const r=route();
  if(r==='chat'){if($('#chatwrap'))return drawChatHead();}
  if(r==='plans'&&a&&a.id==='p-utr')return nav();
  render(true);
}
function notify(title,body){
  try{if(!('Notification' in window)||Notification.permission!=='granted'||!document.hidden)return;
    navigator.serviceWorker?.getRegistration().then(g=>g?g.showNotification(title,{body:String(body||'').slice(0,120),icon:'icon-192.png',tag:'pathora-chat'}):new Notification(title,{body}))}catch(e){}
}
async function askNotify(){
  if(!('Notification' in window))return toast('यह browser notification नहीं देता');
  const p=await Notification.requestPermission();toast(p==='granted'?'🔔 Notification चालू ✓':'Notification की अनुमति नहीं मिली');render(true);
}
const notifyBtn=()=>('Notification' in window&&Notification.permission==='default')?`<button class="btn s o" data-notify>🔔 नए संदेश की Notification चालू करें</button>`:'';
async function login(){
  if(!configured){toast('पहले firebase-config.js भरें');return}
  try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){if(e.code!=='auth/popup-closed-by-user')toast('Login नहीं हो सका, फिर कोशिश करें')}
}
async function logout(){lockTeam();await signOut(auth);location.hash='';toast('Logout हो गया')}
const loginBox=t=>`<div class="panel empty"><div style="font-size:40px">🔐</div><p>${t}</p><button class="btn gbtn" data-login>Google से Login करें</button><p class="note" style="margin-top:14px">Login सिर्फ़ इसलिए ताकि आपकी Request और रिपोर्ट सिर्फ़ आपको दिखे।</p></div>`;

/* ---------- routing ---------- */
const route=()=>location.hash.replace('#','').split('/')[0];
function nav(){
  const r=route();
  const c=mine.chat,unread=c&&c.lastBy==='t'&&(c.lastAt||0)>(c.seenS||0);
  const items=[['','होम'],['services','सेवाएँ'],['consultants','Consultants'],['chat','💬 Chat'+(unread?' <i class="dot"></i>':'')],['plans','💰 Wallet'],['my','मेरी Request']];
  if(isTeam)items.push(['team','टीम डैशबोर्ड']);
  $('#nav').innerHTML=items.map(([h,t])=>`<a href="#${h}" class="${r===h?'on':''}">${t}</a>`).join('')+`<a href="#enquiry" class="cta ${r==='enquiry'?'on':''}">Enquiry करें</a>`+(me?`<span class="who"><button data-logout title="${esc(me.email||'')}">Logout</button></span>`:(configured?`<button class="lg" data-login>Login</button>`:''));
}
function render(soft){
  const r=route();nav();
  if(!soft)closeEd();
  if(r!=='chat')stopChat();
  if(r!=='team'){stopTeamChat()}
  const v={enquiry:vEnquiry,my:vMy,team:vTeam,consultants:vCons,chat:vChat,plans:vPlans}[r];
  if(v){
    if(soft&&r==='team')return;
    $('#app').innerHTML=v();if(!soft)window.scrollTo(0,0);
    if(r==='team'&&teamOpen())teamBody();
    if(r==='consultants')drawCons();
    if(r==='chat')startChat();
    if($('#pin1'))$('#pin1').focus();return}
  $('#app').innerHTML=vHome();
  if(r==='services'||r==='journey'){const el=document.getElementById('s-'+r);el&&el.scrollIntoView()}else window.scrollTo(0,0);
}
addEventListener('hashchange',()=>render());

/* ---------- home ---------- */
function vHome(){
  return `
<div class="hero"><div class="wrap">
 <div>
  <div class="kick">CAREER • CLARITY • DIRECTION</div>
  <h1>"When all paths are closed, <em>then come here.</em>"</h1>
  <div class="sub">Your Direction. Your Future.</div>
  <div class="idea"><b>हमारा मूल विचार:</b> एक ऐसा प्लेटफ़ॉर्म जहाँ विद्यार्थियों और युवाओं को अपने भविष्य के लिए सही दिशा, जानकारी और मार्गदर्शन मिल सके।</div>
  <div class="acts"><a class="btn y" href="#enquiry">मार्गदर्शन के लिए Enquiry करें →</a><a class="btn o" href="#journey">कैसे काम करता है</a></div>
 </div>
 <div class="bigmark">${MK}</div>
</div><div class="road"></div></div>

<section><div class="wrap">
 <h2>हम किसमें मदद करते हैं</h2>
 <p class="lead">शुरुआत में हमारा पूरा ध्यान तीन बातों पर है।</p>
 <div class="focus">
  ${SVC.map(s=>`<div class="fc"><i>${s.ic}</i><div><b>${s.id==='life'?'Life Guidance':s.t.split(' ')[0]}</b><span>${s.h}</span></div></div>`).join('')}
 </div>
 <p class="later"><b>आगे आने वाली सेवाएँ:</b> Business Consulting, Professional Consulting और अन्य सेवाएँ बाद में जोड़ी जाएँगी।</p>
</div></section>

<section id="s-services" style="padding-top:10px"><div class="wrap">
 <h2>हमारी सेवाएँ</h2>
 <p class="lead">अपनी ज़रूरत की सेवा चुनें और Enquiry भेजें। हमारी टीम आपसे संपर्क करेगी।</p>
 <div class="svcs">
  ${SVC.map(s=>`<div class="svc"><div class="n">${s.n} · ${s.h}</div><h3>${s.t}</h3><ul>${s.pts.map(p=>`<li>${p}</li>`).join('')}</ul><button class="btn d" data-svc="${s.id}">इस सेवा के लिए Enquiry →</button></div>`).join('')}
 </div>
 <div class="soon">
  <div class="svc"><span class="tag">जल्द आ रहा है</span><div><h3 style="margin:0">Business Consulting</h3><span class="m" style="color:var(--mut)">Startup awareness और व्यवसाय की शुरुआत</span></div></div>
  <div class="svc"><span class="tag">जल्द आ रहा है</span><div><h3 style="margin:0">Professional Consulting</h3><span style="color:var(--mut)">नौकरी, करियर बदलाव और प्रोफ़ेशनल विकास</span></div></div>
 </div>
</div></section>

<section class="jr" id="s-journey"><div class="wrap">
 <div class="kick" style="color:var(--yt)">PATHORA – STUDENT JOURNEY</div>
 <h2>कैसे काम करता है</h2>
 <p class="lead">वेबसाइट पर आने से लेकर आपकी निजी गाइडेंस रिपोर्ट तक, छह आसान क़दम।</p>
 <div class="steps">
  ${[['विद्यार्थी वेबसाइट पर आता है','Pathora की वेबसाइट पर आकर सेवाओं के बारे में जानता है।'],
     ['सेवा चुनता है','Career Guidance, Education Consulting या Life Guidance।'],
     ['Basic Enquiry फ़ॉर्म भरता है','नाम, कक्षा, रुचि, और किस तरह की जानकारी चाहिए।'],
     ['अनुरोध प्राप्त होता है','PATHORA की टीम अनुरोध देखती है और आपसे संपर्क करती है।'],
     ['Guidance Session','योग्य मार्गदर्शक के साथ ऑनलाइन या ऑफ़लाइन बातचीत।'],
     ['Personalized Guidance Report','उपलब्ध विकल्पों, कोर्स और अगले क़दमों की आपकी अपनी रिपोर्ट।']]
   .map((s,i)=>`<div class="st"><div class="no">${i+1}</div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}
 </div>
</div></section>

<section style="padding-top:10px"><div class="wrap">
 <h2>Pathora से कैसे जुड़ें</h2>
 <p class="lead">अपने field का Consultant खोजिए, टीम से सीधे Chat कीजिए, और Call या Video Call पर बात कीजिए।</p>
 <div class="focus">
  <a class="fc" href="#consultants" style="text-decoration:none"><i>👩‍🏫</i><div><b>हमारे Consultants</b><span>Field के हिसाब से खोजें: Engineering, Medical, सरकारी नौकरी और भी बहुत कुछ</span></div></a>
  <a class="fc" href="#chat" style="text-decoration:none"><i>💬</i><div><b>Live Chat</b><span>🎁 पहली Chat मुफ़्त! Pathora टीम से सीधे सवाल पूछें</span></div></a>
  <a class="fc" href="#chat" style="text-decoration:none"><i>📹</i><div><b>Call / Video Call</b><span>Video Call सेशन ${rupee(Math.min(...CATS.map(c=>price(c[0],'video'))))} से (आपकी स्थिति के हिसाब से)</span></div></a>
 </div>
 <p class="later"><a href="#plans"><b>💳 दाम देखें →</b></a> 10वीं/12वीं, Graduation के बाद और Professional के लिए अलग-अलग दाम।</p>
</div></section>

<section><div class="wrap">
 <div class="band"><div><h2>रास्ता नहीं सूझ रहा?</h2><div>बस एक Enquiry भेजिए, आगे का रास्ता हम साथ ढूँढेंगे।</div></div><a class="btn d" href="#enquiry">Enquiry करें →</a></div>
</div></section>`;
}

/* ---------- enquiry ---------- */
function vEnquiry(){
  const has=mine.enq;
  if(configured&&ready&&!uid)return `<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← होम</a><h2>मार्गदर्शन के लिए Enquiry</h2>${loginBox('Enquiry भेजने के लिए पहले Login करें। इससे आप बाद में अपनी Request और रिपोर्ट देख सकेंगे।')}</div></div>`;
  return `<div class="pg"><div class="wrap" style="max-width:860px">
 <a class="back" href="#">← होम</a>
 <h2>मार्गदर्शन के लिए Enquiry</h2>
 <p class="lead">फ़ॉर्म भरिए। आपको एक Request ID मिलेगी, जिससे आप अपना स्टेटस और रिपोर्ट देख सकेंगे।</p>
 ${has?`<div class="note" style="margin-bottom:16px">आपकी एक Request (<b>${esc(has.rid)}</b>) पहले से है। नया फ़ॉर्म भेजने पर वह बदल जाएगी। <a href="#my">पुरानी Request देखें →</a></div>`:''}
 ${form.pref?`<div class="note" style="margin-bottom:16px">👩‍🏫 आपने Consultant चुना है: <b>${esc(form.pref.name)}</b> <button type="button" class="lg" style="color:var(--tx);border-color:var(--ln);margin-left:6px" data-unpref>हटाएँ</button></div>`:`<div class="note" style="margin-bottom:16px">किसी ख़ास Consultant से बात करनी है? <a href="#consultants">Consultants खोजें →</a></div>`}
 <form class="panel form" id="fm" novalidate>
  <div class="full"><label class="f">सेवा चुनें *</label>
   <div class="opts">${SVC.map(s=>`<button type="button" class="opt ${form.svc===s.id?'on':''}" data-pick="${s.id}">${s.ic} ${s.t}<small>${s.h}</small></button>`).join('')}</div></div>
  <div><label class="f" for="f-name">पूरा नाम *</label><input class="in" id="f-name" maxlength="80" autocomplete="name"></div>
  <div><label class="f" for="f-cls">कक्षा / अभी की स्थिति *</label><select class="in" id="f-cls"><option value="">चुनें</option>${CLS.map(c=>`<option>${c}</option>`).join('')}</select></div>
  <div class="full"><label class="f">रुचि <small>(एक से ज़्यादा चुन सकते हैं)</small></label>
   <div class="chips">${INT.map(c=>`<button type="button" class="chip ${form.ints.includes(c)?'on':''}" data-int="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
  <div class="full"><label class="f" for="f-need">किस तरह की जानकारी चाहिए? *</label>
   <textarea class="in" id="f-need" maxlength="1200" placeholder="जैसे: 10वीं में 82% हैं, Biology पसंद है पर NEET को लेकर डर है। कौन सा stream लूँ?"></textarea></div>
  <div><label class="f" for="f-ph">Mobile / WhatsApp नंबर *</label><input class="in" id="f-ph" inputmode="numeric" maxlength="10" placeholder="10 अंकों का नंबर" autocomplete="tel-national"></div>
  <div><label class="f" for="f-city">शहर / ज़िला</label><input class="in" id="f-city" maxlength="60"></div>
  <div class="full"><label class="f">बातचीत कैसे करना चाहेंगे?</label>
   <div class="chips">${Object.entries(MODE).map(([k,t],i)=>`<label class="chip"><input type="radio" name="mode" value="${k}" ${i===0?'checked':''} style="accent-color:var(--ink)"> ${t}</label>`).join('')}</div></div>
  <div class="full"><label class="ck"><input type="checkbox" id="f-u18"> मेरी उम्र 18 साल से कम है</label></div>
  <div class="full" id="pbox" hidden>
   <div class="note" style="margin-bottom:10px">18 साल से कम उम्र के विद्यार्थियों के लिए माता-पिता या अभिभावक की सहमति ज़रूरी है।</div>
   <label class="f" for="f-pn">माता-पिता / अभिभावक का नाम *</label><input class="in" id="f-pn" maxlength="80" style="margin-bottom:10px">
   <label class="ck"><input type="checkbox" id="f-pok"> मेरे माता-पिता / अभिभावक को इस Enquiry की जानकारी है और वे सहमत हैं।</label>
  </div>
  <div class="full"><label class="ck"><input type="checkbox" id="f-ok"> मैं सहमत हूँ कि Pathora टीम इस जानकारी से मुझसे संपर्क करे। यह जानकारी सिर्फ़ Pathora टीम देखेगी।</label></div>
  <div class="full err" id="f-err"></div>
  <div class="full"><button class="btn y" id="f-go" type="submit">Enquiry भेजें →</button></div>
 </form>
</div></div>`;
}
async function submitForm(){
  const g=id=>$('#'+id), v=id=>g(id).value.trim(), err=t=>{$('#f-err').textContent=t;return false};
  const d={rid:newRid(),svc:form.svc,name:v('f-name'),cls:v('f-cls'),ints:[...form.ints],need:v('f-need'),phone:v('f-ph').replace(/\D/g,''),city:v('f-city'),
    mode:(document.querySelector('input[name=mode]:checked')||{}).value||'any',u18:g('f-u18').checked,parent:v('f-pn'),created:Date.now()};
  if(form.pref){d.pref=String(form.pref.name).slice(0,80);d.prefId=String(form.pref.id).slice(0,40)}
  if(!d.name)return err('कृपया अपना नाम लिखें।');
  if(!d.cls)return err('कृपया कक्षा / स्थिति चुनें।');
  if(d.need.length<10)return err('कृपया थोड़ा बताएँ कि किस तरह की जानकारी चाहिए।');
  if(!/^[6-9]\d{9}$/.test(d.phone))return err('कृपया सही 10 अंकों का मोबाइल नंबर लिखें।');
  if(d.u18&&(!d.parent||!g('f-pok').checked))return err('18 साल से कम होने पर अभिभावक का नाम और उनकी सहमति ज़रूरी है।');
  if(!g('f-ok').checked)return err('आगे बढ़ने के लिए सहमति वाले बॉक्स पर टिक करें।');
  if(mine.enq&&!confirm('आपकी पुरानी Request ('+mine.enq.rid+') इस नई Enquiry से बदल जाएगी। आगे बढ़ें?'))return;
  err('');const b=g('f-go');b.disabled=true;b.textContent='भेज रहे हैं…';
  try{
    const t0=Date.now();while(!ready&&Date.now()-t0<10000)await new Promise(r=>setTimeout(r,200));
    if(!db||!uid)throw new Error('nodb');
    d.uid=uid;
    await withTimeout(db.doc('enquiries/'+uid).set(d));
    mine.enq=d;form={svc:'career',ints:[],pref:null};
    $('#app').innerHTML=`<div class="pg"><div class="wrap" style="max-width:720px"><div class="panel" style="text-align:center">
      <div style="font-size:46px">✅</div><h2>आपकी Enquiry मिल गई!</h2>
      <p class="lead" style="margin:6px auto 16px">आपकी Request ID है:</p><div class="rid">${esc(d.rid)}</div>
      <p style="margin:18px 0">Pathora टीम जल्द ही <b>${esc(d.phone)}</b> पर आपसे संपर्क करेगी। स्टेटस और रिपोर्ट "मेरी Request" में दिखेगी।</p>
      <a class="btn d" href="#my">मेरी Request देखें →</a></div></div></div>`;
    window.scrollTo(0,0);
  }catch(e){
    b.disabled=false;b.textContent='Enquiry भेजें →';
    err(e.message==='nodb'?(configured?'Enquiry सेव करने के लिए पहले Login करें।':'वेबसाइट अभी Firebase से जुड़ी नहीं है (firebase-config.js भरें)।'):'Enquiry सेव नहीं हो सकी। थोड़ी देर बाद फिर कोशिश करें।');
  }
}

/* ---------- my request ---------- */
function parseFiles(t){return lines(t).map(l=>{const i=l.lastIndexOf('|');let n=i>0?l.slice(0,i).trim():'',u=(i>0?l.slice(i+1):l).trim();return {t:n||'फ़ाइल',u}}).filter(f=>/^https:\/\/\S+$/.test(f.u)).slice(0,10)}
function filesHtml(fs){if(!fs||!fs.length)return'';return `<div class="files"><b>📎 आपके लिए फ़ाइलें / PPT</b>${fs.filter(f=>/^https:\/\//.test(f.u)).map(f=>`<a class="btn s y" href="${esc(f.u)}" target="_blank" rel="noopener noreferrer">📄 ${esc(f.t)} देखें</a>`).join('')}</div>`}
function timeline(st){const i=ST.findIndex(s=>s[0]===st);return `<div class="tl">${ST.map((s,k)=>`<div class="${k<=i?'on':''} ${k===i?'cur':''}">${s[1]}</div>`).join('')}</div>`}
function reportHtml(e,r){
  const R=r.report||{};const L=t=>{const a=lines(t);return a.length?`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>—</p>'};
  return `<div class="rep"><div class="hd">${MK}<div style="flex:1"><b class="en" style="letter-spacing:.12em">PATHORA</b><div style="font-size:14px;opacity:.8">Personalized Guidance Report</div></div><div style="font-size:14px;text-align:right">${esc(e.rid)}<br>${fmtD(r.reportAt||r.updated)}</div></div>
  <div class="bd">
   <dl class="kv" style="margin-top:14px"><dt>विद्यार्थी</dt><dd>${esc(e.name)} · ${esc(e.cls)}</dd><dt>सेवा</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd>${r.mentor?`<dt>मार्गदर्शक</dt><dd>${esc(r.mentor)}</dd>`:''}</dl>
   <h4>आपकी स्थिति का सार</h4><p>${esc(R.summary||'—')}</p>
   <h4>उपलब्ध विकल्प</h4>${L(R.options)}
   <h4>सुझाए गए कोर्स / कॉलेज / परीक्षाएँ</h4>${L(R.courses)}
   <h4>आपके अगले क़दम</h4>${L(R.steps)}
   <p style="margin-top:18px;font-size:14px;color:var(--mut)">यह रिपोर्ट मार्गदर्शन के लिए है। अंतिम निर्णय विद्यार्थी और परिवार का है। आधिकारिक तारीख़ें और नियम हमेशा संबंधित संस्था की वेबसाइट पर जाँचें।</p>
  </div></div>`;
}
function vMy(){
  const head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← होम</a><h2>मेरी Request</h2>`;
  if(!ready||(db&&uid&&mine.enq===undefined))return head+`<p class="lead">लोड हो रहा है…</p></div></div>`;
  if(!db||!uid)return head+(configured?loginBox('अपनी Request और रिपोर्ट देखने के लिए Login करें।'):`<div class="panel empty">वेबसाइट अभी Firebase से जुड़ी नहीं है।</div>`)+`</div></div>`;
  const e=mine.enq;
  if(!e)return head+`<div class="panel empty"><div style="font-size:40px">📝</div><p>आपने अभी कोई Enquiry नहीं भेजी है।</p><a class="btn y" href="#enquiry">Enquiry करें →</a></div></div></div>`;
  const r=mine.rep||{status:'new'};
  const st=r.status||'new';
  return head+`<div class="panel">
   <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div class="rid">${esc(e.rid)}</div><span class="badge b-${esc(st)}">${esc(STN[st]||st)}</span></div>
   ${timeline(st)}
   <dl class="kv"><dt>सेवा</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd><dt>नाम</dt><dd>${esc(e.name)}</dd><dt>कक्षा</dt><dd>${esc(e.cls)}</dd>
   <dt>भेजी गई</dt><dd>${fmtD(e.created)}</dd>
   ${r.mentor?`<dt>मार्गदर्शक</dt><dd>${esc(r.mentor)}</dd>`:''}
   ${r.sessionAt?`<dt>सेशन</dt><dd>${fmtDT(r.sessionAt)} · ${esc(MODE[r.sessionMode]||'')}</dd>`:''}</dl>
   ${httpsOk(r.meet)?`<div class="files"><b>📹 Video Call</b><a class="btn s y" href="${esc(r.meet)}" target="_blank" rel="noopener noreferrer">📹 Video Call join करें</a><span style="color:var(--mut);font-size:15px">सेशन के समय इस बटन से जुड़ें।</span></div>`:''}
   ${r.message?`<div class="msg"><b>Pathora टीम का संदेश:</b>\n${esc(r.message)}</div>`:''}
   ${filesHtml(r.files)}
   ${st==='new'?`<p class="note" style="margin-top:16px">आपकी Enquiry टीम तक पहुँच गई है। जल्द ही आपसे संपर्क किया जाएगा।</p>`:''}
   <div class="noprint" style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn d" href="#chat">💬 टीम से Chat करें</a><a class="btn o" href="#plans">💳 Plans</a></div>
  </div>
  ${st==='report'&&r.report?reportHtml(e,r)+`<div class="noprint" style="margin-top:14px"><button class="btn d" data-print>रिपोर्ट प्रिंट / PDF करें</button></div>`:''}
  </div></div>`;
}

/* ---------- team ---------- */
/* ---------- टीम डैशबोर्ड PIN ---------- */
const LOCK_MS=15*60*1000;
const pinKey=()=>'pathora_pin_'+uid;
const triesKey=()=>'pathora_pin_tries_'+uid;
let unlockedAt=0;
function teamOpen(){return unlockedAt&&Date.now()-unlockedAt<LOCK_MS}
function lockTeam(){unlockedAt=0;team.rows=null;team.pays=null;team.subs=null;team.cid=null;stopTeamChat()}
function touchTeam(){if(teamOpen())unlockedAt=Date.now()}
async function hashPin(pin){const salt=localStorage.getItem(pinKey()+'_s');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+uid+':'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function vPin(head){
  const has=!!localStorage.getItem(pinKey());
  return head+`<form class="panel" id="pinf" style="max-width:420px;margin:0 auto;text-align:center">
   <div style="font-size:40px">🔒</div>
   <h3>${has?'टीम डैशबोर्ड का PIN डालें':'टीम डैशबोर्ड के लिए नया PIN बनाएँ'}</h3>
   <p class="note" style="text-align:left">${has?'15 मिनट तक कुछ न करने पर डैशबोर्ड फिर से lock हो जाएगा।':'4 से 8 अंकों का PIN चुनें। यह इसी phone/browser पर याद रखा जाएगा। किसी को न बताएँ।'}</p>
   <input class="in" id="pin1" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" style="margin-top:12px;text-align:center;font-size:22px;letter-spacing:.3em">
   ${has?'':'<input class="in" id="pin2" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN दोबारा" style="margin-top:10px;text-align:center;font-size:22px;letter-spacing:.3em">'}
   <div class="err" id="pin-err" style="margin-top:8px"></div>
   <button class="btn y" type="submit" style="width:100%">${has?'खोलें':'PIN सेव करें'}</button>
   ${has?'<p style="font-size:14.5px;color:var(--mut);margin-top:14px">PIN भूल गए? <button type="button" class="lg" style="color:var(--tx);border-color:var(--ln)" data-logout>Logout</button> करके अपने Gmail से दोबारा Login करें, फिर नया PIN बनाएँ।</p>':''}
  </form></div></div>`;
}
async function submitPin(){
  const e=t=>{$('#pin-err').textContent=t};
  const p1=$('#pin1').value.trim();
  if(!/^\d{4,8}$/.test(p1))return e('PIN 4 से 8 अंकों का होना चाहिए।');
  if(!window.crypto?.subtle)return e('यह browser PIN नहीं चला सकता। Chrome या Safari इस्तेमाल करें।');
  const stored=localStorage.getItem(pinKey());
  if(!stored){
    if(p1!==$('#pin2').value.trim())return e('दोनों PIN एक जैसे नहीं हैं।');
    const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
    localStorage.setItem(pinKey()+'_s',salt);
    localStorage.setItem(pinKey(),await hashPin(p1));
    toast('PIN सेव हो गया ✓');
  }else{
    if(await hashPin(p1)!==stored){
      const n=(+localStorage.getItem(triesKey())||0)+1;localStorage.setItem(triesKey(),n);
      if(n>=5){localStorage.removeItem(triesKey());localStorage.removeItem(pinKey());localStorage.removeItem(pinKey()+'_s');toast('5 बार ग़लत PIN: सुरक्षा के लिए Logout किया गया');await logout();return}
      $('#pin1').value='';return e('ग़लत PIN। '+(5-n)+' कोशिश बाक़ी।');
    }
    localStorage.removeItem(triesKey());
  }
  unlockedAt=Date.now();render();
}
setInterval(()=>{if(route()==='team'&&unlockedAt&&!teamOpen()){lockTeam();render();toast('डैशबोर्ड lock हो गया')}},30000);
['click','keydown','touchstart'].forEach(t=>addEventListener(t,touchTeam,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(route()==='chat')markSeen();if(route()==='team'&&team.cid)markSeenT();if(unlockedAt&&!teamOpen()){lockTeam();if(route()==='team')render()}});

function vTeam(){
  const head=`<div class="pg"><div class="wrap"><h2>टीम डैशबोर्ड</h2><p class="lead">Enquiry, Chat, Consultants और Payments यहीं से संभालें।</p>`;
  if(!ready)return head+`<p>लोड हो रहा है…</p></div></div>`;
  if(!uid&&configured)return head+loginBox('टीम डैशबोर्ड के लिए Login करें।')+`</div></div>`;
  if(!isTeam||!db)return head+`<div class="panel empty">यह हिस्सा सिर्फ़ Pathora टीम के लिए है।</div></div></div>`;
  if(!teamOpen())return vPin(head);
  return head+`<div class="stats tabs">${TT.map(([k,t])=>`<button data-tab="${k}" class="${team.tab===k?'on':''}">${t}${k==='chat'?'<b id="tunread" class="cnt"></b>':''}</button>`).join('')}</div><div id="tbody"></div></div></div>`;
}
async function loadTeam(force){
  if(!isTeam||!db||!teamOpen())return;
  if(team.rows&&!force){drawTeam();return}
  try{
    const [es,rs]=await withTimeout(Promise.all([db.collection('enquiries').get(),db.collection('reports').get()]));
    const reps={};rs.docs.forEach(s=>{reps[s.id]=s.data()});
    team.rows=es.docs.map(s=>{const e=s.data();const id=e.uid||s.id;return {id,e,r:reps[id]||{status:'new'}}}).sort((a,b)=>(b.e.created||0)-(a.e.created||0));
    team.err=null;
  }catch(e){team.err='Enquiry लोड नहीं हो सकीं। "ताज़ा करें" दबाएँ।'}
  if(route()==='team'){if(team.tab==='enq')drawTeam();else if(team.tab==='chat'&&!team.cid)drawInbox()}
}
function drawTeam(){
  const L=$('#tlist');if(!L)return;
  if(team.err){L.innerHTML=`<div class="panel empty">${esc(team.err)}</div>`;$('#tstats').innerHTML='';return}
  const rows=team.rows||[];
  const cnt=s=>rows.filter(x=>(x.r.status||'new')===s).length;
  $('#tstats').innerHTML=`<button data-f="all" class="${team.filter==='all'?'on':''}">सभी<b>${rows.length}</b></button>`+ST.map(([k,t])=>`<button data-f="${k}" class="${team.filter===k?'on':''}">${t}<b>${cnt(k)}</b></button>`).join('');
  const q=team.q.toLowerCase();
  const show=rows.filter(x=>(team.filter==='all'||(x.r.status||'new')===team.filter)&&(!q||[x.e.name,x.e.rid,x.e.phone,x.e.city].join(' ').toLowerCase().includes(q)));
  if(!rows.length){L.innerHTML=`<div class="panel empty"><div style="font-size:40px">📭</div>अभी कोई Enquiry नहीं आई है।</div>`;return}
  if(!show.length){L.innerHTML=`<div class="panel empty">इस फ़िल्टर में कोई Enquiry नहीं।</div>`;return}
  L.innerHTML=show.map(x=>{const st=x.r.status||'new';return `<button class="row" data-open="${esc(x.id)}"><span class="id">${esc(x.e.rid)}</span>
   <span><b>${esc(x.e.name)}</b> · ${esc(x.e.cls)}<br><span class="m">${esc(SVCN[x.e.svc]||x.e.svc)} · ${esc(x.e.city||'—')} · ${fmtD(x.e.created)}${x.e.u18?' · 18 से कम':''}</span></span>
   <span class="badge b-${esc(st)}">${esc(STN[st]||st)}</span></button>`}).join('');
}
let edId=null;
async function openEd(id){
  const x=(team.rows||[]).find(r=>r.id===id);if(!x)return;edId=id;
  const e=x.e,r=x.r,R=r.report||{};
  let note='';try{const s=await withTimeout(db.doc('notes/'+id).get(),6000);note=s.exists?(s.data().text||''):''}catch(err){}
  const dtv=r.sessionAt?String(r.sessionAt).slice(0,16):'';
  $('#edp').innerHTML=`<div class="edh"><div><div class="rid" style="font-size:20px">${esc(e.rid)}</div><h3 style="margin-top:10px">${esc(e.name)}</h3>${subLine(id)}<button class="btn s d" style="margin-top:8px" data-tchat="${esc(id)}">💬 इस छात्र से Chat करें</button></div><button class="x" data-close aria-label="बंद करें">×</button></div>
  <dl class="kv"><dt>सेवा</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd><dt>कक्षा</dt><dd>${esc(e.cls)}</dd><dt>रुचि</dt><dd>${esc((e.ints||[]).join(', ')||'—')}</dd>
  <dt>Mobile</dt><dd>${esc(e.phone)} <a class="btn s y" style="margin-left:6px;padding:3px 10px" href="https://wa.me/91${esc(e.phone)}" target="_blank" rel="noopener">WhatsApp</a></dd>
  <dt>शहर</dt><dd>${esc(e.city||'—')}</dd><dt>पसंद</dt><dd>${esc(MODE[e.mode]||'—')}</dd>
  ${e.pref?`<dt>पसंद का Consultant</dt><dd>👩‍🏫 ${esc(e.pref)}</dd>`:''}
  ${e.u18?`<dt>अभिभावक</dt><dd>${esc(e.parent)} (सहमति दी गई)</dd>`:''}<dt>भेजी गई</dt><dd>${fmtD(e.created)}</dd></dl>
  <div class="msg" style="background:var(--soft)"><b>छात्र को क्या जानकारी चाहिए:</b>\n${esc(e.need)}</div>
  <hr>
  <div class="form">
   <div><label class="f" for="e-st">स्टेटस</label><select class="in" id="e-st">${ST.map(([k,t])=>`<option value="${k}" ${r.status===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div><label class="f" for="e-mt">मार्गदर्शक का नाम</label><input class="in" id="e-mt" maxlength="80" value="${esc(r.mentor||e.pref||'')}"></div>
   <div><label class="f" for="e-dt">सेशन की तारीख़ और समय</label><input class="in" id="e-dt" type="datetime-local" value="${esc(dtv)}"></div>
   <div><label class="f" for="e-md">सेशन का तरीका</label><select class="in" id="e-md">${Object.entries(MODE).map(([k,t])=>`<option value="${k}" ${(r.sessionMode||e.mode)===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div class="full"><label class="f" for="e-meet">📹 Video Call link <small>(Google Meet / Jitsi / Zoom: छात्र को "Join" बटन दिखेगा)</small></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><input class="in" id="e-meet" maxlength="300" placeholder="https://meet.google.com/..." value="${esc(r.meet)}" style="flex:1;min-width:220px"><button type="button" class="btn s d" data-jitsi="${esc(e.rid)}">Jitsi link बनाएँ</button></div></div>
   <div class="full"><label class="f" for="e-msg">छात्र के लिए संदेश <small>(छात्र को दिखेगा)</small></label><textarea class="in" id="e-msg" maxlength="800" style="min-height:70px">${esc(r.message)}</textarea></div>
  </div>
  <hr><h3>Personalized Guidance Report</h3><p class="note">हर विकल्प / क़दम नई लाइन में लिखें। स्टेटस "रिपोर्ट भेजी" करने पर छात्र को रिपोर्ट दिखेगी।</p>
  <div class="form" style="margin-top:12px">
   <div class="full"><label class="f" for="e-sum">स्थिति का सार</label><textarea class="in" id="e-sum" maxlength="1500">${esc(R.summary)}</textarea></div>
   <div><label class="f" for="e-op">उपलब्ध विकल्प</label><textarea class="in" id="e-op" maxlength="1500">${esc(R.options)}</textarea></div>
   <div><label class="f" for="e-co">सुझाए गए कोर्स / कॉलेज / परीक्षाएँ</label><textarea class="in" id="e-co" maxlength="1500">${esc(R.courses)}</textarea></div>
   <div class="full"><label class="f" for="e-sp">अगले क़दम</label><textarea class="in" id="e-sp" maxlength="1500">${esc(R.steps)}</textarea></div>
  </div>
  <hr><h3>📎 PPT / फ़ाइलें भेजें</h3><p class="note">PPT या PDF को Google Drive पर रखें → Share → "Anyone with the link" → Copy link। फिर हर फ़ाइल एक नई लाइन में ऐसे लिखें:<br><b>नाम | link</b> &nbsp;जैसे: <i>Career Options PPT | https://drive.google.com/...</i><br>छात्र को "मेरी Request" में बटन दिखेगा।</p>
  <textarea class="in" id="e-fl" maxlength="3000" style="margin-top:10px;min-height:80px" placeholder="Career Options PPT | https://drive.google.com/...">${esc((r.files||[]).map(f=>f.t+' | '+f.u).join('\n'))}</textarea>
  <hr><label class="f" for="e-nt">टीम के अंदरूनी नोट्स <small>(छात्र को नहीं दिखेंगे)</small></label><textarea class="in" id="e-nt" maxlength="2000">${esc(note)}</textarea>
  <div class="err" id="e-err" style="margin-top:10px"></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn y" data-save>सेव करें</button><button class="btn o" data-close>बंद करें</button></div>`;
  $('#ed').classList.add('on');$('#ed').scrollTop=0;
}
function closeEd(){$('#ed').classList.remove('on');edId=null}
async function saveEd(btn){
  const x=(team.rows||[]).find(r=>r.id===edId);if(!x)return;
  const v=id=>$('#'+id).value.trim();
  const st=v('e-st'),rep={summary:v('e-sum'),options:v('e-op'),courses:v('e-co'),steps:v('e-sp')};
  if(st==='report'&&!rep.summary&&!lines(rep.options).length){$('#e-err').textContent='"रिपोर्ट भेजी" से पहले रिपोर्ट में सार या विकल्प लिखें।';return}
  const meet=v('e-meet');
  if(meet&&!httpsOk(meet)){$('#e-err').textContent='Video Call link https:// से शुरू होना चाहिए।';return}
  const flRaw=lines(v('e-fl')),files=parseFiles(v('e-fl'));
  if(flRaw.length!==files.length){$('#e-err').textContent='कुछ फ़ाइल links सही नहीं हैं: हर link https:// से शुरू होना चाहिए (नाम | link)।';return}
  const r={rid:x.e.rid,status:st,files,meet,mentor:v('e-mt'),sessionAt:v('e-dt'),sessionMode:v('e-md'),message:v('e-msg'),report:rep,updated:Date.now(),reportAt:st==='report'?(x.r.reportAt||Date.now()):null};
  btn.disabled=true;btn.textContent='सेव हो रहा है…';
  try{
    await withTimeout(db.doc('reports/'+edId).set(r));
    const nt=v('e-nt');await withTimeout(db.doc('notes/'+edId).set({text:nt,updated:Date.now()}));
    x.r=r;closeEd();drawTeam();toast('सेव हो गया ✓');
  }catch(e){btn.disabled=false;btn.textContent='सेव करें';$('#e-err').textContent='सेव नहीं हो सका। फिर कोशिश करें।'}
}

/* ---------- Consultants (field-wise search) ---------- */
const CMODE={online:'ऑनलाइन',offline:'ऑफ़लाइन',any:'ऑनलाइन और ऑफ़लाइन'};
function vCons(){
  return `<div class="pg"><div class="wrap"><a class="back" href="#">← होम</a><h2>👩‍🏫 हमारे Consultants</h2>
  <p class="lead">अपना field चुनिए और उस field के Consultant से Enquiry या Chat कीजिए।</p>
  <input class="in" id="cq" type="search" placeholder="🔍 नाम, field, भाषा या शहर से खोजें…" value="${esc(conQ.q)}" style="max-width:440px">
  <div class="chips" id="cfl" style="margin-top:14px"></div>
  <div class="cgrid" id="cgrid"><p>लोड हो रहा है…</p></div></div></div>`;
}
const consSort=(a,b)=>(a.order??99)-(b.order??99)||String(a.name).localeCompare(String(b.name));
const consActive=()=>(cons||[]).filter(c=>c.active!==false).sort(consSort);
function drawCons(){
  const G=$('#cgrid');if(!G)return;
  if(!configured){G.innerHTML='<div class="panel empty" style="grid-column:1/-1">वेबसाइट अभी Firebase से जुड़ी नहीं है।</div>';return}
  if(!cons){G.innerHTML='<p>लोड हो रहा है…</p>';return}
  const all=consActive(),cnt=k=>all.filter(c=>(c.fields||[]).includes(k)).length;
  $('#cfl').innerHTML=`<button class="chip ${conQ.f==='all'?'on':''}" data-cf="all">सभी (${all.length})</button>`+
    FIELDS.map(f=>`<button class="chip ${conQ.f===f[0]?'on':''}" data-cf="${f[0]}" ${cnt(f[0])?'':'style="opacity:.6"'}>${f[1]} ${esc(f[2])} (${cnt(f[0])})</button>`).join('');
  if(!all.length){G.innerHTML=`<div class="panel empty" style="grid-column:1/-1"><div style="font-size:40px">👩‍🏫</div><p>Consultants की सूची जल्द आ रही है।</p><a class="btn y" href="#enquiry">अभी Enquiry करें →</a></div>`;return}
  const q=conQ.q.trim().toLowerCase();
  const show=all.filter(c=>(conQ.f==='all'||(c.fields||[]).includes(conQ.f))&&(!q||[c.name,c.title,c.langs,c.about,c.city,...(c.fields||[]).map(k=>FLN[k])].join(' ').toLowerCase().includes(q)));
  if(!show.length){G.innerHTML=`<div class="panel empty" style="grid-column:1/-1"><p>इस field / खोज में अभी कोई Consultant नहीं है। Enquiry भेजिए, हम आपको सही व्यक्ति से जोड़ेंगे।</p><a class="btn y" href="#enquiry">Enquiry करें →</a></div>`;return}
  G.innerHTML=show.map(consCard).join('');
}
function photoUrl(u){if(!httpsOk(u))return '';const m=u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);return m?'https://lh3.googleusercontent.com/d/'+m[1]:u}
function avatar(c){
  const ini=esc(String(c.name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()),p=photoUrl(c.photo);
  return `<span class="av">${ini}${p?`<img src="${esc(p)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span>`;
}
const consCard=c=>`<div class="cc"><div class="top">${avatar(c)}<div><h3 style="margin:0">${esc(c.name)}</h3><div class="m">${esc(c.title||'')}</div></div></div>
 <div class="ftags">${(c.fields||[]).map(k=>`<span class="ftag">${esc(FLN[k]||k)}</span>`).join('')}</div>
 <dl class="kv kv2">${c.exp?`<dt>अनुभव</dt><dd>${esc(c.exp)} साल</dd>`:''}${c.langs?`<dt>भाषा</dt><dd>${esc(c.langs)}</dd>`:''}${c.city?`<dt>शहर</dt><dd>${esc(c.city)}</dd>`:''}<dt>सेशन</dt><dd>${esc(CMODE[c.mode]||CMODE.any)}</dd></dl>
 ${c.about?`<p class="m" style="margin:0;white-space:pre-wrap">${esc(c.about)}</p>`:''}
 <div class="acts2" style="margin-top:auto"><button class="btn s y" data-cenq="${esc(c.id)}">इनसे Enquiry →</button><button class="btn s o" data-cchat="${esc(c.id)}">💬 Chat</button></div></div>`;

/* टीम: Consultants जोड़ें / बदलें */
function drawConsAdmin(){
  const B=$('#tbody');if(!B)return;
  const L=(cons||[]).slice().sort(consSort);
  B.innerHTML=`<div class="acts2" style="margin:12px 0"><button class="btn y" data-cedit="">+ नया Consultant जोड़ें</button><a class="btn s o" href="#consultants">पब्लिक पेज देखें</a></div>
   ${cons===null?'<p>लोड हो रहा है…</p>':L.length?`<div class="list">${L.map(c=>`<button class="row" data-cedit="${esc(c.id)}">${avatar(c)}<span><b>${esc(c.name)}</b>${c.active===false?' <span class="badge b-new">छिपा हुआ</span>':''}<br><span class="m">${esc((c.fields||[]).map(k=>FLN[k]||k).join(', ')||'—')}</span></span><span class="m">✏️ बदलें</span></button>`).join('')}</div>`
   :'<div class="panel empty">अभी कोई Consultant नहीं जोड़ा गया। "+ नया Consultant जोड़ें" दबाएँ।</div>'}`;
}
let cEdit=null;
function openConsEd(id){
  const c=id?((cons||[]).find(x=>x.id===id)||{}):{};cEdit={id:id||null,fields:[...(c.fields||[])]};
  $('#edp').innerHTML=`<div class="edh"><h3>${id?'Consultant बदलें':'नया Consultant'}</h3><button class="x" data-close aria-label="बंद करें">×</button></div>
  <div class="form">
   <div><label class="f" for="c-name">नाम *</label><input class="in" id="c-name" maxlength="80" value="${esc(c.name)}"></div>
   <div><label class="f" for="c-title">योग्यता / पद <small>(जैसे: M.Sc, Career Counsellor)</small></label><input class="in" id="c-title" maxlength="100" value="${esc(c.title)}"></div>
   <div class="full"><label class="f">Field * <small>(एक से ज़्यादा चुन सकते हैं; इन्हीं से छात्र खोजेंगे)</small></label><div class="chips">${FIELDS.map(f=>`<button type="button" class="chip ${cEdit.fields.includes(f[0])?'on':''}" data-cfield="${f[0]}">${f[1]} ${esc(f[2])}</button>`).join('')}</div></div>
   <div><label class="f" for="c-exp">अनुभव (साल)</label><input class="in" id="c-exp" inputmode="numeric" maxlength="2" value="${esc(c.exp)}"></div>
   <div><label class="f" for="c-langs">भाषाएँ</label><input class="in" id="c-langs" maxlength="80" placeholder="हिंदी, English" value="${esc(c.langs)}"></div>
   <div><label class="f" for="c-city">शहर</label><input class="in" id="c-city" maxlength="60" value="${esc(c.city)}"></div>
   <div><label class="f" for="c-mode">सेशन</label><select class="in" id="c-mode">${Object.entries(CMODE).map(([k,t])=>`<option value="${k}" ${(c.mode||'any')===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div class="full"><label class="f" for="c-about">परिचय <small>(छात्रों को दिखेगा)</small></label><textarea class="in" id="c-about" maxlength="500">${esc(c.about)}</textarea></div>
   <div class="full"><label class="f" for="c-photo">फ़ोटो link <small>(ख़ाली छोड़ें तो नाम के अक्षर दिखेंगे)</small></label><input class="in" id="c-photo" maxlength="400" placeholder="https://drive.google.com/file/d/..." value="${esc(c.photo)}"><p class="note" style="margin-top:6px">Google Drive पर फ़ोटो → Share → "Anyone with the link" → Copy link।</p></div>
   <div><label class="f" for="c-order">क्रम <small>(छोटा नंबर पहले दिखेगा)</small></label><input class="in" id="c-order" inputmode="numeric" maxlength="3" value="${esc(c.order??'')}"></div>
   <div style="align-self:end"><label class="ck"><input type="checkbox" id="c-act" ${c.active!==false?'checked':''}> वेबसाइट पर दिखाएँ</label></div>
  </div>
  <div class="err" id="c-err" style="margin-top:10px"></div>
  <div class="acts2"><button class="btn y" data-csave>सेव करें</button>${id?'<button class="btn o" data-cdel style="color:var(--red)">हटाएँ</button>':''}<button class="btn o" data-close>बंद करें</button></div>`;
  $('#ed').classList.add('on');$('#ed').scrollTop=0;
}
async function saveCons(btn){
  const v=id=>$('#'+id).value.trim(),err=t=>{$('#c-err').textContent=t};
  const d={name:v('c-name'),title:v('c-title'),fields:cEdit.fields.slice(0,6),exp:v('c-exp').replace(/\D/g,'').slice(0,2),langs:v('c-langs'),city:v('c-city'),
    mode:v('c-mode'),about:v('c-about'),photo:v('c-photo'),order:v('c-order')===''?99:(+v('c-order').replace(/\D/g,'')||0),active:$('#c-act').checked,updated:Date.now()};
  if(!d.name)return err('नाम लिखें।');
  if(!d.fields.length)return err('कम से कम एक Field चुनें।');
  if(d.photo&&!httpsOk(d.photo))return err('फ़ोटो link https:// से शुरू होना चाहिए।');
  const id=cEdit.id||('c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  btn.disabled=true;btn.textContent='सेव हो रहा है…';
  try{await withTimeout(db.doc('consultants/'+id).set(d));closeEd();toast('सेव हो गया ✓')}
  catch(e){btn.disabled=false;btn.textContent='सेव करें';err('सेव नहीं हो सका। फिर कोशिश करें।')}
}
async function delCons(){
  if(!cEdit?.id||!confirm('यह Consultant हटाएँ?'))return;
  try{await withTimeout(db.doc('consultants/'+cEdit.id).del());closeEd();toast('हटा दिया')}catch(e){toast('हटाया नहीं जा सका')}
}

/* ---------- दाम: पहली Chat मुफ़्त, फिर हर सेशन का दाम ---------- */
const CATS=[['school','🎒','10वीं / 12वीं के छात्र'],['grad','🎓','Graduation के बाद'],['pro','💼','Professional / नौकरी में']];
const CATN=Object.fromEntries(CATS.map(c=>[c[0],c[1]+' '+c[2]]));
const TOPICS=['कौनसी Coaching join करूँ','सरकारी नौकरी की तैयारी','वैसे ही / सामान्य मार्गदर्शन'];
const KINDN={chat:'💬 Chat सेशन',video:'📹 Video Call',plan:'💳 Plan',topup:'💰 Top-up'};
const DEF_PRICE={school:{chat:19,video:19},grad:{chat:49,video:49},pro:{chat:99,video:99}};
const price=(cat,kind)=>{const p=(site.prices||{})[cat];return p&&p[kind]!=null&&p[kind]!==''?+p[kind]:(DEF_PRICE[cat]||{})[kind]||0};
const SESSN={free:'🎁 मुफ़्त पहली Chat',paid:'💳 Paid सेशन',plan:'💳 Plan सेशन',gift:'🎁 टीम ने खोला'};
function guessCat(){const c=mine.enq?.cls||'';return /Graduat/.test(c)?'grad':/नौकरी/.test(c)?'pro':c?'school':''}
function jitsiLink(seed){const r=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(16).padStart(2,'0')).join('');return 'https://meet.jit.si/Pathora-'+String(seed||'call').replace(/[^\w-]/g,'').slice(0,24)+'-'+r}

/* ---------- Wallet + मिनट के हिसाब से Live Chat / Video (AstroTalk जैसा) ---------- */
const DEF_RATE={school:{chat:5,video:8},grad:{chat:10,video:15},pro:{chat:20,video:30}};
const rate=(cat,kind)=>{const p=(site.rates||{})[cat];return p&&p[kind]!=null&&p[kind]!==''?+p[kind]:(DEF_RATE[cat]||DEF_RATE.school)[kind]};
const TOPUPS=[50,100,200,500];
const MIN_MIN=3; // Live शुरू करने के लिए कम से कम इतने मिनट का balance
const LIVEN={chat:'⏱ Live Chat',video:'📹 Live Video Call'};
const mmss=ms=>{ms=Math.max(0,ms);const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
/* हर सेकंड: टाइमर अपडेट */
setInterval(()=>{$$('[data-since]').forEach(e=>{e.textContent=mmss(Date.now()-(+e.dataset.since))})},1000);
/* छात्र: हर मिनट wallet से पैसा कटे और समय बढ़े (दोनों एक साथ, rules से जाँचा हुआ) */
let buying=false;
async function liveTick(){
  const c=mine.chat;if(!uid||!c||!c.live||buying||mine.wallet===undefined)return;
  const rem=(c.liveAt||0)+(c.paidMin||0)*60000-Date.now();if(rem>8000)return;
  const r=c.liveRate||0,bal=mine.wallet?.bal||0;buying=true;
  try{
    if(bal>=r){
      await db.batch([['chats/'+uid,{paidMin:(c.paidMin||0)+1}],['wallet/'+uid,{bal:bal-r,updated:Date.now()}]]);
      if(r&&bal-r<r*2)toast('⚠ Wallet में 2 मिनट से कम बचा है, Top-up करें');
    }else if(rem<-20000)await endLive('bal');
    else toast('⚠ Balance ख़त्म हो रहा है, Top-up करें');
  }catch(e){}finally{buying=false}
}
setInterval(liveTick,4000);
async function reqLive(kind){
  const s=chat.sel;if(!s.cat)return toast('पहले "आप कौन हैं" चुनें');
  const r=rate(s.cat,kind),bal=mine.wallet?.bal||0;
  if(bal<r*MIN_MIN){chat.sel.kind='topup';drawGate();return toast(`कम से कम ${MIN_MIN} मिनट (${rupee(r*MIN_MIN)}) का balance चाहिए। पहले Top-up करें।`)}
  try{
    await withTimeout(db.doc('chats/'+uid).set({liveReq:Date.now(),liveReqKind:kind,cat:s.cat,topic:s.topic||'',name:String(mine.enq?.name||me?.displayName||'छात्र').slice(0,80)},true));
    toast('टीम को request भेजी ✓ जुड़ते ही समय शुरू होगा');
  }catch(e){toast('Request नहीं गई, फिर कोशिश करें')}
}
async function cancelReq(){try{await db.doc('chats/'+uid).set({liveReq:0},true)}catch(e){}}
async function endLive(why){
  const c=mine.chat;if(!c?.live)return;
  const m=c.paidMin||0;
  try{await pushMsg(uid,'s',`⏹ ${LIVEN[c.liveKind]||'Live'} ख़त्म${why==='bal'?' (balance ख़त्म)':''}: ${m} मिनट · ${rupee(m*(c.liveRate||0))} wallet से कटे`)}catch(e){}
  try{await db.doc('chats/'+uid).set({live:false,liveReq:0},true)}catch(e){}
}
function liveBar(c,w,side){
  if(!c||!c.live)return '';
  const left=w?Math.floor((w.bal||0)/(c.liveRate||1)):0;
  return `<div class="livebar"><b>🔴 ${esc(LIVEN[c.liveKind]||'Live')}</b> <span>⏱ <b data-since="${+c.liveAt||Date.now()}">0:00</b></span><span>${rupee(c.liveRate)}/मिनट</span><span>Wallet ${rupee(w?.bal||0)}${c.liveRate?` (~${left} मिनट)`:''}</span>
   ${side==='s'?'<button class="btn s d" data-lend>⏹ ख़त्म करें</button>':'<button class="btn s d" data-tlend>⏹ Live ख़त्म करें</button>'}</div>`;
}
/* Wallet + दाम का हिस्सा (Chat gate और दाम पेज दोनों में) */
function walletHtml(){
  const s=chat.sel,w=mine.wallet,cat=s.cat;
  return `<div class="panel" style="margin-top:16px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">⏱ मिनट के हिसाब से (Live)</h3><span class="wbal">💰 Wallet: <b>${rupee(w?.bal||0)}</b></span></div>
   <p class="note" style="margin-top:10px">जितनी देर बात, उतना पैसा: हर मिनट wallet से कटेगा। टीम के जुड़ने से पहले कुछ नहीं कटता। कभी भी "ख़त्म करें" दबा सकते हैं।</p>
   ${cat?`<div class="opts" style="grid-template-columns:1fr 1fr;margin-top:12px">${['chat','video'].map(k=>`<button type="button" class="opt" data-lreq="${k}">${LIVEN[k]}<small>${rupee(rate(cat,k))} प्रति मिनट</small></button>`).join('')}</div>`:'<p class="note">ऊपर "आप कौन हैं" चुनें, दाम दिखेगा।</p>'}
   <label class="f" style="margin-top:14px">💰 Wallet Top-up</label>
   <div class="chips">${TOPUPS.map(a=>`<button type="button" class="chip ${s.kind==='topup'&&s.amt===a?'on':''}" data-topup="${a}">+ ${rupee(a)}</button>`).join('')}<button type="button" class="chip ${s.kind==='topup'&&!TOPUPS.includes(s.amt)?'on':''}" data-topup="0">दूसरी रक़म</button></div></div>`;
}

/* ---------- Live Chat ---------- */
const chatInput=()=>`<form class="cin" id="cinf"><textarea class="in" id="cin" maxlength="1000" rows="1" placeholder="संदेश लिखें…" enterkeyhint="send"></textarea><button class="btn y" type="submit" aria-label="भेजें">➤</button></form>`;
let payItem=null;
function vChat(){
  const head=`<div class="pg"><div class="wrap" style="max-width:860px"><a class="back" href="#">← होम</a><h2>💬 Pathora टीम से Chat</h2>`;
  if(!ready)return head+'<p class="lead">लोड हो रहा है…</p></div></div>';
  if(!db||!uid)return head+(configured?loginBox('Chat करने के लिए Login करें। <b>पहली Chat मुफ़्त है।</b> आपकी बातचीत सिर्फ़ आप और Pathora टीम देख सकेंगे।'):'<div class="panel empty">वेबसाइट अभी Firebase से जुड़ी नहीं है।</div>')+'</div></div>';
  if(!chat.sel.cat)chat.sel.cat=mine.chat?.cat||guessCat();
  return head+`<p class="lead">पहली Chat मुफ़्त है। उसके बाद Wallet से Live Chat ${rupee(Math.min(...CATS.map(c=>rate(c[0],'chat'))))}/मिनट से, या पूरा सेशन ${rupee(Math.min(...CATS.map(c=>price(c[0],'chat'))))} से।</p><div id="chathead"></div>
  <div id="chatwrap" class="chat"><div class="msgs" id="msgs"></div><div id="cfoot"></div></div>
  <div id="cgate"></div>
  <p class="note" style="margin-top:12px">कृपया पासवर्ड, OTP या बैंक की जानकारी Chat में न लिखें।</p></div></div>`;
}
function drawChatHead(){
  const H=$('#chathead');if(!H)return;
  const r=mine.rep||{},c=mine.chat||{},b=[];
  if(c.open)b.push(`<span class="badge b-report">🟢 सेशन चालू · ${esc(SESSN[c.sessKind]||'')}</span>`);
  if(mine.wallet!==undefined)b.push(`<a class="badge wbadge" href="#plans">💰 ${rupee(mine.wallet?.bal||0)}</a>`);
  if(httpsOk(r.meet))b.push(`<a class="btn s y" href="${esc(r.meet)}" target="_blank" rel="noopener noreferrer">📹 Video Call join करें</a>`);
  if(site.phone)b.push(`<a class="btn s d" href="tel:+91${esc(digits(site.phone))}">📞 Pathora को Call करें</a>`);
  if(site.wa)b.push(`<a class="btn s o" href="https://wa.me/91${esc(digits(site.wa))}" target="_blank" rel="noopener">WhatsApp</a>`);
  if(c.open||c.live)b.push(`<button class="btn s o" data-quick="call">📞 मुझे Call-back चाहिए</button>`);
  b.push(notifyBtn());
  H.innerHTML=liveBar(c,mine.wallet,'s')+`<div class="acts2" style="margin-bottom:12px">${b.join('')}</div>${r.sessionAt?`<p class="note" style="margin:0 0 12px">📅 आपका सेशन: <b>${fmtDT(r.sessionAt)}</b>${httpsOk(r.meet)?' · समय पर "Video Call join करें" दबाएँ।':''}</p>`:''}`;
  drawGate();
}
/* Chat बंद हो तो: पहली मुफ़्त Chat शुरू करें, या Pay करके नया सेशन लें */
function drawGate(){
  const F=$('#cfoot'),G=$('#cgate');if(!F||!G)return;
  const c=mine.chat||{},open=!!(c.open||c.live),st=open?'open':'closed';
  if(F.dataset.st!==st){F.dataset.st=st;
    F.innerHTML=open?chatInput():`<div class="lockline">🔒 ${c.freeUsed?'यह सेशन पूरा हो गया है। आगे बात करने के लिए नीचे से नया सेशन लें।':'नीचे दो बातें चुनें और अपनी मुफ़्त Chat शुरू करें।'}</div>`;
    const I=$('#cin');if(I&&chat.draft){I.value=chat.draft;chat.draft='';I.focus()}}
  G.innerHTML=c.live?'':open?(c.freeUsed?`<details class="panel" style="margin-top:16px"><summary><b>💰 Wallet: ${rupee(mine.wallet?.bal||0)}</b> · Top-up / Live Chat</summary>${walletHtml()}<div id="paybox">${chat.sel.kind==='topup'&&chat.sel.amt?payBox(payItem=topItem()):''}</div></details>`:''):gateHtml(c);
  const W=$('#chatwrap');if(W)W.hidden=!open&&!c.freeUsed&&!c.liveReq&&!(chat.msgs&&chat.msgs.length);
}
function selHtml(showPrice){
  const s=chat.sel;
  return `<label class="f" style="margin-top:12px">आप कौन हैं?</label><div class="opts">${CATS.map(([k,i,t])=>`<button type="button" class="opt ${s.cat===k?'on':''}" data-gcat="${k}">${i} ${t}${showPrice?`<small>Live: Chat ${rupee(rate(k,'chat'))}/मिनट · Video ${rupee(rate(k,'video'))}/मिनट<br>पूरा सेशन: Chat ${rupee(price(k,'chat'))} · Video ${rupee(price(k,'video'))}</small>`:''}</button>`).join('')}</div>
   <label class="f" style="margin-top:14px">किस बारे में बात करनी है?</label><div class="chips">${TOPICS.map(t=>`<button type="button" class="chip ${s.topic===t?'on':''}" data-gtopic="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
}
function gateHtml(c){
  const s=chat.sel,p=mine.pay;
  if(!c.freeUsed)return `<div class="panel" style="margin-top:16px"><h3>🎁 पहली Chat मुफ़्त</h3>${selHtml(false)}
   <button class="btn y" style="margin-top:16px" data-gfree>मुफ़्त Chat शुरू करें →</button>
   <p class="note" style="margin-top:12px">मुफ़्त Chat के बाद आगे की बात के लिए: ${CATS.map(([k,i,t])=>`${i} ${t}: Chat ${rupee(price(k,'chat'))}, Video ${rupee(price(k,'video'))}`).join(' · ')} (प्रति सेशन)</p></div>`;
  let h='';
  if(c.liveReq&&!c.live)return `<div class="panel" style="margin-top:16px;text-align:center"><div style="font-size:36px">⏳</div><h3>${esc(LIVEN[c.liveReqKind]||'Live')} की request भेजी गई</h3><p>टीम के जुड़ते ही समय शुरू होगा (${rupee(rate(c.cat||'school',c.liveReqKind||'chat'))}/मिनट)। <b>अभी कोई पैसा नहीं कटा।</b></p><p class="m">💰 Wallet: ${rupee(mine.wallet?.bal||0)}</p><button class="btn o" data-lcancel>Request रद्द करें</button></div>`;
  if(subActive(mine.sub))h+=`<div class="panel" style="margin-top:16px;border:2px solid var(--ok)"><b style="color:var(--ok)">✅ आपका Plan चालू है (${esc(mine.sub.plan)}, ${fmtD(mine.sub.until)} तक)</b><br><button class="btn y" style="margin-top:10px" data-gplan>Plan से नया Chat सेशन शुरू करें →</button></div>`;
  const pend=p&&p.status!=='rejected';
  h+=`<div class="panel" style="margin-top:16px"><h3 style="margin:0">आगे बात कैसे करें?</h3>${selHtml(true)}</div>`;
  if(!pend)h+=walletHtml();
  if(pend)return h+`<div class="note" style="margin-top:16px">⏳ आपका payment जाँच में है: <b>${esc(p.plan)}</b> · ${rupee(p.amt)} · UTR ${esc(p.utr)}। टीम verify करते ही सेशन चालू हो जाएगा और यहाँ संदेश आएगा।</div>`;
  if(p&&p.status==='rejected')h+=`<div class="note" style="margin-top:16px;border-left:4px solid var(--red)">❌ आपका पिछला payment (UTR ${esc(p.utr)}) verify नहीं हो सका। सही Transaction ID के साथ फिर भेजें।</div>`;
  const k=s.kind;
  h+=`<div class="panel" style="margin-top:16px"><h3>📦 या पूरा सेशन एक दाम में</h3>
   <label class="f" style="margin-top:14px">क्या चाहिए?</label>
   <div class="opts" style="grid-template-columns:1fr 1fr">${['chat','video'].map(x=>`<button type="button" class="opt ${k===x?'on':''}" data-gkind="${x}">${KINDN[x]}<small>${s.cat?rupee(price(s.cat,x))+' प्रति सेशन':'पहले ऊपर चुनें'}</small></button>`).join('')}</div>
   ${k==='topup'?'':s.cat&&s.topic&&k?'':'<p class="note" style="margin-top:14px">ऊपर "आप कौन हैं", "किस बारे में" और यहाँ सेशन चुनें, फिर payment का तरीका दिखेगा।</p>'}</div>
   <div id="paybox">${k==='topup'&&s.amt?payBox(payItem=topItem()):s.cat&&s.topic&&(k==='chat'||k==='video')?payBox(payItem=mkItem()):''}</div>`;
  return h;
}
const topItem=()=>({kind:'topup',label:'Wallet Top-up',amt:chat.sel.amt});
const mkItem=()=>{const s=chat.sel;return {kind:s.kind,cat:s.cat,topic:s.topic,label:KINDN[s.kind].replace(/^\S+ /,'')+' · '+CATS.find(c=>c[0]===s.cat)[2],amt:price(s.cat,s.kind)}};
async function pickTopup(a){
  if(!a){a=+String(prompt('कितने रुपये जोड़ने हैं? (कम से कम ₹10)')||'').replace(/\D/g,'');if(!a||a<10)return toast('कम से कम ₹10')}
  chat.sel.kind='topup';chat.sel.amt=a;
  if(route()==='plans'){render(true)}else drawGate();
  const p=$('#paybox');p&&p.scrollIntoView({behavior:'smooth',block:'start'});
}
async function startSess(kind){
  const s=chat.sel;if(!s.cat||!s.topic)return toast('पहले "आप कौन हैं" और "किस बारे में" चुनें');
  const now=Date.now(),m={open:true,sessKind:kind,sessAt:now,cat:s.cat,topic:s.topic,name:String(mine.enq?.name||me?.displayName||'छात्र').slice(0,80)};
  if(kind==='free')m.freeUsed=true;
  try{
    await withTimeout(db.doc('chats/'+uid).set(m,true));
    if(mine.chat)Object.assign(mine.chat,m);else mine.chat=m;drawChatHead();
    await pushMsg(uid,'s',`नमस्ते! मैं ${CATS.find(c=>c[0]===s.cat)[2]} हूँ। मुझे "${s.topic}" के बारे में बात करनी है।`);
    toast(kind==='free'?'🎁 मुफ़्त Chat शुरू ✓':'सेशन शुरू ✓');
  }catch(e){toast('सेशन शुरू नहीं हो सका, फिर कोशिश करें')}
}
function startChat(){
  drawChatHead();
  if(!db||!uid||!$('#msgs'))return;
  if(!chat.unsub)chat.unsub=db.collection('chats/'+uid+'/msgs').last('at',300,q=>{chat.msgs=q.docs.map(d=>d.data());drawMsgs('s');drawGate();if(!document.hidden)markSeen()},()=>{chat.msgs=[];drawMsgs('s')});
  else drawMsgs('s');
  markSeen();
}
function stopChat(){chat.unsub&&chat.unsub();chat.unsub=null;chat.msgs=null}
function markSeen(){const c=mine.chat;if(uid&&c&&c.lastBy==='t'&&(c.lastAt||0)>(c.seenS||0)){c.seenS=Date.now();nav();db.doc('chats/'+uid).set({seenS:c.seenS},true).catch(()=>{})}}
function drawMsgs(side){
  const M=$('#msgs');if(!M)return;
  const arr=side==='s'?chat.msgs:team.cmsgs;
  if(!arr){M.innerHTML='<p style="text-align:center;color:var(--mut)">लोड हो रहा है…</p>';return}
  if(!arr.length){M.innerHTML=`<div class="empty" style="padding:30px 10px">${side==='s'?'👋 नमस्ते! Pathora टीम आपकी मदद के लिए यहाँ है।':'अभी कोई संदेश नहीं। पहला संदेश भेजें।'}</div>`;return}
  const near=!M._init||M.scrollHeight-M.scrollTop-M.clientHeight<120;let day='';
  M.innerHTML=arr.map(m=>{
    const dt=new Date(m.at||0),d=dt.toLocaleDateString('hi-IN',{day:'numeric',month:'short'}),dh=d!==day?(day=d,`<div class="day">${d}</div>`):'',my=m.by===side;
    return dh+`<div class="bub ${my?'me':'them'}">${!my&&side==='s'?'<b class="who2">Pathora टीम</b>':''}${linkify(m.t)}<small>${dt.toLocaleTimeString('hi-IN',{hour:'numeric',minute:'2-digit'})}</small></div>`}).join('');
  if(near){M.scrollTop=M.scrollHeight;M._init=1}
}
async function pushMsg(cid,side,t){
  const now=Date.now();t=String(t).slice(0,1000);
  const meta={last:t.slice(0,120),lastAt:now,lastBy:side};
  if(side==='s'){meta.seenS=now;meta.name=String(mine.enq?.name||me?.displayName||'छात्र').slice(0,80)}
  else{meta.seenT=now;const c=(team.inbox||[]).find(x=>x.id===cid),r=(team.rows||[]).find(x=>x.id===cid);if(!c?.name&&r)meta.name=String(r.e.name).slice(0,80)}
  await db.collection('chats/'+cid+'/msgs').add({t,by:side,at:now,from:uid});
  await db.doc('chats/'+cid).set(meta,true);
}
async function sendChat(){
  const I=$('#cin');if(!I)return;const t=I.value.trim();if(!t)return;
  const side=route()==='team'?'t':'s',cid=side==='t'?team.cid:uid;if(!cid)return;
  I.value='';I.style.height='';
  try{await pushMsg(cid,side,t)}catch(e){toast(side==='s'&&!mine.chat?.open?'सेशन बंद है, नया सेशन लें':'संदेश नहीं गया, फिर कोशिश करें');if(!I.value)I.value=t}
}
async function quickMsg(k){
  let ph=mine.enq?.phone;
  if(!ph){ph=(prompt('आपका 10 अंकों का मोबाइल नंबर, जिस पर टीम Call करे:')||'').replace(/\D/g,'');if(!/^[6-9]\d{9}$/.test(ph))return toast('सही 10 अंकों का नंबर डालें')}
  try{await pushMsg(uid,'s','📞 कृपया मुझे Call करें। मेरा नंबर: '+ph);toast('टीम को भेज दिया ✓')}catch(e){toast('भेजा नहीं जा सका')}
}

/* टीम: Chat inbox */
function startInbox(){
  if(team.inUnsub||!db)return;
  let first=true;
  team.inUnsub=db.collection('chats').onSnapshot(q=>{
    const old=team.inbox||[];
    team.inbox=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.lastAt||0)-(a.lastAt||0));
    if(!first){const n=team.inbox.find(c=>c.lastBy==='s'&&(c.lastAt||0)>((old.find(o=>o.id===c.id)||{}).lastAt||0));
      if(n&&!(team.tab==='chat'&&team.cid===n.id&&!document.hidden)){toast('💬 '+(n.name||'छात्र')+': नया संदेश');notify('Pathora: '+(n.name||'छात्र'),n.last)}
      const lr=team.inbox.find(c=>c.liveReq&&!c.live&&c.liveReq>((old.find(o=>o.id===c.id)||{}).liveReq||0));
      if(lr){toast('🔔 '+(lr.name||'छात्र')+' '+(LIVEN[lr.liveReqKind]||'Live')+' चाहता है');notify('🔔 Live request: '+(lr.name||'छात्र'),(LIVEN[lr.liveReqKind]||'Live')+' · '+(lr.topic||''))}}
    first=false;drawUnread();
    if(route()==='team'&&team.tab==='chat'){if(!team.cid)drawInbox();else{markSeenT();drawConvHead()}}
  },()=>{team.inbox=[];drawUnread()});
}
function stopConv(){team.cUnsub&&team.cUnsub();team.wUnsub&&team.wUnsub();team.cUnsub=team.wUnsub=null;team.cmsgs=null;team.cwallet=undefined}
function stopTeamChat(){team.inUnsub&&team.inUnsub();team.inUnsub=null;team.inbox=null;stopConv()}
const msgUnread=c=>c.lastBy==='s'&&(c.lastAt||0)>(c.seenT||0);
const tUnread=c=>msgUnread(c)||!!(c.liveReq&&!c.live);
function drawUnread(){const e=$('#tunread');if(e){const n=(team.inbox||[]).filter(tUnread).length;e.textContent=n||''}}
const sessTag=c=>`${c.live?'<b style="color:var(--red)">🔴 '+esc(LIVEN[c.liveKind]||'Live')+' चल रहा है</b> · ':c.liveReq?'<b style="color:var(--red)">🔔 '+esc(LIVEN[c.liveReqKind]||'Live')+' request</b> · ':''}${c.open?'🟢 '+esc(SESSN[c.sessKind]||'चालू'):c.live?'':'⚪ बंद'}${c.cat?' · '+esc(CATN[c.cat]||''):''}${c.topic?' · '+esc(c.topic):''}`;
function drawInbox(){
  const B=$('#tbody');if(!B)return;const L=team.inbox;
  if(!L){B.innerHTML='<p>लोड हो रहा है…</p>';return}
  const rid=id=>{const r=(team.rows||[]).find(x=>x.id===id);return r?` <span class="m">· ${esc(r.e.rid)}</span>`:''};
  B.innerHTML=`<div class="acts2" style="margin:12px 0">${notifyBtn()}</div>`+(L.length?`<div class="list">${L.map(c=>`<button class="row" data-conv="${esc(c.id)}"><span class="id">${c.liveReq&&!c.live?'🔔':c.live?'⏱':tUnread(c)?'🔴':'💬'}</span>
   <span><b>${esc(c.name||'छात्र')}</b>${rid(c.id)}<br><span class="m">${sessTag(c)}</span><br><span class="m">${c.lastBy==='t'?'आप: ':''}${esc(c.last||'')}</span></span><span class="m">${fmtDT(c.lastAt)}</span></button>`).join('')}</div>`
   :'<div class="panel empty"><div style="font-size:40px">💬</div>अभी कोई Chat नहीं। छात्र "💬 Chat" से मुफ़्त Chat शुरू करेंगे, या आप किसी Enquiry से Chat शुरू कर सकते हैं।</div>');
}
function openConv(id){
  closeEd();stopConv();team.tab='chat';team.cid=id;
  if(route()!=='team')location.hash='team';else teamBody();
}
function ensureConv(){
  if(team.cUnsub||!team.cid)return;
  team.wUnsub=db.doc('wallet/'+team.cid).onSnapshot(s=>{team.cwallet=s.exists?s.data():null;drawConvHead()},()=>{team.cwallet=null});
  team.cUnsub=db.collection('chats/'+team.cid+'/msgs').last('at',300,q=>{team.cmsgs=q.docs.map(d=>d.data());drawMsgs('t');if(!document.hidden)markSeenT()},()=>{team.cmsgs=[];drawMsgs('t')});
}
function markSeenT(){const c=(team.inbox||[]).find(x=>x.id===team.cid);if(c&&msgUnread(c)){c.seenT=Date.now();drawUnread();db.doc('chats/'+team.cid).set({seenT:c.seenT},true).catch(()=>{})}}
function drawConv(){
  const B=$('#tbody');if(!B)return;
  B.innerHTML=`<div id="chatwrap" class="chat" style="margin-top:12px"><div class="chd" id="convhead"></div><div class="msgs" id="msgs"></div>${chatInput()}</div>`;
  drawConvHead();ensureConv();drawMsgs('t');
}
function drawConvHead(){
  const H=$('#convhead');if(!H)return;
  const c=(team.inbox||[]).find(x=>x.id===team.cid)||{},row=(team.rows||[]).find(x=>x.id===team.cid),ph=row?.e.phone;
  const w=team.cwallet,cat=c.cat||'school';
  const live=c.live?'':`<span class="acts2 lbtns">${['chat','video'].map(k=>`<button class="btn s ${c.liveReq&&c.liveReqKind===k?'y':'o'}" data-tlive="${k}">▶️ ${LIVEN[k]} शुरू (${rupee(rate(cat,k))}/मिनट)</button>`).join('')}</span>`;
  H.innerHTML=`<button class="x" data-convback aria-label="वापस">←</button>
   <div style="flex:1;min-width:140px"><b>${esc(c.name||row?.e.name||'छात्र')}</b><div class="m">${row?esc(row.e.rid)+' · ':''}${sessTag(c)}</div>${subLine(team.cid)}<div class="m">💰 Wallet: <b>${w===undefined?'…':rupee(w?.bal||0)}</b></div></div>
   ${c.live?'':c.open?'<button class="btn s y" data-sclose>✅ सेशन पूरा करें</button>':'<button class="btn s o" data-sopen>🔓 सेशन खोलें (बिना payment)</button>'}
   <button class="btn s o" data-svc2>📹 Video link भेजें</button>
   ${ph?`<a class="btn s o" href="tel:+91${esc(ph)}">📞 Call</a><a class="btn s o" href="https://wa.me/91${esc(ph)}" target="_blank" rel="noopener">WhatsApp</a>`:''}${row?`<button class="btn s o" data-open="${esc(row.id)}">Enquiry</button>`:''}<div style="flex-basis:100%"></div>${c.live?liveBar(c,w,'t')+`<span class="m">छात्र ने ${c.paidMin||0} मिनट का भुगतान किया</span>`:live}`;
}
async function teamStartLive(kind){
  const id=team.cid,c=(team.inbox||[]).find(x=>x.id===id)||{},bal=team.cwallet?.bal||0,r=rate(c.cat||'school',kind);
  if(bal<r)return toast(`छात्र के wallet में ${rupee(r)} (1 मिनट) भी नहीं है। पहले Top-up करवाएँ।`);
  if(!confirm(`${LIVEN[kind]} शुरू करें? ${rupee(r)}/मिनट, Wallet ${rupee(bal)} (~${Math.floor(bal/r)} मिनट)`))return;
  try{
    await withTimeout(db.doc('chats/'+id).set({live:true,liveKind:kind,liveAt:Date.now(),liveRate:r,paidMin:0,liveReq:0},true));
    let m=`▶️ ${LIVEN[kind]} शुरू! ${rupee(r)} प्रति मिनट। आपके Wallet में ${rupee(bal)} हैं (लगभग ${Math.floor(bal/r)} मिनट)।`;
    if(kind==='video'){const l=await sendVcLink(id);m+=`\n📹 अभी इस link पर जुड़ें: ${l}`}
    await pushMsg(id,'t',m);toast('Live शुरू ✓');
  }catch(e){toast('शुरू नहीं हो सका')}
}
async function teamEndLive(){
  const id=team.cid,c=(team.inbox||[]).find(x=>x.id===id);if(!c?.live||!confirm('Live ख़त्म करें?'))return;
  const r=c.liveRate||0,paid=c.paidMin||0,el=Math.max(1,Math.ceil((Date.now()-(c.liveAt||Date.now()))/60000));let extra=0,mins=paid;
  try{
    // Video में छात्र का app पीछे बंद हो सकता है, इसलिए बाक़ी मिनट का हिसाब यहाँ (जितना wallet में है उतना ही)
    if(c.liveKind==='video'){mins=Math.max(el,paid);extra=Math.min(Math.max(0,el-paid)*r,team.cwallet?.bal||0);
      if(extra>0)await withTimeout(db.doc('wallet/'+id).set({bal:db.inc(-extra),updated:Date.now()},true))}
    await pushMsg(id,'t',`⏹ ${LIVEN[c.liveKind]||'Live'} ख़त्म: ${mins} मिनट · कुल ${rupee(paid*r+extra)} wallet से कटे। धन्यवाद!`);
    await withTimeout(db.doc('chats/'+id).set({live:false,liveReq:0},true));toast('Live ख़त्म ✓');
  }catch(e){toast('नहीं हो सका, फिर कोशिश करें')}
}
async function setSess(open){
  const id=team.cid;if(!id)return;
  if(!open&&!confirm('यह सेशन पूरा करें? छात्र को आगे बात करने के लिए नया सेशन (Pay) लेना होगा।'))return;
  try{
    await withTimeout(db.doc('chats/'+id).set(open?{open:true,sessKind:'gift',sessAt:Date.now()}:{open:false},true));
    await pushMsg(id,'t',open?'🔓 टीम ने आपका Chat सेशन खोल दिया है। अब आप संदेश भेज सकते हैं।':'🙏 यह सेशन पूरा हुआ। Pathora से बात करने के लिए धन्यवाद! आगे बात करनी हो तो Chat पेज से नया सेशन लें।');
    toast(open?'सेशन खुला ✓':'सेशन पूरा ✓');
  }catch(e){toast('नहीं हो सका, फिर कोशिश करें')}
}
async function sendVcLink(id){
  const row=(team.rows||[]).find(x=>x.id===id),link=jitsiLink(row?.e.rid||id.slice(0,8));
  await withTimeout(db.doc('reports/'+id).set({meet:link,updated:Date.now()},true));
  if(row)row.r.meet=link;
  return link;
}

/* ---------- Plans / Subscription / दाम ---------- */
const plans=()=>Array.isArray(site.plans)?site.plans:[];
const rupee=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const subActive=s=>!!s&&(s.until||0)>Date.now();
function subLine(id){const s=team.subs&&team.subs[id];return subActive(s)?`<div class="m" style="color:var(--ok);font-weight:700">💳 ${esc(s.plan)} · ${fmtD(s.until)} तक</div>`:''}
function vPlans(){
  const head=`<div class="pg"><div class="wrap"><a class="back" href="#">← होम</a><h2>💰 Wallet और दाम</h2><p class="lead"><b>पहली Chat मुफ़्त।</b> उसके बाद Wallet से मिनट के हिसाब से Live Chat / Video, या पूरा सेशन एक दाम में।</p>`;
  if(!configured)return head+'<div class="panel empty">वेबसाइट अभी Firebase से जुड़ी नहीं है।</div></div></div>';
  const P=plans();let top='';
  if(uid){
    const s=mine.sub,p=mine.pay;
    if(subActive(s))top+=`<div class="panel" style="border:2px solid var(--ok);margin-bottom:16px"><b style="color:var(--ok)">✅ आपका Plan चालू है: ${esc(s.plan)}</b><div style="color:var(--mut)">${fmtD(s.until)} तक · Plan के दौरान Chat सेशन बिना अलग payment के</div></div>`;
    else if(s&&s.until)top+=`<div class="note" style="margin-bottom:16px">आपका पिछला Plan (${esc(s.plan)}) ${fmtD(s.until)} को ख़त्म हो गया।</div>`;
    if(p)top+=p.status==='rejected'?`<div class="note" style="margin-bottom:16px;border-left:4px solid var(--red)">❌ आपका payment (UTR ${esc(p.utr)}) verify नहीं हो सका। सही Transaction ID डालकर फिर भेजें या <a href="#chat">Chat पर पूछें</a>।</div>`
      :`<div class="note" style="margin-bottom:16px">⏳ आपका payment जाँच में है: <b>${esc(p.plan)}</b> · ${rupee(p.amt)} · UTR ${esc(p.utr)}।</div>`;
  }
  const S=chat.sel;
  const wal=uid?`<div class="panel" style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">💰 मेरा Wallet</h3><span class="wbal">Balance: <b>${rupee(mine.wallet?.bal||0)}</b></span></div>
    <p class="note" style="margin-top:10px">Wallet से मिनट के हिसाब से Live Chat / Video Call होती है: जितनी देर बात, उतना पैसा।</p>
    ${mine.pay&&mine.pay.status!=='rejected'?'':`<label class="f" style="margin-top:12px">Top-up करें</label><div class="chips">${TOPUPS.map(a=>`<button type="button" class="chip ${S.kind==='topup'&&S.amt===a?'on':''}" data-topup="${a}">+ ${rupee(a)}</button>`).join('')}<button type="button" class="chip" data-topup="0">दूसरी रक़म</button></div>`}</div>`
    :`<div class="note" style="margin-bottom:18px">💰 Wallet देखने और Top-up के लिए <button class="lg" style="color:var(--tx);border-color:var(--ln)" data-login>Login करें</button></div>`;
  const table=`<h3>दाम</h3><div class="ptab" style="margin-top:12px">${CATS.map(([k,i,t])=>`<div class="svc"><div class="n">${i}</div><h3>${t}</h3>
    <div class="prow"><span>⏱ Live Chat</span><b>${rupee(rate(k,'chat'))}<small>/मिनट</small></b></div><div class="prow"><span>📹 Live Video</span><b>${rupee(rate(k,'video'))}<small>/मिनट</small></b></div>
    <div class="prow"><span>💬 Chat सेशन</span><b>${rupee(price(k,'chat'))}</b></div><div class="prow"><span>📹 Video सेशन</span><b>${rupee(price(k,'video'))}</b></div>
    <div class="acts2" style="margin-top:12px"><button class="btn s y" data-pcat="${k}" data-pkind="">यह चुनें → Chat पेज</button></div></div>`).join('')}</div>
    <div class="note" style="margin-top:12px">🎁 <b>पहली Chat बिल्कुल मुफ़्त:</b> <a href="#chat">अभी शुरू करें →</a> &nbsp;विषय: ${TOPICS.map(esc).join(' · ')}</div>`;
  const plansH=P.length?`<h3 style="margin-top:34px">लंबे समय के Plans</h3><div class="svcs" style="margin-top:12px">${P.map((p,i)=>`<div class="svc ${planSel===i?'sel':''}"><div class="n">${esc(p.days)} दिन</div><h3>${esc(p.n)}</h3><div class="price">${rupee(p.price)}</div>
   <ul>${(p.pts||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn ${planSel===i?'y':'d'}" data-plan="${i}">${planSel===i?'✓ चुना गया':'यह Plan लें →'}</button></div>`).join('')}</div>
`:'';
  const pb=`<div id="paybox">${S.kind==='topup'&&S.amt?payBox(payItem=topItem()):planSel>=0&&P[planSel]?payBox(payItem={kind:'plan',label:P[planSel].n,amt:+P[planSel].price,days:+P[planSel].days}):''}</div>`;
  return head+top+wal+(S.kind==='topup'?pb:'')+table+plansH+(S.kind==='topup'?'':pb)+'</div></div>';
}
function payBox(it){
  if(!uid)return `<div style="margin-top:18px">${loginBox('Payment के लिए पहले Login करें।')}</div>`;
  if(mine.pay&&mine.pay.status!=='rejected')return `<div class="note" style="margin-top:16px">⏳ आपका एक payment पहले से जाँच में है (${esc(mine.pay.plan)} · ${rupee(mine.pay.amt)})। उसके verify होने के बाद नया payment भेजें।</div>`;
  const upi=site.upi,nm=site.upiName||'Pathora';
  if(!upi)return `<div class="panel" style="margin-top:16px"><h3>${esc(it.label)}: ${rupee(it.amt)}</h3><p class="note">Online payment जल्द शुरू होगा। अभी के लिए ${site.wa?`<a href="https://wa.me/91${esc(digits(site.wa))}" target="_blank" rel="noopener">WhatsApp करें</a>`:'टीम से संपर्क करें'}।</p></div>`;
  const link=`upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(nm)}&am=${encodeURIComponent(it.amt)}&cu=INR&tn=${encodeURIComponent('Pathora '+it.label)}`;
  return `<div class="panel" style="margin-top:16px;border:2px solid var(--yd)"><h3>${esc(it.label)}: ${rupee(it.amt)} pay करें</h3>
   <ol class="paysteps"><li>नीचे के बटन से अपने UPI app (GPay, PhonePe, Paytm आदि) में <b>${rupee(it.amt)}</b> pay करें।<br><a class="btn y" style="margin-top:8px" href="${esc(link)}">UPI app से ${rupee(it.amt)} pay करें</a></li>
   <li>या इस UPI ID पर pay करें: <b class="en">${esc(upi)}</b> <button type="button" class="btn s o" data-copy="${esc(upi)}">Copy</button> (${esc(nm)})</li>
   <li>Payment के बाद UPI app में दिखी <b>UTR / Transaction ID</b> यहाँ डालें:</li></ol>
   <form id="payf" class="acts2"><input class="in" id="p-utr" maxlength="30" placeholder="जैसे 412345678901" style="flex:1;min-width:200px" autocomplete="off"><button class="btn d" type="submit">भेजें</button></form>
   <div class="err" id="p-err" style="margin-top:8px"></div>
   <p class="note">टीम payment जाँचकर ${it.kind==='plan'?'आपका Plan':'आपका सेशन'} चालू करेगी${it.kind==='video'?' और Video Call का link Chat में भेजेगी':''}।</p></div>`;
}
async function submitPay(){
  const it=payItem;if(!it||!uid)return;
  const utr=$('#p-utr').value.replace(/\s/g,''),err=t=>{$('#p-err').textContent=t};
  if(!/^[A-Za-z0-9]{6,30}$/.test(utr))return err('सही UTR / Transaction ID डालें (सिर्फ़ अक्षर और अंक)।');
  const d={kind:it.kind,plan:String(it.label).slice(0,60),amt:+it.amt||0,utr,at:Date.now(),name:String(mine.enq?.name||me?.displayName||'').slice(0,80)};
  if(it.kind==='plan')d.days=+it.days||30;else if(it.kind!=='topup'){d.cat=it.cat;d.topic=String(it.topic).slice(0,60)}
  try{await withTimeout(db.doc('payreq/'+uid).set(d));mine.pay=d;planSel=-1;chat.sel.kind='';chat.sel.amt=0;toast('भेज दिया ✓ टीम जाँच करेगी');render(true)}catch(e){err('भेजा नहीं जा सका, फिर कोशिश करें।')}
}
/* टीम: payments जाँचें */
async function drawSubs(force){
  const B=$('#tbody');if(!B)return;
  if(!team.pays||force){
    B.innerHTML='<p>लोड हो रहा है…</p>';
    try{const [ps,ss]=await withTimeout(Promise.all([db.collection('payreq').get(),db.collection('subs').get()]));
      team.pays=ps.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at||0)-(a.at||0));team.subs=Object.fromEntries(ss.docs.map(d=>[d.id,d.data()]))}
    catch(e){if($('#tbody'))$('#tbody').innerHTML='<div class="panel empty">लोड नहीं हो सका। <button class="btn s d" data-subsre>फिर कोशिश करें</button></div>';return}
  }
  if(route()!=='team'||team.tab!=='subs'||!$('#tbody'))return;
  const pend=team.pays.filter(p=>p.status!=='rejected');
  const act=Object.entries(team.subs||{}).filter(([,s])=>subActive(s)).sort((a,b)=>a[1].until-b[1].until);
  const exp=p=>p.kind&&p.kind!=='plan'&&p.cat?price(p.cat,p.kind):null;
  $('#tbody').innerHTML=`<div class="acts2" style="margin:12px 0"><button class="btn s d" data-subsre>↻ ताज़ा करें</button><button class="btn s o" data-tab="set">दाम / UPI बदलें</button></div>
  <h3>⏳ जाँच के लिए payments (${pend.length})</h3><p class="note">अपने bank / UPI app में UTR और रक़म मिलाएँ, फिर Activate दबाएँ। Chat / Video का सेशन अपने-आप खुल जाएगा (Video के लिए link भी Chat में चला जाएगा)।</p>
  <div class="list" style="margin:10px 0 24px">${pend.length?pend.map(p=>`<div class="row" style="cursor:default"><span class="id">${rupee(p.amt)}</span><span><b>${esc(p.name||'छात्र')}</b> · ${KINDN[p.kind||'plan'].split(' ')[0]} ${esc(p.plan)}<br>
   <span class="m">UTR: <b>${esc(p.utr)}</b> · ${fmtDT(p.at)}${p.topic?' · '+esc(p.topic):''}</span>${exp(p)!=null&&exp(p)!==p.amt?`<br><b style="color:var(--red)">⚠ दाम ${rupee(exp(p))} होना चाहिए</b>`:''}</span>
   <span class="acts2"><button class="btn s y" data-pact="${esc(p.id)}">✅ Activate</button><button class="btn s o" data-prej="${esc(p.id)}" aria-label="Reject">❌</button></span></div>`).join(''):'<div class="panel empty">कोई pending payment नहीं।</div>'}</div>
  <h3>✅ चालू Plans (${act.length})</h3>
  <div class="list" style="margin-top:10px">${act.length?act.map(([id,s])=>`<div class="row" style="cursor:default"><span class="id">${esc(s.plan)}</span><span><b>${esc(s.name||'छात्र')}</b><br><span class="m">${fmtD(s.until)} तक · ${rupee(s.amt)}</span></span><button class="btn s o" data-tchat="${esc(id)}">💬 Chat</button></div>`).join(''):'<div class="panel empty">अभी कोई चालू Plan नहीं।</div>'}</div>`;
}
async function payAct(id){
  const p=(team.pays||[]).find(x=>x.id===id);if(!p)return;
  const kind=p.kind||'plan';
  if(kind==='plan'){
    const P=plans().find(x=>x.n===p.plan),days=+(P?.days||p.days||30);
    if(!confirm(`${p.name||'छात्र'} का "${p.plan}" (${days} दिन) चालू करें?\nUTR ${p.utr} · ${rupee(p.amt)}`))return;
    const cur=(team.subs||{})[id],from=subActive(cur)?cur.until:Date.now();
    const s={plan:p.plan,amt:p.amt,utr:p.utr,name:p.name||'',until:from+days*86400000,updated:Date.now(),by:uid};
    try{await withTimeout(db.doc('subs/'+id).set(s));await withTimeout(db.doc('payreq/'+id).del());team.subs[id]=s;team.pays=team.pays.filter(x=>x.id!==id);toast('Plan चालू ✓');drawSubs()}
    catch(e){toast('नहीं हो सका, फिर कोशिश करें')}
    return;
  }
  if(kind==='topup'){
    if(!confirm(`${p.name||'छात्र'} के Wallet में ${rupee(p.amt)} जोड़ें?\nUTR ${p.utr}`))return;
    try{
      await withTimeout(db.doc('wallet/'+id).set({bal:db.inc(+p.amt||0),updated:Date.now()},true));
      await pushMsg(id,'t',`💰 ${rupee(p.amt)} आपके Wallet में जुड़ गए, धन्यवाद! अब आप Live Chat / Video Call शुरू कर सकते हैं।`);
      await withTimeout(db.doc('payreq/'+id).del());team.pays=team.pays.filter(x=>x.id!==id);toast('Wallet में जुड़ गया ✓');drawSubs();
    }catch(e){toast('नहीं हो सका, फिर कोशिश करें')}
    return;
  }
  if(!confirm(`${p.name||'छात्र'} का ${KINDN[kind]} चालू करें?\nUTR ${p.utr} · ${rupee(p.amt)}`))return;
  try{
    await withTimeout(db.doc('chats/'+id).set({open:true,sessKind:'paid',sessAt:Date.now(),cat:p.cat||'',topic:p.topic||'',...(p.name?{name:p.name}:{})},true));
    let msg=`✅ ${rupee(p.amt)} का payment मिल गया, धन्यवाद! आपका ${kind==='video'?'Video Call':'Chat'} सेशन चालू है।`;
    if(kind==='video'){const link=await sendVcLink(id);msg+=`\n📹 Video Call link: ${link}\nटीम आपको समय बताएगी, उसी समय इस link पर जुड़ें।`}
    await pushMsg(id,'t',msg);
    await withTimeout(db.doc('payreq/'+id).del());
    team.pays=team.pays.filter(x=>x.id!==id);toast('सेशन चालू ✓ छात्र को संदेश चला गया');drawSubs();
  }catch(e){toast('नहीं हो सका, फिर कोशिश करें')}
}
async function payRej(id){
  if(!confirm('यह payment reject करें? छात्र को "verify नहीं हुआ" दिखेगा।'))return;
  try{await withTimeout(db.doc('payreq/'+id).set({status:'rejected'},true));team.pays=team.pays.filter(x=>x.id!==id);toast('Reject किया');drawSubs()}catch(e){toast('नहीं हो सका')}
}

/* टीम: सेटिंग्स (Call नंबर, WhatsApp, UPI, दाम, Plans) */
function drawSettings(){
  const B=$('#tbody');if(!B)return;
  const pl=plans().map(p=>[p.n,p.price,p.days,(p.pts||[]).join('; ')].join(' | ')).join('\n');
  B.innerHTML=`<div class="panel" style="margin-top:12px"><h3>⚙️ सेटिंग्स</h3><p class="note">ये जानकारी छात्रों को Chat और दाम वाले पेज पर दिखती है।</p>
  <div class="form" style="margin-top:12px">
   <div><label class="f" for="s-ph">📞 Call के लिए नंबर</label><input class="in" id="s-ph" inputmode="numeric" maxlength="10" value="${esc(site.phone)}"></div>
   <div><label class="f" for="s-wa">WhatsApp नंबर</label><input class="in" id="s-wa" inputmode="numeric" maxlength="10" value="${esc(site.wa)}"></div>
   <div><label class="f" for="s-upi">UPI ID <small>(payment के लिए)</small></label><input class="in" id="s-upi" maxlength="60" placeholder="pathora@okaxis" value="${esc(site.upi)}"></div>
   <div><label class="f" for="s-upn">UPI पर दिखने वाला नाम</label><input class="in" id="s-upn" maxlength="60" value="${esc(site.upiName)}"></div>
   <div class="full"><label class="f">⏱ Live का दाम (₹ प्रति मिनट, Wallet से कटता है)</label>
    <div class="prices">${CATS.map(([k,i,t])=>`<div><b>${i} ${t}</b><label>⏱ Chat <input class="in" id="rt-${k}-chat" inputmode="numeric" maxlength="5" value="${rate(k,'chat')}"></label><label>📹 Video <input class="in" id="rt-${k}-video" inputmode="numeric" maxlength="5" value="${rate(k,'video')}"></label></div>`).join('')}</div></div>
   <div class="full"><label class="f">📦 पूरे सेशन का दाम (₹) <small>(पहली Chat हमेशा मुफ़्त)</small></label>
    <div class="prices">${CATS.map(([k,i,t])=>`<div><b>${i} ${t}</b><label>💬 Chat <input class="in" id="pr-${k}-chat" inputmode="numeric" maxlength="6" value="${price(k,'chat')}"></label><label>📹 Video <input class="in" id="pr-${k}-video" inputmode="numeric" maxlength="6" value="${price(k,'video')}"></label></div>`).join('')}</div></div>
   <div class="full"><label class="f" for="s-pl">💳 लंबे समय के Plans <small>(ज़रूरी नहीं। हर लाइन: नाम | दाम | दिन | फ़ायदे, ; से अलग)</small></label>
   <textarea class="in" id="s-pl" maxlength="3000" style="min-height:90px" placeholder="Monthly | 499 | 30 | जितनी चाहें Chat; 1 Video Call">${esc(pl)}</textarea>
   <p class="note" style="margin-top:6px">Plan वाले छात्र Plan के दिनों में बिना अलग payment के Chat सेशन शुरू कर सकते हैं। ख़ाली छोड़ें तो सिर्फ़ प्रति-सेशन दाम दिखेंगे।</p></div>
  </div><div class="err" id="s-err" style="margin-top:10px"></div><button class="btn y" data-sset>सेव करें</button></div>`;
}
async function saveSettings(btn){
  const v=id=>$('#'+id).value.trim(),err=t=>{$('#s-err').textContent=t};
  const ph=v('s-ph').replace(/\D/g,''),wa=v('s-wa').replace(/\D/g,''),upi=v('s-upi');
  if(ph&&!/^[6-9]\d{9}$/.test(ph))return err('Call नंबर 10 अंकों का होना चाहिए।');
  if(wa&&!/^[6-9]\d{9}$/.test(wa))return err('WhatsApp नंबर 10 अंकों का होना चाहिए।');
  if(upi&&!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upi))return err('UPI ID सही नहीं लगती (जैसे name@okaxis)।');
  const prices={};
  for(const [k] of CATS){prices[k]={};for(const x of ['chat','video']){const s=v(`pr-${k}-${x}`);if(!/^\d{1,6}$/.test(s)||+s<1)return err('सभी दाम 1 या उससे ज़्यादा रुपये के अंकों में लिखें।');prices[k][x]=+s}}
  const rates={};
  for(const [k] of CATS){rates[k]={};for(const x of ['chat','video']){const s=v(`rt-${k}-${x}`);if(!/^\d{1,5}$/.test(s)||+s<1)return err('प्रति मिनट के सभी दाम 1 या उससे ज़्यादा रुपये के अंकों में लिखें।');rates[k][x]=+s}}
  const P=[];
  for(const l of lines(v('s-pl'))){
    const a=l.split('|').map(x=>x.trim()),pr=+String(a[1]||'').replace(/\D/g,''),days=+String(a[2]||'').replace(/\D/g,'');
    if(!a[0]||!pr||!days)return err('यह Plan लाइन सही नहीं: "'+l+'" (नाम | दाम | दिन | फ़ायदे)');
    P.push({n:a[0].slice(0,60),price:pr,days,pts:a.slice(3).join('|').split(';').map(x=>x.trim()).filter(Boolean).slice(0,10)});
  }
  if(new Set(P.map(p=>p.n)).size!==P.length)return err('दो Plans का नाम एक जैसा नहीं हो सकता।');
  btn.disabled=true;
  try{await withTimeout(db.doc('site/settings').set({phone:ph,wa,upi,upiName:v('s-upn'),prices,rates,plans:P.slice(0,6),updated:Date.now()}));toast('सेव हो गया ✓')}catch(e){err('सेव नहीं हो सका।')}
  btn.disabled=false;
}

/* ---------- टीम डैशबोर्ड के tabs ---------- */
const TT=[['enq','📋 Enquiry'],['chat','💬 Chat'],['cons','👩‍🏫 Consultants'],['subs','💳 Payments'],['set','⚙️ सेटिंग्स']];
function teamBody(){
  const B=$('#tbody');if(!B||!teamOpen())return;
  $$('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===team.tab));
  startInbox();drawUnread();
  if(!team.subs)db.collection('subs').get().then(q=>{team.subs=Object.fromEntries(q.docs.map(d=>[d.id,d.data()]))}).catch(()=>{});
  if(team.tab==='enq'){
    B.innerHTML=`<div class="acts2" style="margin-top:12px"><input class="in" id="tq" placeholder="नाम, ID, नंबर या शहर से खोजें" style="max-width:360px" value="${esc(team.q)}"><button class="btn s d" data-reload>↻ ताज़ा करें</button></div>
    <div class="stats" id="tstats"></div><div class="list" id="tlist"><p>लोड हो रहा है…</p></div>`;
    loadTeam(false);
  }else{
    if(!team.rows)loadTeam(false);
    if(team.tab==='chat')team.cid?drawConv():drawInbox();
    else if(team.tab==='cons')drawConsAdmin();
    else if(team.tab==='subs')drawSubs();
    else drawSettings();
  }
}

/* ---------- events ---------- */
document.addEventListener('click',ev=>{
  const t=ev.target;
  if(t.id==='ed'){closeEd();return}
  if(t.closest('[data-login]')){login();return}
  if(t.closest('[data-logout]')){logout();return}
  const b=t.closest('[data-svc],[data-pick],[data-int],[data-print],[data-reload],[data-f],[data-open],[data-close],[data-save]');if(!b)return;
  if(b.dataset.svc){form.svc=b.dataset.svc;location.hash='enquiry';return}
  if(b.dataset.pick){form.svc=b.dataset.pick;$$('[data-pick]').forEach(o=>o.classList.toggle('on',o===b));return}
  if(b.dataset.int){const c=b.dataset.int,i=form.ints.indexOf(c);i<0?form.ints.push(c):form.ints.splice(i,1);b.classList.toggle('on',i<0);return}
  if(b.hasAttribute('data-print')){window.print();return}
  if(b.hasAttribute('data-reload')){$('#tlist').innerHTML='<p>लोड हो रहा है…</p>';loadTeam(true);return}
  if(b.dataset.f){team.filter=b.dataset.f;drawTeam();return}
  if(b.dataset.open){openEd(b.dataset.open);return}
  if(b.hasAttribute('data-close')){closeEd();return}
  if(b.hasAttribute('data-save')){saveEd(b);return}
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-lreq],[data-lcancel],[data-lend],[data-tlend],[data-tlive],[data-topup],[data-gcat],[data-gtopic],[data-gkind],[data-gfree],[data-gplan],[data-pcat],[data-sclose],[data-sopen],[data-svc2],[data-unpref],[data-jitsi],[data-tchat],[data-tab],[data-conv],[data-convback],[data-cf],[data-cenq],[data-cchat],[data-cedit],[data-cfield],[data-csave],[data-cdel],[data-plan],[data-copy],[data-pact],[data-prej],[data-subsre],[data-sset],[data-notify],[data-quick]');if(!b)return;
  const d=b.dataset;
  if('lreq' in d){reqLive(d.lreq);return}
  if('lcancel' in d){cancelReq();return}
  if('lend' in d){if(confirm('Live ख़त्म करें?'))endLive();return}
  if('tlend' in d){teamEndLive();return}
  if('tlive' in d){teamStartLive(d.tlive);return}
  if('topup' in d){planSel=-1;pickTopup(+d.topup);return}
  if('gcat' in d){chat.sel.cat=d.gcat;drawGate();return}
  if('gtopic' in d){chat.sel.topic=d.gtopic;drawGate();return}
  if('gkind' in d){chat.sel.kind=d.gkind;drawGate();const p=$('#cgate');p&&p.scrollIntoView({behavior:'smooth',block:'start'});return}
  if('gfree' in d){startSess('free');return}
  if('gplan' in d){startSess('plan');return}
  if('pcat' in d){chat.sel.cat=d.pcat;if(d.pkind)chat.sel.kind=d.pkind;location.hash='chat';return}
  if('sclose' in d){setSess(false);return}
  if('sopen' in d){setSess(true);return}
  if('svc2' in d){const id=team.cid;if(!id||!confirm('नया Jitsi Video Call link बनाकर छात्र को Chat में भेजें?'))return;sendVcLink(id).then(l=>pushMsg(id,'t','📹 आपकी Video Call का link: '+l+'\nतय समय पर इस link पर जुड़ें।')).then(()=>toast('Link भेज दिया ✓'),()=>toast('नहीं हो सका'));return}
  if('unpref' in d){form.pref=null;b.closest('.note').innerHTML='किसी ख़ास Consultant से बात करनी है? <a href="#consultants">Consultants खोजें →</a>';return}
  if('jitsi' in d){$('#e-meet').value=jitsiLink(d.jitsi);toast('Link बन गया, अब सेव करें');return}
  if('tchat' in d){openConv(d.tchat);return}
  if('tab' in d){team.tab=d.tab;if(d.tab!=='chat'){team.cid=null;stopConv()}teamBody();return}
  if('conv' in d){openConv(d.conv);return}
  if('convback' in d){team.cid=null;stopConv();teamBody();return}
  if('cf' in d){conQ.f=d.cf;drawCons();return}
  if('cenq' in d||'cchat' in d){const c=(cons||[]).find(x=>x.id===(d.cenq||d.cchat));if(!c)return;
    if('cenq' in d){form.pref={id:c.id,name:c.name};const f=c.fields||[];form.svc=f.includes('life')?'life':f.includes('abroad')?'education':'career';location.hash='enquiry'}
    else{chat.draft='नमस्ते, मैं '+c.name+' से बात करना चाहता/चाहती हूँ। ';location.hash='chat'}return}
  if('cedit' in d){openConsEd(d.cedit);return}
  if('cfield' in d){const k=d.cfield,i=cEdit.fields.indexOf(k);i<0?cEdit.fields.push(k):cEdit.fields.splice(i,1);b.classList.toggle('on',i<0);return}
  if('csave' in d){saveCons(b);return}
  if('cdel' in d){delCons();return}
  if('plan' in d){planSel=+d.plan;chat.sel.kind='';render(true);const p=$('#paybox');p&&p.scrollIntoView({behavior:'smooth',block:'start'});return}
  if('copy' in d){navigator.clipboard?.writeText(d.copy).then(()=>toast('Copy हो गया ✓'),()=>toast(d.copy));return}
  if('pact' in d){payAct(d.pact);return}
  if('prej' in d){payRej(d.prej);return}
  if('subsre' in d){drawSubs(true);return}
  if('sset' in d){saveSettings(b);return}
  if('notify' in d){askNotify();return}
  if('quick' in d){quickMsg(d.quick);return}
});
document.addEventListener('change',ev=>{if(ev.target.id==='f-u18')$('#pbox').hidden=!ev.target.checked});
document.addEventListener('input',ev=>{if(ev.target.id==='cq'){conQ.q=ev.target.value;drawCons()}if(ev.target.id==='cin'){const t=ev.target;t.style.height='';t.style.height=Math.min(t.scrollHeight,140)+'px'}if(ev.target.id==='tq'){team.q=ev.target.value;drawTeam()}if(ev.target.id==='f-ph')ev.target.value=ev.target.value.replace(/\D/g,'').slice(0,10)});
document.addEventListener('submit',ev=>{if(ev.target.id==='fm'){ev.preventDefault();submitForm()}if(ev.target.id==='pinf'){ev.preventDefault();submitPin()}if(ev.target.id==='cinf'){ev.preventDefault();sendChat()}if(ev.target.id==='payf'){ev.preventDefault();submitPay()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#ed').classList.contains('on'))closeEd();if(ev.target.id==='cin'&&ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&!matchMedia('(pointer:coarse)').matches){ev.preventDefault();sendChat()}});
render();

/* ---------- PWA ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
let deferred=null;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone)$('#inst').hidden=false});
$('#inst').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('#inst').hidden=true});
addEventListener('appinstalled',()=>{$('#inst').hidden=true;toast('Pathora इंस्टॉल हो गया ✓')});
