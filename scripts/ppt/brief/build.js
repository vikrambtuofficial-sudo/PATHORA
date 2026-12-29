#!/usr/bin/env node
/* ऐप की PPT लाइब्रेरी की PDF: हर विषय पर 3 पेज हिंदी, फिर वही 3 पेज English (तुलना, आँकड़े, चार्ट, checklist, parents के सवाल, timeline)।
   चलाना: node scripts/ppt/brief/build.js [id ...]   FONTS=<@fontsource/poppins/files>, OUT=<फ़ोल्डर> (न दें तो ppt/)
   जानकारी: data-hi.json, data-en.json (extract.py से), advice.txt, groups.txt, panels.txt, adv/*.txt */
const fs=require('fs'),path=require('path'),H=__dirname,ROOT=path.resolve(H,'../../..');
const css=require('./style.js');
const rd=f=>fs.readFileSync(H+'/'+f,'utf8').split('\n').filter(l=>l.trim()&&!l.startsWith('//'));
const bi=s=>{const a=s.trim().split('~');return a.length>1?[a[0].trim(),a[1].trim()]:[a[0].trim(),a[0].trim()]};
const D=[JSON.parse(fs.readFileSync(H+'/data-hi.json')),JSON.parse(fs.readFileSync(H+'/data-en.json'))];
const ADV={};for(const l of rd('advice.txt')){const [i,h,e]=l.split('|');ADV[i]=[h,e]}
const PAN={};{let p;for(const l of rd('panels.txt')){const k=l[0],c=l.slice(2).split('|');
  if(k==='P'){const m=c[0].match(/^(\S+)\s+(.*)$/);p=PAN[m[1]]={t:bi(m[2]),u:bi(c[1]),r:[]}}else if(k==='-')p.r.push([bi(c[0]),+c[1],bi(c[2])]);else if(k==='!')p.n=bi(c.join('|'));else p.s=bi(c.join('|'))}}
const GR={};{let g;for(const l of rd('groups.txt')){const k=l[0],c=l.slice(2).split('|').map(bi);
  if(k==='G')g=GR[c[0][0]]={p:c[1][0].split(' '),st:[c[2],c[3]],L:[],C:[],Q:[]};else if(k==='Y')g.Y=c[0];else g[k].push(c)}}
// adv/*.txt: हर विषय का अपना हिस्सा (L = पद-वेतन / प्लान / आँकड़े / पैसे, Q = पेरेंट्स के 2 सवाल, X = सबसे बड़ी ग़लती)
const OWN={};for(const f of fs.readdirSync(H+'/adv').sort()){let o;for(const l of rd('adv/'+f)){const k=l[0],c=l.slice(2).split('|').map(x=>x.trim());
  if(k==='#')o=OWN[c[0]]={Q:[]};else if(k==='L'){o.k=c[0];o.L=c.slice(1).map(x=>{const a=x.split('~');return [a[0],a[1]||a[0]].map(y=>{const z=y.indexOf('=');return [y.slice(0,z).trim(),y.slice(z+1).trim()]})})}
  else if(k==='Q')o.Q.push(c.map(bi));else if(k==='X')o.X=bi(c.join('|'))}}
const W=s=>new Set(s.split(' '));
const TECH=W('software-eng data-analyst cyber web-developer app-developer cloud-devops uiux digital-marketing ai-courses ai-jobs gaming-career robotics-drone new-courses'),
 CRE=W('graphic-design fashion interior youtuber actor-film musician photographer writer-translator radio-anchor event-manager animation-vfx journalism'),
 TRADE=W('electrician mechanic beautician gym-trainer driver mobile-repair plumber-ac tailoring chef ev-solar iti-poly iti-trades apprenticeship after-12-short'),
 FARM=W('dairy modern-farming goat-farming mushroom organic-farming beekeeping poultry-fish farmer-schemes'),
 MIND=W('exam-stress confidence lonely comparison anger breakup love-family addiction-game betting-debt hostel-life sleep-health failure-comeback parents parents-guide after-marriage girls-study'),
 OTHER={'jee-fail':'eng','neet-fail':'med','govt-fail':'job','drop-year':'prep','money-problem':'col','money-study':'col','decide-career':'start','plan-b':'job','govt-private':'job','age-over':'job','job-study':'job','interview-tips':'work','group-discussion':'work','first-savings':'work','cyber-safety':'work','low-marks':'start','typing':'job','agriculture-course':'col','tally-accounts':'col','computer-course':'col','lateral-entry':'eng','bca-btech':'eng','capf-ac':'def','fire-safety':'def','current-affairs':'prep','bpharm-vs-nursing':'med','psu-jobs':'eng','ese':'eng','gate':'eng','lawyer-judge':'prof','stock-market':'prof'};
