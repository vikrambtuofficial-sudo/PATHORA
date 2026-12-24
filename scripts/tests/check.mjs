// सभी टेस्ट की जाँच: node scripts/tests/check.mjs
import { TESTS } from '../../tests-data.js';import { report, okAns, parseTag, packForm, readForm, order, TCAT } from '../../tests.js';
const contact=x=>/[0-9](?:[^0-9a-z]{0,3}[0-9]){9,}/.test(x.toLowerCase())||/telegram|whats\s*app|instagram\.com/i.test(x);let n=0,max=0;const must=(c,m)=>{if(!c)throw Error(m)};
for(const t of TESTS){must(TCAT[t.c],t.id);for(let k=0;k<200;k++){
  const a=t.q.map(()=>(t.k==='c'?'abcd':'0123')[k<4?k:Math.floor(Math.random()*4)]).join('');must(okAns(t,a),t.id+a);
  for(const g of [0,1]){const L=x=>x[g],r=report(t,a,{},L),f={c:'12th PCM',m:'72%',w:'x'.repeat(300)},m=(`📊 Test result: ${L(t.t)}\n${r.gist[0]}\n${packForm(f)}`).slice(0,950)+`\n[result:${t.id}:${a}]`;
    must(m.length<=1000&&!contact(m),'msg '+t.id+m);max=Math.max(max,m.length);const p=parseTag(m);must(p&&p.id===t.id&&p.a===a&&readForm(p.t).m==='72%','tag '+t.id);
    must(r.sug.length&&r.guess.length&&r.ask.length&&!/undefined|NaN/.test(JSON.stringify(r)),'report '+t.id);n++}}
  for(const s of [t.t,...t.a.flatMap(x=>[x[0],x[1]]),...t.q.flatMap(q=>t.k==='c'?[q[0],...q[1]]:[q[0]])])must(s.length===2&&s[0]&&/[\u0900-\u097F]|^[\x20-\x7e\u20b9–]+$/.test(s[1])&&!/[\u0900-\u097F]/.test(s[0]),'lang '+t.id+' '+s)}
console.log('OK',TESTS.length,'tests,',n,'reports, longest message',max,'| no Devanagari in Hindi text:',TESTS.flatMap(t=>[t.t,...t.a.flatMap(x=>[x[0],x[1]]),...t.q.flatMap(q=>t.k==='c'?[q[0],...q[1]]:[q[0]])]).filter(s=>!/[\u0900-\u097F]/.test(s[1])).map(s=>s[1]).join('; '));
