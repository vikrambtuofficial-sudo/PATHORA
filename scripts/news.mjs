// ताज़ा खबरें (करियर और लाइफ़स्टाइल): Google News RSS से भर्ती, फ़ॉर्म, रिज़ल्ट, करियर और lifestyle की headlines लेकर news.json बनाता है।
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
  ['SSC OR UPSC OR railway OR bank exam notification', 'en'],
  ['JEE Main OR IIT OR JEE Advanced application form', 'en'],
  ['NEET OR CUET OR CLAT application form admission', 'en'],
  ['NDA OR CDS OR Agniveer OR defence recruitment', 'en'],
  ['career news students India', 'en', 'career'],
  ['करियर छात्र युवा', 'hi', 'career'],
  ['scholarship OR internship OR skill course students', 'en', 'career'],
  ['student mental health OR exam stress OR study tips', 'en', 'life'],
  ['छात्र तनाव स्वास्थ्य पढ़ाई', 'hi', 'life'],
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
const FOREIGN = /kenya|\bkdf\b|nigeria|ghana|uganda|zambia|tanzania|pakistan|maryland|texas|california|washington|federal|britain|australia|canada/i;
// default category वाली खबर तभी लो जब वह छात्र / करियर / सेहत से जुड़ी हो
const RELEVANT = /student|छात्र|विद्यार्थी|career|करियर|exam|परीक्षा|youth|युवा|job|नौकरी|study|पढ़ाई|college|कॉलेज|school|स्कूल|skill|scholarship|छात्रवृत्ति|internship|health|स्वास्थ्य|stress|तनाव|mental|sleep|fitness/i;
export function cat(t) {
  const x = t.toLowerCase();
  if (/admit card|एडमिट|प्रवेश पत्र|hall ticket/.test(x)) return 'admit';
  if (/result|रिज़ल्ट|रिजल्ट|परिणाम|merit list|cut.?off|answer key|आंसर की/.test(x)) return 'result';
  if (/vacanc|recruit|भर्ती|नौकरी|naukri|job|posts|पद|apply|आवेदन|notification/.test(x)) return 'job';
  if (/admission|एडमिशन|प्रवेश|counselling|काउंसलिंग|neet|jee|cuet/.test(x)) return 'edu';
  if (/exam|परीक्षा|syllabus|सिलेबस|date sheet/.test(x)) return 'exam';
  if (/career|करियर|कैरियर|scholarship|छात्रवृत्ति|internship|skill|placement|course/.test(x)) return 'career';
  if (/health|स्वास्थ्य|fitness|फिटनेस|lifestyle|जीवनशैली|stress|तनाव|mental|yoga|योग|sleep|diet|wellness/.test(x)) return 'life';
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
  const seen = new Set(), items = [];
  for (const i of all.sort((a, b) => b.d - a.d)) {
    const k = i.t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 80);
    if (FOREIGN.test(i.t)) continue;
    const c = cat(i.t) || (i.def && RELEVANT.test(i.t) ? i.def : '');
    if (!c || seen.has(k)) continue;
    seen.add(k); const { def, ...it } = i; items.push({ ...it, c });
    if (items.length >= 100) break;
  }
  if (!items.length) { console.warn('no items, keeping old news.json'); return; }
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  if (old && JSON.stringify(old.items) === JSON.stringify(items)) { console.log('no change'); return; }
  writeFileSync(OUT, JSON.stringify({ updated: Date.now(), items }, null, 0) + '\n');
  console.log('wrote', items.length, 'items');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