const group=d=>OTHER[d.id]||(TECH.has(d.id)?'tech':CRE.has(d.id)?'cre':TRADE.has(d.id)?'trade':FARM.has(d.id)?'farm':MIND.has(d.id)?'mind':{start:'start',col:'col',job:'job',psc:'psc',def:'def',eng:'eng',med:'med',new:'tech',car:'prof',work:'work',biz:'biz',life:'prep'}[d.c]);
const PANX={'education-loan':['emi','emp','ug'],'money-study':['emi','emp','ug'],'sleep-health':['day','hours'],'rbi-gradeb':['posts','pay']};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const EXTRA={psc:['pay','habit','hours'],def:['posts','habit','hours'],job:['habit','unemp','emp'],mind:['habit','hours'],farm:['mudra'],biz:['habit','emp'],prep:['emp','unemp'],med:['habit','emp','hours'],eng:['habit','hours','unemp']};
const num=v=>Number.isInteger(+v)?(+v).toLocaleString('en-IN'):String(+v);
const T={gd:['करियर गाइड','Career guide'],adv:['विशेषज्ञ की सलाह','Expert advice'],les:['सीख','Lesson'],chk:['पक्का करने की 5-पॉइंट चेकलिस्ट','5-point checklist before you decide'],ch:[['जाँचें','कहाँ देखें','क्यों ज़रूरी'],['Check','Where to look','Why it matters']],qa:['पेरेंट्स के सवाल, हमारे जवाब','Parents ask, we answer'],q:['प्रश्न','Question'],a:['उत्तर','Answer'],way:['कहाँ से रास्ता मिलेगा','Where to find your way'],src:['स्रोत','Source'],pg:['पेज','Page'],ft:['ConsultBaat करियर मार्गदर्शन · दिसंबर 2026 · फ़ॉर्म भरने से पहले आधिकारिक सूचना ज़रूर देखें','ConsultBaat career guidance · December 2026 · Always check the official notice before applying'],p2:['विकल्प, रास्ते और आँकड़े','options, routes and data'],p3:['पेरेंट्स के सवाल और चेकलिस्ट','parents\u2019 questions and checklist']};
const OT={c:['कितनी कमाई, कौन-सा पद','Posts and pay'],p:['पक्का प्लान: कब क्या करें','Action plan: what to do when'],n:['ज़रूरी आँकड़े, एक नज़र में','Key numbers at a glance'],m:['पैसे का पूरा हिसाब','The money, worked out']},
 ON={c:['निजी नौकरी और अपने काम की कमाई मोटा अनुमान है, शहर और हुनर से बदलती है। "मूल" = मूल वेतन, भत्ते अलग।','Private and self-employed income is a rough estimate and varies by city and skill. "Basic" = basic pay, allowances extra.'],m:['रक़म मोटा अनुमान है; फ़ॉर्म या पैसा भरने से पहले ताज़ा दर ज़रूर पूछें।','Amounts are rough estimates; confirm the current rate before you apply or pay.'],n:['संख्याएँ लगभग हैं और हर साल बदलती हैं।','Figures are approximate and change every year.'],p:null},
 XT=['सबसे बड़ी ग़लती','The biggest mistake'];
