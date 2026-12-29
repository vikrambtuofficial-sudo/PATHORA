// ताज़ा खबरें: Google News RSS से ConsultBaat की हर category (शिक्षा, भर्ती, रिश्ते, सेहत, जीवन, business, कृषि) की headlines लेकर news.json बनाता है।
// GitHub Action (.github/workflows/news.yml) इसे हर 3 घंटे चलाता है। हाथ से: node scripts/news.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pib } from './pib.mjs';

const OUT = new URL('../news.json', import.meta.url);
const FULL = new URL('../news-full.json', import.meta.url);   // PIB की पूरी खबरें, सिर्फ़ खोलने पर load होती हैं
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
// ---- अलग archive: प्रेरक / सफलता की कहानियाँ, guidance लेख, किताबें। पुराने हटते नहीं, नए जुड़ते जाते हैं ----
const SQ = [
  ['UPSC success story', 'en'], ['cracked UPSC inspiring journey', 'en'], ['topper success story poor family India', 'en'],
  ['NEET OR JEE topper success story', 'en'], ['inspiring success story struggle India', 'en'], ['selected IAS IPS officer story farmer son daughter', 'en'],
  ['यूपीएससी सफलता की कहानी', 'hi'], ['आईएएस बनी बेटी संघर्ष', 'hi'], ['आईपीएस बने संघर्ष की कहानी', 'hi'],
  ['सरकारी नौकरी चयन सफलता की कहानी', 'hi'], ['टॉपर सफलता की कहानी', 'hi'], ['गांव का बेटा अफसर बना', 'hi'], ['success story किसान बेटी', 'hi'],
  ['cracked JEE IIT success story', 'en'], ['NEET success story doctor poor family', 'en'], ['became doctor success story struggle', 'en'],
  ['cleared SSC exam success story', 'en'], ['became army officer success story', 'en'], ['judge PCS J success story', 'en'], ['CA topper success story', 'en'],
  ['आईआईटी में चयन संघर्ष की कहानी', 'hi'], ['नीट में सफलता डॉक्टर बनेगी', 'hi'], ['डॉक्टर बना गरीब परिवार', 'hi'], ['सेना में अफसर बना बेटा', 'hi'],
  ['जज बनी बेटी', 'hi'], ['आरएएस में चयन सफलता', 'hi'], ['RAS selected success story Rajasthan', 'en'], ['आरएएस टॉपर संघर्ष', 'hi'], ['यूपीपीसीएस में चयन', 'hi'], ['एचसीएस में चयन', 'hi'], ['असिस्टेंट प्रोफेसर बनी', 'hi'], ['शिक्षक भर्ती में चयन सफलता की कहानी', 'hi'], ['DSSSB teacher selected story', 'en'], ['पीसीएस में चयन सफलता', 'hi'], ['दरोगा बनी बेटी', 'hi'], ['सीए टॉपर सफलता', 'hi'],
];
// [खोज, भाषा, guide category] (category के नाम content.js के GCAT जैसे)
const GQ = [
  ['which stream after 10th', 'en', 'st'], ['10वीं के बाद कौन सा विषय चुनें', 'hi', 'st'],
  ['career options after 12th', 'en', 'gr'], ['career options after graduation', 'en', 'gr'], ['12वीं के बाद करियर विकल्प', 'hi', 'gr'], ['ग्रेजुएशन के बाद करियर विकल्प', 'hi', 'gr'],
  ['exam preparation tips strategy', 'en', 'ex'], ['UPSC preparation strategy tips', 'en', 'ex'], ['परीक्षा की तैयारी कैसे करें टिप्स', 'hi', 'ex'], ['सरकारी नौकरी की तैयारी कैसे करें', 'hi', 'ex'],
  ['workplace tips employees career growth', 'en', 'wk'], ['office stress tips employees', 'en', 'wk'], ['नौकरी ऑफिस तनाव टिप्स', 'hi', 'wk'],
  ['stress management tips', 'en', 'lf'], ['tips to stay motivated students', 'en', 'lf'], ['तनाव दूर करने के उपाय', 'hi', 'lf'], ['जीवन सलाह खुश रहने के उपाय', 'hi', 'lf'],
  ['small business tips India', 'en', 'bz'], ['किसान खेती टिप्स सलाह', 'hi', 'bz'],
];
const BQ = [['best books to read students', 'en'], ['new book launch author India', 'en'], ['UPSC booklist best books', 'en'], ['पुस्तक विमोचन लेखक', 'hi'], ['नई किताब विमोचन', 'hi']];
const EXW = '(\\bupsc\\b|\\bias\\b|\\bips\\b|\\bifs\\b|\\bras\\b|आरएएस|\\buppcs\\b|\\bhcs\\b|एचसीएस|\\bdsssb\\b|प्रोफेसर|professor|शिक्षक|teacher|व्याख्याता|lecturer|यूपीएससी|आईएएस|आईपीएस|\\bneet\\b|\\bjee\\b|\\biit\\b|आईआईटी|\\bmbbs\\b|doctor|नीट|\\bssc\\b|\\bpcs\\b|\\bpsc\\b|पीसीएस|exam|परीक्षा|भर्ती|दारोगा|दरोगा|अफसर|अफ़सर|अधिकारी|officer|डॉक्टर|जज|judge)';
const OKW = '(सफलता|topper|टॉपर|cracked|cleared|crack|क्रैक|rank|रैंक|selected|चयन|बनी|बना|बने|became|पास की)';
export const STORY = new RegExp(`success story|सफलता की कहानी|सक्सेस स्टोरी|संघर्ष|struggle|inspiring journey|प्रेरक कहानी|${EXW}.{0,60}${OKW}|${OKW}.{0,60}${EXW}`, 'i');
const STORY_NO = /check|download|direct link|कैसे देखें|लिंक|cut.?off|answer key|admit|एडमिट|notification|apply|आवेदन|live updates|date sheet|result|रिजल्ट|रिज़ल्ट|परिणाम|जारी|तनाव|tips|टिप्स|कैसे करें|how to|\$\d/i;
const STRONG = /success story|सफलता की कहानी|संघर्ष|struggle|journey|बनी |बना |बने |बेटी ने|बेटे ने|became/i;
export const isStory = t => STORY.test(t) && (!STORY_NO.test(t) || (STRONG.test(t) && !/admit|एडमिट|answer key|cut.?off|download/i.test(t)));
const GUIDE_NO = /admit card|एडमिट|प्रवेश पत्र|result|रिजल्ट|answer key|cut.?off|quote of the day/i;
export const GUIDE = /tips|how to|कैसे|tricks|guide|strategy|ways to|steps|options|विकल्प|टिप्स|सलाह|उपाय|तरीक|mistakes|गलतिय|explained|क्या करें|best courses|career/i;
export const BOOK = /book|पुस्तक|किताब|novel|उपन्यास|author|लेखक/i;
// पुराना archive + नया, एक जैसे हटाकर, नए पहले, ज़्यादा से ज़्यादा max
const key = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 80);
export function keep(old, add, max) {
  const m = new Map();
  for (const i of [...add, ...(old || [])]) { const k = key(i.t); if (!m.has(k)) m.set(k, i); }
  return [...m.values()].sort((a, b) => b.d - a.d).slice(0, max);
}
async function grab(list, win) {
  const out = [];
  for (const [q, hl, k] of list) {
    try {
      const r = await fetch(feed(q, hl, win), { headers: { 'User-Agent': 'Mozilla/5.0 (news-bot)' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) { console.warn('feed', r.status, q); continue; }
      out.push(...parse(await r.text()).map(i => ({ ...i, k })));
    } catch (e) { console.warn('feed failed', q, e.message); }
  }
  return out.filter(i => !FOREIGN.test(i.t) && !DARK.test(i.t)).map(({ k, ...i }) => ({ ...i, ...(k ? { k } : {}), g: /[\u0900-\u097F]/.test(i.t) ? 'hi' : 'en' }));
}

const feed = (q, hl, win = '7d') => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:' + win)}&hl=${hl === 'hi' ? 'hi&gl=IN&ceid=IN:hi' : 'en-IN&gl=IN&ceid=IN:en'}`;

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
// ConsultBaat की consulting categories से मिलते विषय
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
  if (isStory(t)) return 'story';
  if (/admit card|एडमिट|प्रवेश पत्र|hall ticket/.test(x)) return 'admit';
  if (/result|रिज़ल्ट|रिजल्ट|परिणाम|merit list|cut.?off|answer key|आंसर की/.test(x)) return 'result';
  if (/vacanc|recruit|भर्ती|नौकरी|naukri|job|posts|पद|apply|आवेदन|notification/.test(x)) return 'job';
  if (/admission|एडमिशन|प्रवेश|counselling|काउंसलिंग|neet|jee|cuet/.test(x)) return 'edu';
  if (/exam|परीक्षा|syllabus|सिलेबस|date sheet/.test(x)) return 'exam';
  for (const k of ['career', 'biz', 'agri', 'love', 'well', 'life']) if (TOPIC[k].test(x)) return k;
  return '';
}

// PIB की release का विषय: छात्र, नौकरी, योजना, खेती, व्यापार, सेहत
const PIB_NO = /suo motu|shares an article|लेख साझा|reports of the|संसदीय स्थायी समिति|condol|शोक|greets|बधाई|pays tribute|श्रद्धांजलि|visit|प्रवास|दौरे|nuclear|परमाणु|missile|court|अदालत|न्यायालय|cyclone|चक्रवात|sewer|सीवर/i;
export const pibCat = t => PIB_NO.test(t) || DARK.test(t) ? '' : /professional success|पेशेवर सफलता|success stor|सफलता की कहानी/i.test(t) ? 'story'
  : /\bssc\b|upsc|recruit|भर्ती|rozgar|रोज़गार|रोजगार|employment|vacanc/i.test(t) ? 'job'
  : /education|शिक्षा|student|छात्र|university|विश्वविद्यालय|school|विद्यालय|\biit|\bnta\b|admission|vidya/i.test(t) ? 'edu'
  : /msme|एमएसएमई|vishwakarma|विश्वकर्मा|svanidhi|स्वनिधि|entrepreneur|उद्यमि|pmegp|पीएमईजीपी|loan|ऋण/i.test(t) ? 'biz'
  : /yuva|युवा|youth|skill|कौशल|scholarship|छात्रवृत्ति|internship|इंटर्नशिप|training program|प्रशिक्षण/i.test(t) ? 'career'
  : (cat(t) === 'story' ? '' : cat(t));

async function main() {
  const all = [];
  for (const [q, hl, def] of Q) {
    try {
      const r = await fetch(feed(q, hl), { headers: { 'User-Agent': 'Mozilla/5.0 (news-bot)' }, signal: AbortSignal.timeout(15000) });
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
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  const oldT = existsSync(FULL) ? JSON.parse(readFileSync(FULL, 'utf8')) : {};
  console.log('pib start'); const t0 = Date.now(), gov = await pib(old?.gov, oldT, pibCat); console.log('pib', gov.added, 'new,', Math.round((Date.now() - t0) / 1000) + 's');
  const st = (await grab(SQ, '30d')).filter(i => isStory(i.t)).concat(items.filter(i => i.c === 'story').map(({ c, ...i }) => i));
  const gd = (await grab(GQ, '14d')).filter(i => GUIDE.test(i.t) && !GUIDE_NO.test(i.t));
  const bk = (await grab(BQ, '30d')).filter(i => BOOK.test(i.t));
  const out = {
    items: items.length ? items : old?.items || [],
    stories: keep(old?.stories, st, 150),
    guides: keep(old?.guides, gd, 150),
    books: keep(old?.books, bk, 80),
    gov: gov.items,
  };
  if (!out.items.length && !out.stories.length && !out.gov.length) { console.warn('nothing fetched, keeping old news.json'); return; }
  if (old && ['items', 'stories', 'guides', 'books', 'gov'].every(k => JSON.stringify(old[k] || []) === JSON.stringify(out[k]))) { console.log('no change'); return; }
  writeFileSync(FULL, JSON.stringify(gov.text) + '\n');
  writeFileSync(OUT, JSON.stringify({ updated: Date.now(), ...out }, null, 0) + '\n');
  console.log('wrote', out.items.length, 'items,', out.stories.length, 'stories,', out.guides.length, 'guides,', out.books.length, 'books,', out.gov.length, 'full PIB releases');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
