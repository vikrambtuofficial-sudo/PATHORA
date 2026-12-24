// PIB (भारत सरकार) की press release पूरी की पूरी, हिंदी और English में।
// PIB की copyright policy: सामग्री मुफ़्त, बिना पूर्व अनुमति छापी जा सकती है; जैसी है वैसी ही, और स्रोत का नाम देकर।
// इसलिए यहाँ text बदला या छोटा नहीं किया जाता; app हर खबर पर "स्रोत: PIB" दिखाता है।
const B = 'https://www.pib.gov.in', UA = { 'User-Agent': 'news-reader/1.0' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', hellip: '…', zwj: '\u200d', zwnj: '\u200c', middot: '·', deg: '°', times: '×', frac12: '½', euro: '€', pound: '£' };
const dec = s => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);
const strip = s => dec(s.replace(/<[^>]*>/g, '')).replace(/[\u200b\ufeff]/g, '').replace(/[ \t\u00a0\r\n]+/g, ' ').trim();

// PIB का अपना RSS (programs के लिए बना हुआ)
export function parseList(h) {
  return [...h.matchAll(/<item>\s*<title>([\s\S]*?)<\/title>[\s\S]*?PRID=(\d+)[\s\S]*?<\/item>/g)].map(m => ({ p: m[2], t: strip(strip(m[1])) })).filter(x => x.t);
}
export function parsePage(h) {
  const el = (id, t) => strip((h.match(new RegExp(`<${t}[^>]*id="${id}"[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || '');
  const a = h.indexOf('id="hydphotoUrl"'), z = h.indexOf('id="ReleaseId"', a);
  if (a < 0 || z < 0) return null;
  let b = h.slice(h.indexOf('>', a) + 1, h.lastIndexOf('<', z)).replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|iframe)\b[\s\S]*?<\/\1>/gi, '');
  b = b.replace(/\s*\r?\n\s*/g, ' ').replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\/t[dh]>/gi, m => ' | ')
    .replace(/<br\s*\/?>|<\/?(p|div|tr|ul|ol|table|h[1-6])\b[^>]*>/gi, m => /^<\/?p|^<\/?div/i.test(m) ? '\u0001' : '\n');
  // तालिका के खानों के अंदर के पैराग्राफ़ लाइन न तोड़ें
  const ends = (p, i, a) => {
    let x = 0, y = p.length;
    if (i) while (x < y && (p[x] === ' ' || p[x] === '\u0001')) x++;
    if (i < a.length - 1) while (y > x && /[\u0001\s]/.test(p[y - 1])) y--;
    return p.slice(x, y);
  };
  b = b.split('|').map(ends).join(' | ').replace(/\u0001/g, '\n');
  const x = b.split('\n').map(strip).map(s => s.replace(/ ?\| ?$/, '')).filter(s => s && s !== '•' && !/^[|\s]*$/.test(s));
  // सूची का निशान अकेला छूट गया हो तो अगली लाइन से जोड़ो
  const d = el('PrDateTime', 'div').match(/(\d{1,2}) ([A-Z]{3})\w* (\d{4}) (\d{1,2}):(\d{2})\s*([AP]M)/i);
  const hr = d ? (+d[4] % 12) + (/pm/i.test(d[6]) ? 12 : 0) : 0;
  return { t: el('Titleh2', 'h1'), m: el('MinistryName', 'div'), x, d: d ? Date.parse(`${d[1]} ${d[2]} ${d[3]} ${String(hr).padStart(2, '0')}:${d[5]}:00 GMT+0530`) : 0 };
}
async function get(u) { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.text(); }

// old: {id: [पैराग्राफ़]}, items: पुराने PIB items; pick(title) → category या ''
export async function pib(oldItems, oldText, pick, max = 120, perRun = 40) {
  const items = (oldItems || []).filter(i => pick(i.t)), text = { ...(oldText || {}) }, have = new Set(items.map(i => i.p));
  let n = 0, bad = 0;const end = Date.now() + 90000;   // PIB अटके तो बाक़ी खबरें न रुकें
  const over = () => bad >= 4 || Date.now() > end;
  for (const [lang, g] of [[2, 'hi'], [1, 'en']]) {
    let list; try { list = parseList(await get(`${B}/RssMain.aspx?ModId=6&reg=3&lang=${lang}`)); } catch (e) { bad += 2; console.warn('pib list failed', e.message, e.cause?.code || ''); if (over()) break; continue; }
    const want = list.filter(x => !have.has(x.p) && pick(x.t)).slice(0, perRun);
    for (let i = 0; i < want.length && !over(); i += 4) await Promise.all(want.slice(i, i + 4).map(async x => {
      try {
        const r = parsePage(await get(`${B}/PressReleasePage.aspx?PRID=${x.p}`));
        // तस्वीर वाली या बहुत छोटी release छोड़ो: app में पढ़ने लायक कुछ नहीं होगा
        if (!r || !r.d || !r.t || r.x.join(' ').length < 300) return;
        items.push({ t: r.t, l: `${B}/PressReleasePage.aspx?PRID=${x.p}`, s: g === 'hi' ? 'PIB, भारत सरकार' : 'PIB, Government of India', m: r.m, d: r.d, c: pick(r.t) || pick(x.t), g, p: x.p });
        have.add(x.p); text[x.p] = r.x; n++;
      } catch (e) { bad++; console.warn('pib', x.p, e.message); }
    }));
  }
  items.sort((a, b) => b.d - a.d); items.length = Math.min(items.length, max);
  const keepT = {}; for (const i of items) if (text[i.p]) keepT[i.p] = text[i.p];
  return { items: items.filter(i => keepT[i.p]), text: keepT, added: n };
}
