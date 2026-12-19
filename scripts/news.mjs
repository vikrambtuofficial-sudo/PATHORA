// ताज़ा खबरें: Google News RSS से Pathora की हर category (शिक्षा, भर्ती, रिश्ते, सेहत, जीवन, business, कृषि) की headlines लेकर news.json बनाता है।
// GitHub Action (.github/workflows/news.yml) इसे हर 3 घंटे चलाता है। हाथ से: node scripts/news.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = new URL('../news.json', import.meta.url);
const Y = new Date().getFullYear();
// [खोज, भाषा, default category] — category न पहचानी जाए तो default लगती है
const Q = [
  [`sarkari naukri vacancy ${Y}`, 'hi'],
  [`भर्ती ${Y} आवेदन`, 'hi'],
  [`recruitment ${Y} notification apply online`, 'en'],
  ['result declared exam', 'en'],
  ['admit card released', 'en'],
  ['एडमिट कार्ड जारी', 'hi'],
  ['रिजल्ट जारी परीक्षा', 'hi'],
  ['नीट जेईई सीयूईटी फॉर्म आवेदन', 'hi'],
  ['यूपीएससी एसएससी रेलवे नोटिफिकेशन', 'hi'],
  ['सेना भर्ती अग्निवीर', 'hi'],
  ['SSC OR UPSC OR railway OR bank exam notification', 'en'],
  ['JEE Main OR IIT OR JEE Advanced application form', 'en'],
  ['NEET OR CUET OR CLAT application form admission', 'en'],
  ['NDA OR CDS OR Agniveer OR defence recruitment', 'en'],
  ['career news students India', 'en', 'career'],
  ['करियर छात्र युवा', 'hi', 'career'],
  ['scholarship OR internship OR skill course students', 'en', 'career'],
  // Wellness
  ['student mental health OR exam stress OR study tips', 'en', 'well'],
  ['छात्र तनाव स्वास्थ्य पढ़ाई', 'hi', 'well'],
  ['youth fitness OR sleep OR mental wellbeing India', 'en', 'well'],
  ['योग फिटनेस नींद मानसिक स्वास्थ्य', 'hi', 'well'],
  // Love & relationship
  ['relationship advice OR marriage OR family India', 'en', 'love'],
  ['रिश्ते शादी परिवार सलाह', 'hi', 'love'],
  // Life & personal growth (प्रेरक खबरें भी)
  ['inspiring success story India youth', 'en', 'life'],
  ['सफलता की कहानी प्रेरणा युवा', 'hi', 'life'],
  // Business & professional
  ['startup India young entrepreneur', 'en', 'biz'],
  ['स्टार्टअप युवा उद्यमी व्यापार', 'hi', 'biz'],
  ['MSME OR Mudra loan OR self employment scheme', 'en', 'biz'],
  // Agriculture
  ['farmers scheme OR PM Kisan OR agriculture India', 'en', 'agri'],
  ['किसान योजना खेती फसल', 'hi', 'agri'],
];
const feed = (q, hl) => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:7d')}&hl=${hl === 'hi' ? 'hi&gl=IN&ceid=IN:hi' : 'en-IN&gl=IN&ceid=IN:en'}`;

const ent = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? ent(m[1]) : ''; };

export function parse(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
    const x = m[1], s = tag(x, 'source');
    let t = tag(x, 'title');
    if (s && t.endsWith(' - ' + s)) t = t.slice(0, -(s.length + 3));
    return { t, l: tag(x, 'link'), s, d: Date.parse(tag(x, 'pubDate')) || 0 };
  }).filter(i => i.t && /^https:\/\//.test(i.l));
}

