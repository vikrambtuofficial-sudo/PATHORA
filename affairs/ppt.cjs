// साल के PIB संकलन की PPT, उसी data/year/YYYY.json से जिससे PDF बनती है
//   npm install pptxgenjs किसी बाहर के folder में करें (repo में नहीं), फिर
//   NODE_PATH=<वह folder>/node_modules:$(npm root -g) node affairs/ppt.cjs 2026
// बनाता है: affairs/pdf/y-2026-hi.pptx और -en.pptx। हिंदी का font Nirmala UI है, जो Windows और Office में होता है।
const fs = require('fs'), path = require('path'), Pptx = require('pptxgenjs'), { chromium } = require('playwright');
const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
const year = process.argv[2], R = path.join(__dirname, '..');
if (!/^\d{4}$/.test(year || '')) throw Error('साल दें, जैसे 2026');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, `data/year/${year}.json`)));
const SITE = 'https://consultbaat.com/', LOGO = path.join(R, 'consultbaat/logo/logo-white.png'), LOGO2 = path.join(R, 'consultbaat/logo/logo.png');
const TX = {
  hi: { t: `${year} ईयरली PIB करंट अफेयर्स`, sub: 'ईयरली PIB कंपाइलेशन: UPSC, RAS और PCS के लिए', cnt: (a, b, c, d) => [[a, 'मुख्य विषय'], [b, 'छोटी ख़बरें'], [c, 'Mains उत्तर'], [d, 'Prelims सवाल']], toc: 'इस PPT में क्या है', why: 'ख़बर में क्यों', st: 'Static भाग', rv: 'दोहराने के लिए', src: 'स्रोत', qk: 'बाकी ख़बरें, संक्षेप में', mq: 'Mains उत्तर लेखन', qz: 'Prelims के सवाल', ans: 'उत्तर', n: 'विषय', end: 'पढ़ाई हो रही है। रास्ता साफ़ है?', f: [['ConsultBaat AI से बात', 'पहले सुनता है, फिर रास्ता सुझाता है'], ['रोज़ का करंट अफेयर्स', 'हिंदी और English PDF, मुफ़्त'], ['राजस्थान की अलग PDF', 'RAS की तैयारी के लिए'], ['पुराने साल के पेपर', 'UPSC, RAS और बाकी परीक्षाएँ']], app: 'App खोलें: consultbaat.com', note: 'ConsultBaat एक निजी सेवा है, सरकारी app नहीं। ख़बरें PIB से लेकर अपने शब्दों में लिखी गई हैं।' },
  en: { t: `${year} Yearly PIB Current Affairs`, sub: 'Yearly PIB compilation for UPSC, RAS and PCS', cnt: (a, b, c, d) => [[a, 'main topics'], [b, 'short news items'], [c, 'Mains answers'], [d, 'Prelims questions']], toc: 'What is in this deck', why: 'Why in news', st: 'Static portion', rv: 'Quick revision', src: 'Source', qk: 'Other news in brief', mq: 'Mains answer writing', qz: 'Prelims questions', ans: 'Answer', n: 'topics', end: 'You are studying. Is your path clear?', f: [['Talk to ConsultBaat AI', 'It listens first, then suggests a path'], ['Daily current affairs', 'Free PDFs in Hindi and English'], ['A separate Rajasthan PDF', 'For RAS preparation'], ['Previous year papers', 'UPSC, RAS and other exams']], app: 'Open the app: consultbaat.com', note: 'ConsultBaat is a private service, not a government app. News is taken from PIB and written in our own words.' }
};
const COL = { dk1: '1B2240', lt1: 'FFFFFF', dk2: '06194A', lt2: 'E8EEFB', accent1: 'FFA312', accent2: '1C3F94', accent3: 'FFF3DC', accent4: 'E3F3E6', accent5: 'B45309', accent6: '5B678C', hlink: '1C3F94', folHlink: '5B678C' };

