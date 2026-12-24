// टेस्ट का हिसाब और expert के लिए रिपोर्ट। सवाल tests-data.js में हैं (scripts/tests से बनते हैं)
// जवाब एक string में रहते हैं: 'c' टेस्ट में a-d = कौन-सा विकल्प, 'r' टेस्ट में 0-3 = कभी नहीं … हमेशा
export const TCAT={path:['🧭',['After 10th, 12th, college','10वीं, 12वीं, कॉलेज के बाद']],exam:['🏛️',['Exams & govt jobs','परीक्षा और सरकारी नौकरी']],study:['📚',['Study problems','पढ़ाई की दिक़्क़त']],life:['🧘',['Life & mind','जीवन और मन']],rel:['💞',['Family & relationships','परिवार और रिश्ते']],work:['💼',['Job, freelance & business','नौकरी, freelance और बिज़नेस']]};
export const SCALE=[['Never','कभी नहीं'],['Sometimes','कभी-कभी'],['Often','अक्सर'],['Almost always','लगभग हमेशा']];
export const HELP=['If you feel unsafe or think of hurting yourself, please talk to someone now: Tele-MANAS 14416 (free, day and night), Childline 1098 (under 18), emergency 112.','अगर आप असुरक्षित हैं या ख़ुद को नुक़सान पहुँचाने का ख़याल आता है, तो अभी बात करें: Tele-MANAS 14416 (मुफ़्त, दिन-रात), Childline 1098 (18 से कम उम्र), आपातकाल 112।'];
export const okAns=(t,a)=>!!t&&typeof a==='string'&&a.length===t.q.length&&(t.k==='c'?/^[a-d]+$/:/^[0-3]+$/).test(a);
// विकल्पों का क्रम हर सवाल में बदलता है, ताकि पहला विकल्प हमेशा एक ही रास्ता न हो
export const order=i=>[[0,1,2,3],[2,0,3,1],[1,3,0,2],[3,2,1,0]][i%4];
export function score(t,a){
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
  const s=score(t,a),T=(e,h)=>L([e,h]),A=i=>L(t.a[i][0]),gist=[],guess=[],sug=[],ask=[],ppt=[],[x,y]=s.rank;
  const add=i=>t.a[i][2].forEach(p=>ppt.includes(p)||ppt.push(p));
  if(t.k==='c'){
    const N=t.q.length,g=s.n[x]-s.n[y],tie=!g,clear=g>=2&&s.n[x]>=3;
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
  return {...s,gist,guess,sug,ask,ppt:ppt.slice(0,5)};
}
// chat में भेजे message के अंत की पहचान: [test:id] या [result:id:जवाब]
export const TAG=/\n?\[(test|result):([a-z0-9]{2,20})(?::([a-d0-3]{4,20}))?\]\s*$/;
export const parseTag=m=>{const r=String(m||'').match(TAG);return r&&(r[1]==='result')===!!r[3]?{k:r[1],id:r[2],a:r[3]||'',t:String(m).slice(0,r.index)}:null};
const FK=[['📚','c'],['📈','m'],['📍','p'],['🎯','g'],['💬','w']];
export const packForm=f=>FK.filter(([,k])=>f[k]).map(([e,k])=>e+' '+String(f[k]).replace(/\s+/g,' ').trim()).join('\n');
export const readForm=t=>{const f={};String(t).split('\n').forEach(l=>{const x=FK.find(([e])=>l.startsWith(e+' '));if(x&&!f[x[1]])f[x[1]]=l.slice(x[0].length+1)});return f};
