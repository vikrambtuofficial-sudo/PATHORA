// टेस्ट का हिसाब और expert के लिए रिपोर्ट। सवाल tests-data.js में हैं (scripts/tests से बनते हैं)
// जवाब एक string में रहते हैं: 'c' टेस्ट में a-d = कौन-सा विकल्प, 'r' टेस्ट में 0-3 = कभी नहीं … हमेशा
export const TCAT={path:['🧭',['After 10th, 12th, college','10वीं, 12वीं, कॉलेज के बाद']],exam:['🏛️',['Exams & govt jobs','परीक्षा और सरकारी नौकरी']],study:['📚',['Study problems','पढ़ाई की दिक़्क़त']],life:['🧘',['Life & mind','जीवन और मन']],rel:['💞',['Family & relationships','परिवार और रिश्ते']],work:['💼',['Job, freelance & business','नौकरी, freelance और बिज़नेस']]};
export const SCALE=[['Never','कभी नहीं'],['Sometimes','कभी-कभी'],['Often','अक्सर'],['Almost always','लगभग हमेशा']];
export const HELP=['If you feel unsafe or think of hurting yourself, please talk to someone now: Tele-MANAS 14416 (free, day and night), Childline 1098 (under 18), emergency 112.','अगर आप असुरक्षित हैं या ख़ुद को नुक़सान पहुँचाने का ख़याल आता है, तो अभी बात करें: Tele-MANAS 14416 (मुफ़्त, दिन-रात), Childline 1098 (18 से कम उम्र), आपातकाल 112।'];
export const okAns=(t,a)=>!!t&&typeof a==='string'&&(a.length===t.q.length||a.length===(t.k==='c'?6:8))&&(t.k==='c'?/^[a-d]+$/:/^[0-3]+$/).test(a);
// पुराने छोटे टेस्ट (6 / 8 सवाल) के नतीजे भी खुलें: नए सवाल हमेशा अंत में जुड़ते हैं
export const cut=(t,a)=>a.length<t.q.length?{...t,q:t.q.slice(0,a.length)}:t;
// विकल्पों का क्रम हर सवाल में बदलता है, ताकि पहला विकल्प हमेशा एक ही रास्ता न हो
export const order=i=>[[0,1,2,3],[2,0,3,1],[1,3,0,2],[3,2,1,0]][i%4];
export function score(t,a){
  t=cut(t,a);
  const n=t.a.map(()=>0),m=t.a.map(()=>0);let alert=[];
  if(t.k==='c'){[...a].forEach(x=>n[x.charCodeAt(0)-97]++);m.fill(t.q.length)}
  else t.q.forEach((q,i)=>{const v=+a[i];n[q[1]]+=v;m[q[1]]+=3;if(q[2]&&v>0)alert.push(i)});
  const pct=n.map((x,i)=>Math.round(x/m[i]*100)),rank=pct.map((p,i)=>[p,i]).sort((x,y)=>y[0]-x[0]||x[1]-y[1]).map(x=>x[1]);
  const all=t.k==='r'?Math.round(n.reduce((x,y)=>x+y,0)/(t.q.length*3)*100):pct[rank[0]];
  return {n,pct,rank,all,alert,flat:new Set(a).size===1&&t.k==='r'};
}
export const level=p=>p>=60?2:p>=34?1:0;
export const LV=[['Fine','ठीक है','🟢'],['Needs attention','ध्यान चाहिए','🟡'],['Needs help first','पहले मदद चाहिए','🔴']];
const q2=s=>'“'+s+'”';
// expert/टीम के लिए: सार, अनुमान, क्या सुझाएँ, क्या पूछें, कौन-सी PPT। L = भाषा चुनने वाला function
export function report(t,a,f,L){
  t=cut(t,a);
  const s=score(t,a),T=(e,h)=>L([e,h]),A=i=>L(t.a[i][0]),gist=[],guess=[],sug=[],ask=[],ppt=[],[x,y]=s.rank;
  const add=i=>t.a[i][2].forEach(p=>ppt.includes(p)||ppt.push(p));
  if(t.k==='c'){
    const N=t.q.length,g=s.n[x]-s.n[y],tie=!g,clear=g/N>=.25&&s.n[x]/N>=.4;
    gist.push(tie?T(`Equal pull: ${A(x)} and ${A(y)} (${s.n[x]} of ${N} each).`,`बराबर झुकाव: ${A(x)} और ${A(y)} (दोनों ${N} में से ${s.n[x]})।`):T(`Leaning: ${A(x)} (${s.n[x]} of ${N}). Second: ${s.n[y]?A(y)+` (${s.n[y]})`:'none'}.`,`झुकाव: ${A(x)} (${N} में से ${s.n[x]})। दूसरा: ${s.n[y]?A(y)+` (${s.n[y]})`:'कोई नहीं'}।`));
    guess.push(clear?T('The choices agree with each other, so this interest looks steady.','जवाब आपस में मेल खाते हैं, इसलिए यह रुचि पक्की लगती है।'):tie?T('The student is confused between two paths. Do not push one today.','छात्र दो रास्तों के बीच उलझन में है। आज किसी एक पर ज़ोर न दें।'):T('The lean is mild. Marks, money and family situation should decide.','झुकाव हल्का है। अंक, पैसा और घर की स्थिति से फ़ैसला करें।'));
    const none=s.n.map((v,i)=>v?-1:i).filter(i=>i>=0);if(none.length&&none.length<3)guess.push(T('Not chosen even once: ','एक बार भी नहीं चुना: ')+none.map(A).join(', ')+'.');
    (tie||!clear&&s.n[y]?[x,y]:[x]).forEach(i=>{sug.push([A(i),L(t.a[i][1])]);add(i)});
    if(clear&&s.n[y])sug.push([T('Backup: ','Backup: ')+A(y),L(t.a[y][1])]),add(y);
    const odd=t.q.map((q,i)=>[q,a.charCodeAt(i)-97]).filter(([,o])=>o!==x&&!(tie&&o===y)).slice(0,2);
    odd.forEach(([q,o])=>ask.push(T('Why this answer? ','यह जवाब क्यों? ')+L(q[0])+' → '+q2(L(q[1][o]))));
    ask.push(T('Do the marks, the fee and the family agree with this path?','क्या अंक, फ़ीस और घर वाले इस रास्ते से मेल खाते हैं?'));
  }else{
    const lv=level(s.all),bad=s.rank.filter(i=>level(s.pct[i])>0),good=s.rank.filter(i=>!level(s.pct[i]));
    gist.push(`${LV[lv][2]} ${T('Overall','कुल मिलाकर')}: ${L(LV[lv])}. `+(bad.length?T('Weakest area: ','सबसे कमज़ोर हिस्सा: ')+A(x)+` (${s.pct[x]}%).`:T('No big problem in any area.','किसी हिस्से में बड़ी दिक़्क़त नहीं।')));
    const top=t.q.map((q,i)=>[q,+a[i]]).filter(z=>z[1]>=2).sort((p,q)=>q[1]-p[1]);
    if(top.length)guess.push(T('Happens to them the most: ','इनके साथ सबसे ज़्यादा यह होता है: ')+top.slice(0,3).map(([q,v])=>q2(L(q[0]))+' ('+L(SCALE[v])+')').join(', ')+'.');
    if(good.length)guess.push(T('Going well: ','यह ठीक चल रहा है: ')+good.map(A).join(', ')+'.');
    if(s.flat)guess.push(T('All answers are the same. They may have answered in a hurry, so ask again in the talk.','सारे जवाब एक जैसे हैं। शायद जल्दी में दिए हों, बातचीत में दोबारा पूछ लें।'));
    else if(!top.length)guess.push(T('They report few problems. Check that they felt free to answer.','छात्र ने कम दिक़्क़त बताई है। देख लें कि खुलकर जवाब दिए या नहीं।'));
    (bad.length?bad.slice(0,2):[x]).forEach(i=>{sug.push([A(i),L(t.a[i][1])]);add(i)});
    if(lv===2)sug.push([T('Follow up','दोबारा बात'),T('Give one small task only and talk again within a week.','सिर्फ़ एक छोटा काम दें और एक हफ़्ते में दोबारा बात करें।')]);
    top.slice(0,2).forEach(([q])=>ask.push(T('Since when, and what have they tried: ','कब से है और अब तक क्या किया: ')+q2(L(q[0]))));
    if(!top.length)ask.push(T('What made you take this test today?','आज यह टेस्ट देने का मन क्यों हुआ?'));
  }
  if(s.alert.length){sug.unshift([T('Safety first','पहले सुरक्षा'),T('Ask gently and directly if they are safe right now, share the helpline, and involve a trusted adult. Career talk can wait.','प्यार से सीधे पूछें कि अभी सुरक्षित हैं या नहीं, helpline बताएँ और किसी भरोसेमंद बड़े को साथ लें। करियर की बात बाद में।')])}
  if(!f.w)ask.push(T('What is the main problem in your own words?','अपने शब्दों में मुख्य समस्या क्या है?'));
  return {...s,t,gist,guess,sug,ask,ppt:ppt.slice(0,5)};
}
// पूरी रिपोर्ट (छात्र, माता-पिता और expert के लिए): क्यों निकला, रास्ते की ठोस जानकारी, 30 दिन का प्लान। A = tests-adv.js, old = पिछले नतीजे के जवाब
export function full(t,a,f,L,A,old){
  t=cut(t,a);const s=score(t,a),T=(e,h)=>L([e,h]),N=t.q.length,[x,y]=s.rank,nm=i=>L(t.a[i][0]),c=t.k==='c',why=[],areas=[],lv=level(s.all),safe=s.alert.length>0;
  const g=c?(s.n[x]-s.n[y])/N:0,conf=c?(g>=.3?2:g>=.15?1:0):0;
  const sure=c?[T('Mild lean: two paths are close. Try both for a week before deciding.','हल्का झुकाव: दो रास्ते पास-पास हैं। तय करने से पहले दोनों को एक-एक हफ़्ता आज़माएँ।'),T('Fair lean: a good direction, but check marks and cost first.','ठीक झुकाव: दिशा अच्छी है, पर पहले अंक और ख़र्च जाँच लें।'),T('Strong lean: most answers point the same way.','मज़बूत झुकाव: ज़्यादातर जवाब एक ही तरफ़ हैं।')][conf]:s.flat?T('All answers are the same, so read this result with care and take the test again slowly.','सारे जवाब एक जैसे हैं, इसलिए नतीजे को सावधानी से देखें और टेस्ट आराम से दोबारा दें।'):'';
  if(c)t.q.forEach((q,i)=>{if(a.charCodeAt(i)-97===x)why.push([L(q[0]),L(q[1][x])])});
  else t.q.map((q,i)=>[q,+a[i]]).filter(z=>z[1]>=2).sort((p,q)=>q[1]-p[1]).forEach(([q,v])=>why.push([L(q[0]),L(SCALE[v])]));
  // एक ही PDF दो जगह न दिखे
  const seen=new Set(),pick=c?(s.n[y]?[x,y]:[x]):s.rank.filter(i=>level(s.pct[i])>0).slice(0,2);if(!pick.length)pick.push(x);
  pick.forEach((i,j)=>{const ids=t.a[i][2].filter(p=>A&&A[p]&&!seen.has(p)).slice(0,j||!c?1:2);ids.forEach(p=>seen.add(p));
    areas.push({name:nm(i),pct:s.pct[i],lv:level(s.pct[i]),tip:L(t.a[i][1]),info:ids.map(p=>({id:p,t:L(A[p].t),k:A[p].k,l:A[p].l.map(z=>L(z)),x:L(A[p].x),q:A[p].q.map(z=>[L(z[0]),L(z[1])])}))})});
  const X=nm(x),Y=nm(y),W=(n,d)=>[T('Week '+n,'हफ़्ता '+n),d];
  const plan=safe?[W(1,T('Tell one trusted adult today. Career and study work can wait.','आज ही एक भरोसेमंद बड़े को बताएँ। करियर और पढ़ाई की बात बाद में।')),W(2,T('Talk to a counsellor (Tele-MANAS 14416 is free). Keep sleep and meals regular.','counsellor से बात करें (Tele-MANAS 14416 मुफ़्त है)। नींद और खाना नियमित रखें।')),W(3,T('Start with one small daily task that you like.','रोज़ एक छोटा पसंद का काम शुरू करें।')),W(4,T('Sit with your expert and see what has become easier.','expert के साथ बैठकर देखें कि क्या आसान हुआ।'))]
   :c?[W(1,T(`Check the facts of "${X}": eligibility, last date, total cost. Write them on one page.`,`"${X}" की सच्चाई जाँचें: योग्यता, आख़िरी तारीख़, कुल ख़र्च। एक पन्ने पर लिखें।`)),W(2,T('Meet or call two people who do this today. Ask what is hard, the income and one regret.','दो ऐसे लोगों से मिलें या फ़ोन करें जो आज यही कर रहे हैं। मुश्किल, कमाई और एक पछतावा पूछें।')),W(3,T(`Do a small trial for 5 days, one hour a day. Do the same for the second path: "${Y}".`,`5 दिन, रोज़ एक घंटा इसका छोटा अभ्यास करके देखें। दूसरे रास्ते "${Y}" को भी इतना ही समय दें।`)),W(4,T('Sit with your family for 20 minutes, show the page, choose one main path and one backup.','घर वालों के साथ 20 मिनट बैठें, पन्ना दिखाएँ, एक मुख्य रास्ता और एक backup चुनें।'))]
   :[W(1,T(`Work only on "${X}". One small step a day, tick it on paper.`,`सिर्फ़ "${X}" पर काम करें। रोज़ एक छोटा क़दम, काग़ज़ पर निशान लगाएँ।`)),W(2,T('Keep that step and stop one thing that spoils it (phone, late nights, too many books).','वही क़दम जारी रखें और उसे बिगाड़ने वाली एक चीज़ हटाएँ (phone, देर रात, ज़्यादा किताबें)।')),W(3,level(s.pct[y])?T(`Add one step for "${Y}".`,`अब "${Y}" के लिए एक क़दम जोड़ें।`):T('Repeat both weeks and tell one person about your progress.','दोनों हफ़्ते दोहराएँ और किसी एक को अपनी प्रगति बताएँ।')),W(4,T('Take this test again and compare the numbers.','यही टेस्ट दोबारा दें और अंक की तुलना करें।'))];
  const home=safe?T('Your child needs you more than advice right now. Sit close, listen, do not scold, and do not leave them alone if they feel unsafe.','अभी बच्चे को सलाह से ज़्यादा आपकी ज़रूरत है। पास बैठें, सुनें, डाँटें नहीं, और असुरक्षित लगे तो अकेला न छोड़ें।')
   :c?T(`Your child leans towards "${X}". Before saying yes or no, ask: "What did you like in it?" Then check the cost and the backup together.`,`बच्चे का झुकाव "${X}" की तरफ़ है। हाँ या ना कहने से पहले पूछें: "इसमें क्या अच्छा लगा?" फिर ख़र्च और backup साथ बैठकर देखें।`)
   :[T('Things are mostly fine. Praise the effort and keep talking for 10 minutes a day.','ज़्यादातर बातें ठीक हैं। कोशिश की तारीफ़ करें और रोज़ 10 मिनट बात करते रहें।'),T(`Help with one thing only: "${X}". Do not compare or lecture; ask what would make it easier.`,`सिर्फ़ एक चीज़ में मदद करें: "${X}"। तुलना या भाषण नहीं; पूछें कि क्या आसान कर दें।`),T(`"${X}" needs help now. Reduce pressure for two weeks and talk to an expert together.`,`"${X}" में अभी मदद चाहिए। दो हफ़्ते दबाव कम करें और साथ में expert से बात करें।`)][lv];
  let was=null;if(old&&old!==a&&old.length===a.length&&okAns(t,old)){const o=score(t,old);was=c?(o.rank[0]===x?T(`Last time also "${X}". The lean is steady.`,`पिछली बार भी "${X}" आया था। झुकाव टिका हुआ है।`):T(`Last time it was "${nm(o.rank[0])}". Talk about what changed.`,`पिछली बार "${nm(o.rank[0])}" आया था। क्या बदला, इस पर बात करें।`)):T(`Difficulty last time ${o.all}%, now ${s.all}%.`,`पिछली बार दिक़्क़त ${o.all}%, अब ${s.all}%।`)+' '+(s.all<o.all?T('You have improved.','सुधार हुआ है।'):s.all>o.all?T('It has grown, so talk to an expert.','बढ़ी है, इसलिए expert से बात करें।'):'')}
  return {sure,conf,why:safe&&!c?why.filter(([q])=>!s.alert.some(i=>L(t.q[i][0])===q)):why,areas,plan,home,was,safe};
}
// chat में भेजे message के अंत की पहचान: [test:id], [result:id:जवाब] या [full:id] (expert ने पूरी रिपोर्ट खोली)
export const TAG=/\n?\[(test|result|full):([a-z0-9]{2,20})(?::([a-d0-3w-z]{4,20}))?\]\s*$/;
// 12 अंक फ़ोन नंबर जैसे लगते और रोक दिए जाते, इसलिए message में 0-3 = w-z
export const enc=a=>a.replace(/[0-3]/g,d=>'wxyz'[d]);
export const parseTag=m=>{const r=String(m||'').match(TAG);return r&&(r[1]==='result')===!!r[3]?{k:r[1],id:r[2],a:(r[3]||'').replace(/[w-z]/g,c=>'wxyz'.indexOf(c)),t:String(m).slice(0,r.index)}:null};
const FK=[['📚','c'],['📈','m'],['📍','p'],['🎯','g'],['💬','w']];
export const packForm=f=>FK.filter(([,k])=>f[k]).map(([e,k])=>e+' '+String(f[k]).replace(/\s+/g,' ').trim()).join('\n');
export const readForm=t=>{const f={};String(t).split('\n').forEach(l=>{const x=FK.find(([e])=>l.startsWith(e+' '));if(x&&!f[x[1]])f[x[1]]=l.slice(x[0].length+1)});return f};
