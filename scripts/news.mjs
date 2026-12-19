// नौकरी व करियर खबरें: Google News RSS से नई भर्ती / रिज़ल्ट / एडमिट कार्ड की headlines लेकर news.json बनाता है।
// GitHub Action (.github/workflows/news.yml) इसे हर 3 घंटे चलाता है। हाथ से: node scripts/news.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = new URL('../news.json', import.meta.url);
const Q = [
  ['sarkari naukri vacancy 2026', 'hi'],
  ['भर्ती 2026 आवेदन', 'hi'],
  ['recruitment 2026 notification apply online', 'en'],
  ['result declared exam 2026', 'en'],
  ['admit card released 2026', 'en'],
  ['SSC OR UPSC OR railway OR bank exam notification', 'en'],
  ['NEET OR JEE OR CUET admission 2026', 'en'],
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

export function cat(t) {
  const x = t.toLowerCase();
  if (/admit card|एडमिट|प्रवेश पत्र|hall ticket/.test(x)) return 'admit';
  if (/result|रिज़ल्ट|रिजल्ट|परिणाम|merit list|cut.?off|answer key|आंसर की/.test(x)) return 'result';
  if (/vacanc|recruit|भर्ती|नौकरी|naukri|job|posts|पद|apply|आवेदन|notification/.test(x)) return 'job';
  if (/admission|एडमिशन|प्रवेश|counselling|काउंसलिंग|neet|jee|cuet/.test(x)) return 'edu';
  if (/exam|परीक्षा|syllabus|सिलेबस|date sheet/.test(x)) return 'exam';
  return '';
}

async function main() {
  const all = [];
  for (const [q, hl] of Q) {
    try {
      const r = await fetch(feed(q, hl), { headers: { 'User-Agent': 'Mozilla/5.0 (news-bot)' } });
      if (!r.ok) { console.warn('feed', r.status, q); continue; }
      all.push(...parse(await r.text()));
    } catch (e) { console.warn('feed failed', q, e.message); }
  }
  const seen = new Set(), items = [];
  for (const i of all.sort((a, b) => b.d - a.d)) {
    const k = i.t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 80);
    const c = cat(i.t);
    if (!c || seen.has(k)) continue;
    seen.add(k); items.push({ ...i, c });
    if (items.length >= 80) break;
  }
  if (!items.length) { console.warn('no items, keeping old news.json'); return; }
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  if (old && JSON.stringify(old.items) === JSON.stringify(items)) { console.log('no change'); return; }
  writeFileSync(OUT, JSON.stringify({ updated: Date.now(), items }, null, 0) + '\n');
  console.log('wrote', items.length, 'items');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
