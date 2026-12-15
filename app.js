import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc as fdoc, collection as fcol, getDoc, getDocs, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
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

let db=null,uid=null,me=null,isTeam=false,ready=false;
let mine={enq:undefined,rep:undefined},subbed=[];
let team={rows:null,err:null,filter:'all',q:''};
let form={svc:'career',ints:[]};
const configured=!!(firebaseConfig&&firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith('YOUR_'));
let auth=null;

/* Firestore को छोटे wrapper में रखा है ताकि बाक़ी कोड सरल रहे */
function wrap(s){return {id:s.id,exists:s.exists(),data:()=>s.data()}}
function makeDb(fs){return {
  doc:p=>{const r=fdoc(fs,p);return {get:async()=>wrap(await getDoc(r)),set:v=>setDoc(r,v),onSnapshot:(f,e)=>onSnapshot(r,s=>f(wrap(s)),e)}},
  collection:p=>({get:async()=>{const q=await getDocs(fcol(fs,p));return {docs:q.docs.map(wrap)}}})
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
  onAuthStateChanged(auth,async u=>{
    subbed.forEach(f=>f());subbed=[];mine={enq:undefined,rep:undefined};team.rows=null;
    me=u;uid=u?u.uid:null;isTeam=false;
    if(u){try{isTeam=(await db.doc('admins/'+u.uid).get()).exists}catch(e){} subMine()}
    ready=true;render();
  });
}else{ready=true}

function subMine(){
  const upd=()=>{if(['my','enquiry'].includes(route()))render()};
  subbed.push(db.doc('enquiries/'+uid).onSnapshot(s=>{mine.enq=s.exists?s.data():null;upd()},()=>{mine.enq=null;upd()}));
  subbed.push(db.doc('reports/'+uid).onSnapshot(s=>{mine.rep=s.exists?s.data():null;upd()},()=>{mine.rep=null;upd()}));
}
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
  const items=[['','होम'],['services','सेवाएँ'],['journey','कैसे काम करता है'],['my','मेरी Request']];
  if(isTeam)items.push(['team','टीम डैशबोर्ड']);
  $('#nav').innerHTML=items.map(([h,t])=>`<a href="#${h}" class="${r===h?'on':''}">${t}</a>`).join('')+`<a href="#enquiry" class="cta ${r==='enquiry'?'on':''}">Enquiry करें</a>`+(me?`<span class="who"><button data-logout title="${esc(me.email||'')}">Logout</button></span>`:(configured?`<button class="lg" data-login>Login</button>`:''));
}
function render(){
  const r=route();nav();
  closeEd();
  const v={enquiry:vEnquiry,my:vMy,team:vTeam}[r];
  if(v){$('#app').innerHTML=v();window.scrollTo(0,0);if(r==='team'&&teamOpen())loadTeam(false);if($('#pin1'))$('#pin1').focus();return}
  $('#app').innerHTML=vHome();
  if(r==='services'||r==='journey'){const el=document.getElementById('s-'+r);el&&el.scrollIntoView()}else window.scrollTo(0,0);
}
addEventListener('hashchange',render);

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
    mine.enq=d;form={svc:'career',ints:[]};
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
   ${r.message?`<div class="msg"><b>Pathora टीम का संदेश:</b>\n${esc(r.message)}</div>`:''}
   ${filesHtml(r.files)}
   ${st==='new'?`<p class="note" style="margin-top:16px">आपकी Enquiry टीम तक पहुँच गई है। जल्द ही आपसे संपर्क किया जाएगा।</p>`:''}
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
function lockTeam(){unlockedAt=0;team.rows=null}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(unlockedAt&&!teamOpen()){lockTeam();if(route()==='team')render()}});