(async () => {
  const br = await chromium.launch(), pg = await br.newPage();
  for (const l of ['hi', 'en']) {
    const T = TX[l], n = l === 'hi' ? 0 : 1, FONT = l === 'hi' ? 'Nirmala UI' : 'Calibri', lang = l === 'hi' ? 'hi-IN' : 'en-IN';
    await pg.setContent(`<style>div{position:absolute;white-space:pre-wrap;font-family:${l === 'hi' ? '"Noto Sans Devanagari","Noto Sans"' : 'Carlito'}}</style><div id="m"></div>`);
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), runs = (s, o = {}) => String(s).split('**').map((t, i) => [t, i % 2]).filter(x => x[0]).map(([t, b]) => ({ text: t, options: { ...o, lang, ...(b ? { bold: true } : {}) } }));
    // असली ऊँचाई (इंच) browser से नापो; थोड़ी जगह फ़ालतू रखो
    const H = async (s, w, pt, bold) => (await pg.evaluate(([h, w, pt, b]) => { const m = document.getElementById('m'); m.style.cssText = `width:${w * 96}px;font-size:${pt * 96 / 72}px;font-weight:${b ? 700 : 400}`; m.innerHTML = h; return m.getBoundingClientRect().height / 96; }, [esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), w * .96, pt, bold])) * 1.04;
    const P = new Pptx(), C = P.SchemeColor; P.layout = 'LAYOUT_WIDE'; P.title = T.t; P.author = 'ConsultBaat'; P.company = 'ConsultBaat'; P.theme = { headFontFace: FONT, bodyFontFace: FONT };
    const ph = (name, type, x, y, w, h, o) => ({ placeholder: { options: { name, type, x, y, w, h, margin: 0, ...o }, text: '' } });
    const foot = (x, w, color) => ({ text: { text: 'consultbaat.com', options: { x, y: 7.02, w, h: .28, fontSize: 11, color, margin: 0, isTextBox: true } } });
    P.defineSlideMaster({ title: 'Cover', background: { color: C.text2 }, objects: [{ image: { path: LOGO, x: .8, y: .7, w: 2.9, h: 2.9 / LR(LOGO) } }, ph('title', 'title', .8, 2.5, 7.4, 1.9, { fontSize: 44, bold: true, color: C.background1, align: 'left', valign: 'top' }), ph('body', 'body', .8, 4.5, 7.2, 1.1, { fontSize: 20, color: C.accent1, align: 'left', valign: 'top' })] });
    P.defineSlideMaster({ title: 'Section', background: { color: C.text2 }, slideNumber: { x: 12.2, y: 7.02, w: .6, h: .28, fontSize: 11, color: C.background2, align: 'right' }, objects: [ph('title', 'title', .8, 1.9, 4.6, 2.6, { fontSize: 38, bold: true, color: C.background1, align: 'left', valign: 'top' }), foot(.8, 3, C.background2)] });
    P.defineSlideMaster({ title: 'Topic', background: { color: C.background1 }, slideNumber: { x: 12.2, y: 7.02, w: .6, h: .28, fontSize: 11, color: C.accent6, align: 'right' }, objects: [{ rect: { x: 0, y: 0, w: 4.55, h: 7.5, fill: { color: C.text2 } } }, ph('title', 'title', .5, .9, 3.65, 2.1, { fontSize: 25, bold: true, color: C.background1, align: 'left', valign: 'top' }), foot(.5, 3, C.background2)] });
    P.defineSlideMaster({ title: 'Content', background: { color: C.background1 }, slideNumber: { x: 12.2, y: 7.02, w: .6, h: .28, fontSize: 11, color: C.accent6, align: 'right' }, objects: [{ image: { path: LOGO2, x: 11.35, y: .42, w: 1.45, h: 1.45 / LR(LOGO2) } }, ph('title', 'title', .5, .4, 10.5, .85, { fontSize: 26, bold: true, color: C.text2, align: 'left', valign: 'middle' }), foot(.5, 3, C.accent6)] });
    const text = (s, t, x, y, w, h, o = {}) => s.addText(Array.isArray(t) ? t : runs(t), { x, y, w, h, margin: 0, isTextBox: true, valign: 'top', align: 'left', color: C.text1, lang, ...o });
    const box = (s, x, y, w, h, c, name) => s.addShape(P.ShapeType.roundRect, { x, y, w, h, fill: { color: c }, line: { color: c, width: 0 }, rectRadius: .08, objectName: name });
    const list = (a, plain) => a.flatMap((x, i) => { const r = runs(x), L = r.length - 1; r.forEach(y => { if (!plain) y.options.bullet = { indent: 14 }; y.options.paraSpaceAfter = 5; }); if (i < a.length - 1) r[L].options.breakLine = true; return r; });
    const listH = async (a, w, pt) => { let h = 0; for (const x of a) h += await H(x, w - .2, pt) + .07; return h; };
    const cols = (tb, w) => { const k = tb[0].map((_, c) => Math.min(60, Math.max(7, ...tb.map(r => String(r[c]).length)))), q = k.map(x => x ** .62), S = q.reduce((a, b) => a + b); return q.map(x => x / S * w); };
    // हर हिस्से की ऊँचाई
    const size = async (b, w, pt) => {
      const hh = b.h ? await H(b.h, w, pt + 3, 1) + .1 : 0;
      if (b.ul) return hh + await listH(b.ul, w - .4, pt) + .28;
      if (b.tb) { const cw = cols(b.tb, w); b.rh = []; for (const [i, r] of b.tb.entries()) { let m = 0; for (const [c, x] of r.entries()) m = Math.max(m, await H(x, cw[c] - .22, pt, !i || !c)); b.rh.push(m + .14); } return hh + b.rh.reduce((a, x) => a + x); }
      if (b.flow) { const k = w > 7 && b.flow.length === 3 ? 3 : 2, bw = (w - (k - 1) * .45) / k; b.k = k; b.fh = []; for (let i = 0; i < b.flow.length; i += k) { let m = 0; for (const f of b.flow.slice(i, i + k)) m = Math.max(m, await H(f[0], bw - .3, pt + 1, 1) + await H(f[1], bw - .3, pt) + .32); b.fh.push(m); } return hh + b.fh.reduce((a, x) => a + x) + (b.fh.length - 1) * .15; }
      if (b.bar) return hh + .5 * b.bar.length + .25;
    };
    const draw = async (s, b, x, y, w, pt) => {
      const tot = await size(b, w, pt); let y0 = y; const hh = b.h ? await H(b.h, w, pt + 3, 1) + .1 : 0;
      if (b.ul) { box(s, x, y, w, tot, b.c || C.background2, 'Card'); if (b.h) text(s, runs(b.h), x + .2, y + .12, w - .4, hh - .08, { fontSize: pt + 3, bold: true, color: b.hc || C.text2 }); text(s, list(b.ul, b.plain), x + .2, y + hh + .14, w - .4, tot - hh - .2, { fontSize: pt }); return tot; }
      if (b.h) text(s, runs(b.h), x, y, w, hh - .08, { fontSize: pt + 3, bold: true, color: C.text2 }); y0 += hh;
      if (b.tb) s.addTable(b.tb.map((r, i) => r.map((c, k) => ({ text: String(c), options: { bold: !i || !k, lang, color: i ? C.text1 : C.background1, fill: { color: i ? (i % 2 ? C.background1 : C.background2) : C.text2 } } }))), { x, y: y0, w, colW: cols(b.tb, w), rowH: b.rh, fontSize: pt, valign: 'middle', align: 'left', margin: [.05, .1, .05, .1], border: { type: 'solid', pt: .75, color: 'C9D3EC' }, objectName: 'Table' });
      if (b.flow) { const k = b.k, bw = (w - (k - 1) * .45) / k; for (let r = 0, i = 0; r < b.fh.length; r++) { for (let c = 0; c < k && i < b.flow.length; c++, i++) { const f = b.flow[i], on = i === b.on, X = x + c * (bw + .45), h1 = await H(f[0], bw - .3, pt + 1, 1); box(s, X, y0, bw, b.fh[r], on ? C.accent1 : C.background2, 'Step'); text(s, runs(f[0]), X + .15, y0 + .12, bw - .3, h1, { fontSize: pt + 1, bold: true, color: C.text2 }); text(s, runs(f[1]), X + .15, y0 + .14 + h1, bw - .3, b.fh[r] - h1 - .2, { fontSize: pt }); if (c < k - 1 && i < b.flow.length - 1) s.addShape(P.ShapeType.rightArrow, { x: X + bw + .09, y: y0 + b.fh[r] / 2 - .13, w: .27, h: .26, fill: { color: C.accent2 }, line: { color: C.accent2, width: 0 }, objectName: 'Arrow' }); } y0 += b.fh[r] + .15; } }
      if (b.bar) { const a = [...b.bar].reverse(); s.addChart(P.ChartType.bar, [{ name: b.h, labels: a.map(z => z[0]), values: a.map(z => z[1]) }], { x, y: y0, w, h: .5 * a.length + .2, barDir: 'bar', barGapWidthPct: 45, chartColors: [COL.accent2], showValue: true, dataLabelFormatCode: 'General"%"', dataLabelPosition: 'outEnd', dataLabelFontSize: 14, dataLabelColor: C.text1, dataLabelFontFace: '+mn-lt', catAxisLabelFontSize: 14, catAxisLabelColor: C.text1, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valAxisMinVal: 0, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false, altText: b.h + ': ' + b.bar.map(z => z.join(' ')).join('%, ') + '%' }); }
      return tot;
    };
    const TOP = 1.5, FULL = 5.35, G = .3;
    let sec = '';
    const slide = (m, title) => { const s = P.addSlide({ masterName: m, sectionTitle: sec }); s.addText(runs(title), { placeholder: 'title', lang }); return s; };
    const section = t => { sec = t; P.addSection({ title: t }); };
    // बचे हिस्से दो columns में; जो न समाए वह अगली slide पर
    const pack = async (title, blocks, note) => {
      const pages = [];
      for (const b of blocks) {
        let p = pages.at(-1); const h = await size(b, 6, 14);
        if (h > FULL) { if (!b.ul || b.ul.length < 2) { if (await size(b, 12.33, 14) > FULL) throw Error('बहुत लंबा: ' + title); pages.push({ full: b }); continue; } }
        const fit = p?.c && [0, 1].filter(i => p.h[i] + h <= FULL).sort((a, c) => p.h[a] - p.h[c] || a - c)[0];
        if (fit === undefined || fit === false) { p = { c: [[], []], h: [0, 0] }; pages.push(p); p.c[0].push(b); p.h[0] = h + G; } else { p.c[fit].push(b); p.h[fit] += h + G; }
      }
      for (const p of pages) {
        const s = slide('Content', title); if (note) s.addNotes(note);
        const one = p.full || (p.c[0].length === 1 && !p.c[1].length && p.c[0][0]);
        if (one && one.ul && one.ul.length > 1) {
          const a = one.ul, rows = Math.ceil(a.length / 2), HH = .5; let pt = 16, hs;
          for (pt of [20, 19, 18, 17, 16, 15, 14]) { hs = []; for (let i = 0; i < a.length; i += 2) hs.push(Math.max(await H(a[i], 5.5, pt), a[i + 1] ? await H(a[i + 1], 5.5, pt) : 0) + .5); if (hs.reduce((x, y) => x + y) + (rows - 1) * G <= FULL - HH) break; }
          text(s, one.h, .5, TOP - .1, 12, HH, { fontSize: 20, bold: true, color: C.accent2 }); let y = TOP + HH;
          for (let i = 0; i < a.length; i++) { const lone = i === a.length - 1 && !(i % 2), h = lone && a.length > 1 ? await H(a[i], 11.83, pt) + .5 : hs[i >> 1]; box(s, .5 + i % 2 * 6.33, y, lone ? 12.33 : 6, h, one.c || C.background2, 'Card'); text(s, runs(a[i]), .75 + i % 2 * 6.33, y + .22, lone ? 11.83 : 5.5, h - .4, { fontSize: pt }); if (i % 2) y += h + G; }
          continue;
        }
        const grid = one ? [[one]] : p.c, w = one ? 12.33 : 6; let pt = 14;
        for (const q of [18, 17, 16, 15]) { let ok = 1; for (const c of grid) { let t = -G; for (const b of c) t += await size(b, w, q) + G; if (t > FULL - (one ? .3 : 0)) ok = 0; } if (ok) { pt = q; break; } }
        for (const [i, c] of grid.entries()) { let y = TOP; for (const b of c) y += await draw(s, b, .5 + i * 6.33, y, w, pt) + G; }
      }
    };
    // पहली slide
    section(T.t);
    let s = slide('Cover', T.t); s.addText(runs(`${T.sub}\n${D.upto[n]}`), { placeholder: 'body', lang });
    T.cnt(D.topics.length, D.quick.length, D.mains.length, D.quiz.length).forEach(([a, b], i) => { const x = 8.7 + i % 2 * 2.05, y = 2.45 + (i >> 1) * 1.85; box(s, x, y, 1.85, 1.65, i % 3 ? C.accent2 : C.accent1, 'Count'); text(s, String(a), x, y + .18, 1.85, .8, { fontSize: 40, bold: true, align: 'center', color: i % 3 ? C.background1 : C.text2 }); text(s, b, x + .05, y + 1.02, 1.75, .5, { fontSize: 14, align: 'center', color: i % 3 ? C.background1 : C.text2 }); });
    const secs = []; D.topics.forEach((t, i) => { const k = t.sec[n]; if (secs.at(-1)?.k !== k) secs.push({ k, t: [] }); secs.at(-1).t.push({ ...t, no: i + 1 }); });
    s = slide('Content', T.toc);
    const toc = [...secs.map(x => [x.k, `${x.t.length} ${T.n}`]), [T.qk, String(D.quick.length)], [T.mq, String(D.mains.length)], [T.qz, String(D.quiz.length)]];
    for (const [i, [a, b]] of toc.entries()) { const x = .5 + i % 3 * 4.16, y = 1.6 + Math.floor(i / 3) * 1.32; box(s, x, y, 4, 1.14, C.background2, 'Part'); s.addShape(P.ShapeType.ellipse, { x: x + .2, y: y + .29, w: .56, h: .56, fill: { color: C.text2 }, line: { color: C.text2, width: 0 }, objectName: 'Number' }); text(s, String(i + 1), x + .2, y + .29, .56, .56, { fontSize: 16, bold: true, color: C.accent1, align: 'center', valign: 'middle' }); text(s, [...runs(a, { bold: true, breakLine: true }), ...runs(b, { color: C.accent6 })], x + .95, y + .08, 2.9, .98, { fontSize: 15, valign: 'middle' }); }
    const divider = async (t, items) => { section(t); const s = slide('Section', t); const many = items.length > 7, k = many ? 14 : 16, r = []; items.forEach((x, i) => { const a = runs(x, { paraSpaceAfter: many ? 5 : 11 }); if (i < items.length - 1) a.at(-1).options.breakLine = true; r.push(...a); }); let h = 0; for (const x of items) h += await H(x, 6.1, k) + (many ? .07 : .155); if (h > 5.9) throw Error('सूची लंबी: ' + t); const y = Math.max(.7, 3.6 - h / 2); box(s, 5.9, y - .25, 6.9, h + .5, C.accent2, 'List'); text(s, r, 6.25, y, 6.2, h, { fontSize: k, color: C.background1 }); };
    for (const S of secs) {
      await divider(S.k, S.t.map(t => `**${t.no}.** ${t[l].h}`));
      for (const t of S.t) {
        const y = t[l], ttl = `${t.no}. ${y.h}`, note = `${T.src}: ${t.s}\n${t.u}`, s = slide('Topic', ttl); s.addNotes(note);
        text(s, y.tag, .5, .48, 3.65, .32, { fontSize: 13, bold: true, color: C.accent1 });
        let Y = .9 + await H(ttl, 3.65, 25, 1) + .2, why = y.why.join(' '), wp = 15, hw, hr;
        for (wp of [16, 15, 14]) { hw = await H(why, 3.65, wp); hr = await listH(y.rv, 3.25, 14) + .62; if (Y + .36 + hw + .25 + hr < 6.6) break; }
        const side = Y + .36 + hw + .2 + hr <= 6.72;  // न समाए तो दोहराने वाला हिस्सा आख़िर में जाता है
        text(s, T.why, .5, Y, 3.65, .32, { fontSize: 14, bold: true, color: C.accent1 }); text(s, runs(why), .5, Y + .36, 3.65, hw, { fontSize: wp, color: C.background1 });
        const ry = 6.68 - hr; if (side) { box(s, .35, ry, 3.9, hr, C.accent3, 'Revision'); text(s, T.rv, .55, ry + .12, 3.5, .32, { fontSize: 15, bold: true, color: C.accent5 }); text(s, list(y.rv), .55, ry + .48, 3.5, hr - .55, { fontSize: 14 }); }
        text(s, [{ text: `${T.src}: ${t.s}`, options: { hyperlink: { url: t.u }, lang, color: C.accent2 } }], 4.95, 7.02, 7, .28, { fontSize: 11 });
        const W = 7.85, B = [...y.b, { h: T.st, ul: y.st, hc: C.accent2 }, ...(side ? [] : [{ h: T.rv, ul: y.rv, c: C.accent3, hc: C.accent5 }])], HT = 6.3; let k = 1, pt = 14;
        const tall = async (k, q) => { let h = -G; for (const b of B.slice(0, k)) h += await size(b, W, q) + G; return h; };
        while (k < B.length && await tall(k + 1, 14) <= HT) k++;
        if (await tall(1, 14) > HT) throw Error('पहला हिस्सा लंबा: ' + ttl);
        for (const q of [18, 17, 16, 15]) if (await tall(k, q) <= HT) { pt = q; break; }
        let yy = .5; for (const b of B.slice(0, k)) yy += await draw(s, b, 4.95, yy, W, pt) + G;
        if (k < B.length) await pack(ttl, B.slice(k), note);
      }
    }
    // छोटी ख़बरें: हर slide पर 4
    section(T.qk);
    for (let i = 0; i < D.quick.length; i += 4) {
      const s = slide('Content', T.qk), g = D.quick.slice(i, i + 4); s.addNotes(g.map(q => `${q.h[n]}: ${q.u}`).join('\n'));
      let z, hs, r1, r2;
      for (z of [18, 17, 16, 15, 14]) { hs = []; for (const q of g) hs.push(await H(q.h[n], 5.6, z + 2, 1) + await H(q.p[n], 5.6, z) + await H(`${T.st}: ${q.st[n]}`, 5.6, z) + .5); r1 = Math.max(hs[0], hs[1] || 0); r2 = Math.max(hs[2] || 0, hs[3] || 0); if (r1 + r2 + .25 <= 5.45) break; }
      if (r1 + r2 + .25 > 5.45) throw Error('छोटी ख़बर लंबी ' + i);
      for (const [j, q] of g.entries()) { const x = .5 + j % 2 * 6.33, y = 1.45 + (j > 1 ? r1 + .25 : 0), h = j > 1 ? r2 : r1; box(s, x, y, 6, h, C.background2, 'News'); const h1 = await H(q.h[n], 5.6, z + 2, 1), h2 = await H(q.p[n], 5.6, z); text(s, q.h[n], x + .2, y + .13, 5.6, h1, { fontSize: z + 2, bold: true, color: C.text2 }); text(s, q.p[n], x + .2, y + .18 + h1, 5.6, h2, { fontSize: z }); text(s, runs(`**${T.st}:** ${q.st[n]}`), x + .2, y + .26 + h1 + h2, 5.6, h - h1 - h2 - .34, { fontSize: z, color: C.accent2 }); }
    }
    section(T.mq);
    for (const [i, M] of D.mains.entries()) await pack(`${T.mq} ${i + 1}`, [{ h: '', ul: [`**${M[l].q}**`], c: C.accent3, plain: 1 }, ...M[l].a.map(a => ({ h: a[0], ul: a[1] }))]);
    section(T.qz);
    const qh = async (i, q, z) => { const [a, o, e] = q[l]; let h = await H(`${i + 1}. ${a}`, 5.9, z + 1, 1) + .15; for (const [k, x] of o.entries()) h += await H(`(${'abcd'[k]}) ${x}`, 6, z) + .1; return h + .15 + await H(`${T.ans}: (a) ${e}`, 5.7, z) + .25; };
    for (let g0 = 0; g0 < D.quiz.length; g0 += 2) {
      const g = D.quiz.slice(g0, g0 + 2).map((q, i) => [g0 + i, q]), s = slide('Content', `${T.qz} ${g0 + 1}${g[1] ? '–' + (g0 + 2) : ''}`); let z, ok;
      for (z of [20, 19, 18, 17, 16, 15, 14]) { ok = true; for (const [i, q] of g) if (await qh(i, q, z) > 5.4) ok = false; if (ok) break; }
      if (!ok) throw Error('सवाल लंबा ' + (g0 + 1));
      for (const [j, [i, q]] of g.entries()) { const x = .5 + j * 6.33, [a, o, e] = q[l], a1 = `${i + 1}. ${a}`; let y = 1.5, h = await H(a1, 5.9, z + 1, 1); text(s, runs(a1), x, y, 6, h, { fontSize: z + 1, bold: true, color: C.text2 }); y += h + .15; for (const [k, w] of o.entries()) { const t = `(${'abcd'[k]}) ${w}`; h = await H(t, 6, z); text(s, t, x, y, 6, h, { fontSize: z }); y += h + .1; } const A = `**${T.ans}: (${'abcd'[q.a]})** ${e}`; h = await H(A, 5.7, z) + .25; y += .05; box(s, x, y, 6, h, C.accent4, 'Answer'); text(s, runs(A), x + .15, y + .12, 5.7, h - .18, { fontSize: z }); }
    }
    section('ConsultBaat');
    s = slide('Section', T.end);
    T.f.forEach(([a, b], i) => { const y = .75 + i * 1.12; box(s, 5.9, y, 4.1, .98, C.accent2, 'Feature'); text(s, [...runs(a, { bold: true, color: C.accent1, fontSize: 16, breakLine: true }), ...runs(b, { color: C.background1, fontSize: 14 })], 6.1, y + .05, 3.75, .88, { valign: 'middle' }); });
    s.addImage({ path: path.join(__dirname, `app-home-${l}.jpg`), x: 10.35, y: .75, w: 2.35, h: 2.35 / LR(path.join(__dirname, `app-home-${l}.jpg`)), sizing: undefined, altText: 'ConsultBaat app' });
    box(s, 5.9, 5.35, 4.1, .7, C.accent1, 'Button'); text(s, [{ text: T.app, options: { hyperlink: { url: SITE }, lang, bold: true, color: C.text2 } }], 6, 5.35, 3.9, .7, { fontSize: 16, align: 'center', valign: 'middle' });
    text(s, T.note, 5.9, 6.25, 4.1, .7, { fontSize: 11, color: C.background2 }); s.addImage({ path: LOGO, x: .8, y: .6, w: 2.4, h: 2.4 / LR(LOGO) });
    const out = path.join(__dirname, `pdf/y-${year}-${l}.pptx`); await P.writeFile({ fileName: out });
    // theme में अपने रंग, और देवनागरी के लिए वही font
    const z = await JSZip.loadAsync(fs.readFileSync(out));
    for (const f of Object.keys(z.files).filter(f => /^ppt\/theme\/theme\d+\.xml$/.test(f))) {
      let x = await z.file(f).async('string');
      x = x.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, `<a:clrScheme name="ConsultBaat">${Object.entries(COL).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme>`).replace(/<a:cs typeface=""\/>/g, `<a:cs typeface="${FONT}"/>`).replace(/(<a:font script="Deva" typeface=")[^"]*/g, `$1${FONT}`);
      z.file(f, x);
    }
    for (const f of Object.keys(z.files)) if (z.files[f].dir) delete z.files[f];
    fs.writeFileSync(out, await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
    console.log(l, 'slides', P.slides?.length, (fs.statSync(out).size / 1024 | 0) + ' KB');
  }
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
// तस्वीर का चौड़ाई/ऊँचाई अनुपात
function LR(f) { const b = fs.readFileSync(f); if (b[0] === 0x89) return b.readUInt32BE(16) / b.readUInt32BE(20); for (let i = 2; i < b.length;) { const m = b[i + 1], L = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC3) return b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5); i += 2 + L; } }