// भारत से बाहर की या बेमतलब खबरें हटाओ
const FOREIGN = /kenya|\bkdf\b|nigeria|ghana|uganda|zambia|tanzania|pakistan|maryland|texas|california|washington|federal|vietnam|वियतनाम|डोंग नाई|china|चीन|britain|australia|canada/i;
// अपराध / हिंसा / दुखद खबरें बच्चों के app में नहीं
const DARK = /murder|हत्या|rape|बलात्कार|दुष्कर्म|शोषण|abuse|suicide|आत्महत्या|सुसाइड|killed|death|मौत|मृत्यु|crime|अपराध|गिरफ्तार|arrest|हमला|attack|accident|हादसा|दहेज|dowry|घर से भाग|जहर|poison|खौफनाक|झांसा/i;
// default category वाली खबर तभी लो जब वह छात्र / करियर / सेहत से जुड़ी हो
const RELEVANT = /student|छात्र|विद्यार्थी|career|करियर|exam|परीक्षा|youth|युवा|job|नौकरी|study|पढ़ाई|college|कॉलेज|school|स्कूल|skill/i;
// Pathora की consulting categories से मिलते विषय
export const TOPIC = {
  career: /career|करियर|कैरियर|scholarship|छात्रवृत्ति|internship|skill|placement|course/i,
  biz: /startup|स्टार्टअप|entrepreneur|उद्यमी|msme|mudra|मुद्रा|business|बिज़नेस|बिजनेस|व्यापार|कारोबार|self.?employ|स्वरोजगार/i,
  agri: /farmer|किसान|agri|कृषि|खेती|crop|फसल|pm.?kisan|mandi|मंडी|dairy|डेयरी|organic/i,
  love: /relationship|रिश्त|marriage|शादी|विवाह|couple|dating|divorce|तलाक|parenting|पेरेंटिंग|family|परिवार/i,
  well: /health|स्वास्थ्य|सेहत|fitness|फिटनेस|stress|तनाव|mental|मानसिक|yoga|योग|sleep|नींद|diet|wellness|wellbeing/i,
  life: /inspir|प्रेरणा|प्रेरक|motivat|success story|सफलता|kahani|कहानी|struggle|संघर्ष|confidence|आत्मविश्वास|self.?help/i,
};
export function cat(t) {
  const x = t.toLowerCase();
  if (/admit card|एडमिट|प्रवेश पत्र|hall ticket/.test(x)) return 'admit';
  if (/result|रिज़ल्ट|रिजल्ट|परिणाम|merit list|cut.?off|answer key|आंसर की/.test(x)) return 'result';
  if (/vacanc|recruit|भर्ती|नौकरी|naukri|job|posts|पद|apply|आवेदन|notification/.test(x)) return 'job';
  if (/admission|एडमिशन|प्रवेश|counselling|काउंसलिंग|neet|jee|cuet/.test(x)) return 'edu';
  if (/exam|परीक्षा|syllabus|सिलेबस|date sheet/.test(x)) return 'exam';
  for (const k of ['career', 'biz', 'agri', 'love', 'well', 'life']) if (TOPIC[k].test(x)) return k;
  return '';
}

async function main() {
  const all = [];
  for (const [q, hl, def] of Q) {
    try {
      const r = await fetch(feed(q, hl), { headers: { 'User-Agent': 'Mozilla/5.0 (news-bot)' } });
      if (!r.ok) { console.warn('feed', r.status, q); continue; }
      all.push(...parse(await r.text()).map(i => ({ ...i, def })));
    } catch (e) { console.warn('feed failed', q, e.message); }
  }
  const seen = new Set(), items = [], per = {};
  for (const i of all.sort((a, b) => b.d - a.d)) {
    const k = i.t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 80);
    if (FOREIGN.test(i.t) || DARK.test(i.t)) continue;
    // खोज की अपनी category का विषय headline में हो तो वही, वरना headline से पहचानो
    const c = i.def && TOPIC[i.def]?.test(i.t) ? i.def : cat(i.t) || (i.def && RELEVANT.test(i.t) ? i.def : '');
    const g = /[\u0900-\u097F]/.test(i.t) ? 'hi' : 'en';
    if (c && (per[c + g] = (per[c + g] || 0) + 1) > 15) continue;   // हर category, हर भाषा से ज़्यादा से ज़्यादा 15
    if (!c || seen.has(k)) continue;
    seen.add(k); const { def, ...it } = i; items.push({ ...it, c, g: /[\u0900-\u097F]/.test(i.t) ? 'hi' : 'en' });
    if (items.length >= 220) break;
  }
  if (!items.length) { console.warn('no items, keeping old news.json'); return; }
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  if (old && JSON.stringify(old.items) === JSON.stringify(items)) { console.log('no change'); return; }
  writeFileSync(OUT, JSON.stringify({ updated: Date.now(), items }, null, 0) + '\n');
  console.log('wrote', items.length, 'items');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