function vTeam(){
  const head=`<div class="pg"><div class="wrap"><h2>टीम डैशबोर्ड</h2><p class="lead">सभी Enquiry यहाँ दिखती हैं। किसी पर क्लिक करके स्टेटस, सेशन और रिपोर्ट भरें।</p>`;
  if(!ready)return head+`<p>लोड हो रहा है…</p></div></div>`;
  if(!uid&&configured)return head+loginBox('टीम डैशबोर्ड के लिए Login करें।')+`</div></div>`;
  if(!isTeam||!db)return head+`<div class="panel empty">यह हिस्सा सिर्फ़ Pathora टीम के लिए है।</div></div></div>`;
  if(!teamOpen())return vPin(head);
  return head+`<div style="display:flex;gap:10px;flex-wrap:wrap"><input class="in" id="tq" placeholder="नाम, ID, नंबर या शहर से खोजें" style="max-width:360px" value="${esc(team.q)}"><button class="btn s d" data-reload>↻ ताज़ा करें</button></div>
  <div class="stats" id="tstats"></div><div class="list" id="tlist"><p>लोड हो रहा है…</p></div></div></div>`;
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
  if(route()==='team')drawTeam();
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
  $('#edp').innerHTML=`<div class="edh"><div><div class="rid" style="font-size:20px">${esc(e.rid)}</div><h3 style="margin-top:10px">${esc(e.name)}</h3></div><button class="x" data-close aria-label="बंद करें">×</button></div>
  <dl class="kv"><dt>सेवा</dt><dd>${esc(SVCN[e.svc]||e.svc)}</dd><dt>कक्षा</dt><dd>${esc(e.cls)}</dd><dt>रुचि</dt><dd>${esc((e.ints||[]).join(', ')||'—')}</dd>
  <dt>Mobile</dt><dd>${esc(e.phone)} <a class="btn s y" style="margin-left:6px;padding:3px 10px" href="https://wa.me/91${esc(e.phone)}" target="_blank" rel="noopener">WhatsApp</a></dd>
  <dt>शहर</dt><dd>${esc(e.city||'—')}</dd><dt>पसंद</dt><dd>${esc(MODE[e.mode]||'—')}</dd>
  ${e.u18?`<dt>अभिभावक</dt><dd>${esc(e.parent)} (सहमति दी गई)</dd>`:''}<dt>भेजी गई</dt><dd>${fmtD(e.created)}</dd></dl>
  <div class="msg" style="background:var(--soft)"><b>छात्र को क्या जानकारी चाहिए:</b>\n${esc(e.need)}</div>
  <hr>
  <div class="form">
   <div><label class="f" for="e-st">स्टेटस</label><select class="in" id="e-st">${ST.map(([k,t])=>`<option value="${k}" ${r.status===k?'selected':''}>${t}</option>`).join('')}</select></div>
   <div><label class="f" for="e-mt">मार्गदर्शक का नाम</label><input class="in" id="e-mt" maxlength="80" value="${esc(r.mentor)}"></div>
   <div><label class="f" for="e-dt">सेशन की तारीख़ और समय</label><input class="in" id="e-dt" type="datetime-local" value="${esc(dtv)}"></div>
   <div><label class="f" for="e-md">सेशन का तरीका</label><select class="in" id="e-md">${Object.entries(MODE).map(([k,t])=>`<option value="${k}" ${(r.sessionMode||e.mode)===k?'selected':''}>${t}</option>`).join('')}</select></div>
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
  const flRaw=lines(v('e-fl')),files=parseFiles(v('e-fl'));
  if(flRaw.length!==files.length){$('#e-err').textContent='कुछ फ़ाइल links सही नहीं हैं: हर link https:// से शुरू होना चाहिए (नाम | link)।';return}
  const r={rid:x.e.rid,status:st,files,mentor:v('e-mt'),sessionAt:v('e-dt'),sessionMode:v('e-md'),message:v('e-msg'),report:rep,updated:Date.now(),reportAt:st==='report'?(x.r.reportAt||Date.now()):null};
  btn.disabled=true;btn.textContent='सेव हो रहा है…';
  try{
    await withTimeout(db.doc('reports/'+edId).set(r));
    const nt=v('e-nt');await withTimeout(db.doc('notes/'+edId).set({text:nt,updated:Date.now()}));
    x.r=r;closeEd();drawTeam();toast('सेव हो गया ✓');
  }catch(e){btn.disabled=false;btn.textContent='सेव करें';$('#e-err').textContent='सेव नहीं हो सका। फिर कोशिश करें।'}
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
document.addEventListener('change',ev=>{if(ev.target.id==='f-u18')$('#pbox').hidden=!ev.target.checked});
document.addEventListener('input',ev=>{if(ev.target.id==='tq'){team.q=ev.target.value;drawTeam()}if(ev.target.id==='f-ph')ev.target.value=ev.target.value.replace(/\D/g,'').slice(0,10)});
document.addEventListener('submit',ev=>{if(ev.target.id==='fm'){ev.preventDefault();submitForm()}if(ev.target.id==='pinf'){ev.preventDefault();submitPin()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#ed').classList.contains('on'))closeEd()});
render();

/* ---------- PWA ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
let deferred=null;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone)$('#inst').hidden=false});
$('#inst').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('#inst').hidden=true});
addEventListener('appinstalled',()=>{$('#inst').hidden=true;toast('Pathora इंस्टॉल हो गया ✓')});