const own4=(o,l)=>`<section>${h2(OT[o.k][l])}${o.k==='p'?`<div class="tl plan">${o.L.map(r=>`<div><b>${esc(r[l][0])}</b><span>${esc(r[l][1])}</span></div>`).join('<i>➜</i>')}</div>`:`<div class="own">${o.L.map(r=>`<div><span>${esc(r[l][0])}</span><b class="${r[l][1].length>24?'sm':''}">${esc(r[l][1])}</b></div>`).join('')}</div>`}${ON[o.k]?`<p class="src">${esc(ON[o.k][l])}</p>`:''}</section>`;
const bars=(rows,cl='')=>{const M=Math.max(...rows.map(r=>r[1]));return `<div class="bars ${cl}">${rows.map((r,i)=>`<span class="bl">${esc(r[0])}</span><span class="bt"><i class="b${i%4}" style="width:${Math.max(1.5,r[1]/M*100)}%"></i></span><b>${esc(r[2])}</b>`).join('')}</div>`};
const tbl=(h,rows)=>`<table><thead><tr>${h.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const h2=t=>`<h2>${esc(t)}</h2>`;
const chart=(t,rows,note,l,src)=>`<section>${h2(t)}<div class="duo">${bars(rows)}${note?`<div class="les"><b>${T.les[l]}:</b> ${esc(note)}</div>`:''}</div>${src?`<p class="src">${T.src[l]}: ${esc(src)}</p>`:''}</section>`;
const panel=(id,l)=>{const p=PAN[id];return chart(p.t[l],p.r.map(r=>[r[0][l],r[1],r[2][l]]),p.n[l],l,p.s[l])};
const steps=(q)=>`<section>${h2(q.t)}<div class="tl">${q.rows.map(r=>`<div><b>${esc(r[0])}</b>${r[1]?`<span>${esc(r[1])}</span>`:''}</div>`).join('<i>➜</i>')}</div></section>`;
const boxes=(rows)=>`<div class="boxes n${rows.length}">${rows.map(r=>`<div class="box"><b>${esc(r[0])}</b><ul>${r.slice(1).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
const sect=(q,l)=>q.k==='t'?`<section>${h2(q.t)}${tbl(q.rows[0],q.rows.slice(1))}${q.note?`<div class="yel">${esc(q.note)}</div>`:''}</section>`
 :q.k==='c'?chart(q.t+(q.unit?` (${q.unit})`:''),q.rows.map(r=>[r[0],+r[1],num(r[1])]),q.note,l)
 :q.k==='s'?steps(q):q.k==='v'&&q.rows.some(r=>r.length>2)?`<section>${h2(q.t)}${boxes(q.rows)}</section>`
 :`<section>${h2(q.t)}<div class="cards">${q.rows.map(r=>`<div class="card"><b>${esc(r[0])}</b><span>${esc(r.slice(1).join(' · '))}</span></div>`).join('')}</div></section>`;
// विषय की अपनी table में अंक / सवाल / समय हो तो उसी का चार्ट (हिसाब English table से, नाम दोनों भाषा से)
function derive(eq){
  if(!eq||eq.k!=='t')return null;const h=eq.rows[0],R=eq.rows.slice(1),idx=R.map((r,i)=>i).filter(i=>!/^total/i.test(R[i][0]));if(idx.length<3)return null;
  const yr=s=>{const m=String(s).match(/^(?:about )?(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*(years?|months?|weeks?)\+?/i);if(!m)return null;return ((+m[1])+(+(m[2]||m[1])))/2/(/^y/i.test(m[3])?1:/^m/i.test(m[3])?12:52)};
  const pick=(re,f)=>{const c=h.findIndex((x,i)=>i&&re.test(x));if(c<1)return null;const v=idx.map(i=>f(R[i][c]));return v.every(x=>x>0)&&new Set(v).size>1&&new Set(idx.map(i=>R[i][0])).size===idx.length?{c,idx,v}:null};
  const n=s=>{const m=String(s).replace(/,/g,'').match(/^(\d+(?:\.\d+)?)(?:\s*[×x]\s*(\d+))?$/);return m?(+m[1])*(+(m[2]||1)):null};
  return pick(/^(marks|questions)$/i,n)||pick(/^(time|duration|course length|how long)$/i,yr);
}
function pages(i,l){
  const d=D[l][i],o=OWN[d.id],e=D[1][i],g=GR[group(d)],px=PANX[d.id]||g.p,sl=d.sl.map((q,j)=>({...q,j}));
  let s=sl.filter(q=>q.k==='s').slice(-1)[0],rest=sl.filter(q=>q!==s);
  const main=rest.find(q=>q.k==='t')||rest.find(q=>q.k!=='c')||rest[0];rest=rest.filter(q=>q!==main);
  const own=rest.find(q=>q.k==='c');if(own)rest=rest.filter(q=>q!==own);
  const dv=derive(e.sl[main.j]);let c1,left=[...px];
  if(own)c1=sect(own,l);
  else if(dv){const hd=main.rows[0],rw=main.rows.slice(1);c1=chart((l?'In numbers: ':'आँकड़ों में: ')+hd[0]+(l?' and ':' और ')+hd[dv.c],dv.idx.map((k,z)=>[rw[k][0],dv.v[z],rw[k][dv.c]]),null,l)}
  else c1=panel(left.shift(),l);
  const pool=[...left.slice(rest.some(q=>q.k==='t'&&q.rows.length>5)?1:2),...(EXTRA[group(d)]||['hours','habit','emp','unemp','ug'])].filter((x,z,a)=>a.indexOf(x)===z&&!px.slice(0,px.length-left.length).includes(x)&&!left.slice(0,2).includes(x)&&(x!=='habit'||group(d)==='mind')&&(x!=='hours'||['mind','psc','job','prep','def'].includes(group(d))));
  const opt=x=>x?`<div class="opt">${panel(x,l)}</div>`:'';
  const st=[...d.n,[g.st[0][l],g.st[1][l]]],P=[];
  P.push(`<header class="big"><div><small>${T.gd[l]} · ${esc(d.tag)}</small><em>${T.pg[l]} 1/3</em></div><h1>${esc(d.t)}</h1><p>${esc(d.s)}</p></header><main>
   <div class="stats">${st.map(([a,b])=>`<div><b class="${a.length>9?'sm':''}">${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>
   <div class="adv"><b>${T.adv[l]}:</b> ${esc(ADV[d.id][l])}</div>${own4(o,l)}${sect(main,l)}${c1}${opt(pool[0])}
   <p class="src">${esc(d.src)}</p></main>`);
  P.push(`<header><span>${esc(d.t)}: ${T.p2[l]}</span><em>${T.pg[l]} 2/3</em></header><main>${rest.map(q=>sect(q,l)).join('')}<div class="yel">${esc(g.Y[l])}</div>
   <section>${h2(T.way[l])}${boxes(g.L.map(r=>r.map(c=>c[l])))}</section>${left.splice(0,rest.some(q=>q.k==='t'&&q.rows.length>5)?1:2).map(opt).join('')}</main>`);
  P.push(`<header><span>${esc(d.t)}: ${T.p3[l]}</span><em>${T.pg[l]} 3/3</em></header><main><section>${h2(T.qa[l])}${[...o.Q,...g.Q.slice(0,1)].map(r=>`<div class="qa"><b>${T.q[l]}: ${esc(r[0][l])}</b><p><b>${T.a[l]}:</b> ${esc(r[1][l])}</p></div>`).join('')}</section><div class="red"><b>${XT[l]}:</b> ${esc(o.X[l])}</div><section>${h2(T.chk[l])}${tbl(T.ch[l],g.C.map(r=>r.map(c=>c[l])))}</section>
   ${opt(pool[1])}${s?steps(s):opt(pool[2]||left[0])}</main>`);
  return P.map(p=>`<div class="page" lang="${l?'en':'hi'}">${p}<footer><span>${T.ft[l]}</span><b>ConsultBaat</b></footer></div>`);
}
module.exports={pages,OWN,own4,sect,steps,chart,D,esc,bars,tbl,h2,boxes,PAN,GR,bi,T,panel,FIT:css.FIT};
if(require.main===module)(async()=>{
  const {chromium}=require('playwright'),{execFileSync}=require('child_process'),os=require('os'),OUT=process.env.OUT||ROOT+'/ppt',want=process.argv.slice(2);
  const ids=D[0].map((d,i)=>i).filter(i=>!want.length||want.includes(D[0][i].id));for(const f of ['pdf','s'])fs.mkdirSync(OUT+'/'+f,{recursive:true});
  const b=await chromium.launch(),tmp=process.env.TMPS||fs.mkdtempSync(os.tmpdir()+'/pb-'),bad=[];let k=0;const t0=Date.now();
  const worker=async()=>{const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:1});
    await p.setContent(css.html(''));
    while(k<ids.length){const i=ids[k++],id=D[0][i].id;
      await p.evaluate(([h,t])=>{document.title=t;document.body.innerHTML=h},[pages(i,0).concat(pages(i,1)).join(''),'ConsultBaat: '+D[1][i].t]);await p.evaluate(()=>document.fonts.ready);
      const r=await p.evaluate(css.FIT);r.forEach((x,j)=>{if(x.over||x.fs<11.2)bad.push(id+' p'+(j+1)+' '+JSON.stringify(x))});
      await p.pdf({path:`${OUT}/pdf/${id}.pdf`,width:'794px',height:'1123px',printBackground:true});
      const E=await p.$$('.page');for(let j=0;j<6;j++)await E[j].screenshot({path:`${tmp}/${id}-${j<3?'h':'e'}${j%3+1}.png`});
    }};
  await Promise.all(Array.from({length:Math.min(4,os.cpus().length)},worker));await b.close();
  execFileSync('python3',[H+'/webp.py',tmp,OUT+'/s'],{stdio:'inherit'});fs.rmSync(tmp,{recursive:true});
  console.log(ids.length,'विषय',Math.round((Date.now()-t0)/1000)+'s','दिक़्क़त',bad.length);bad.slice(0,30).forEach(x=>console.log(x));
})();
