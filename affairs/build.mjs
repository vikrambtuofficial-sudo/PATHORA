// Daily Current Affairs PDF: node affairs/build.mjs 2026-12-30  →  affairs/pdf/<date>-hi.pdf और -en.pdf
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const day = process.argv[2], dir = new URL('.', import.meta.url), D = JSON.parse(readFileSync(new URL(`data/${day}.json`, dir)));
const U = 'https://consultbaat.com/', esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const css = `@font-face{font-family:M;src:url(fonts/Mukta-Regular.ttf)}@font-face{font-family:M;src:url(fonts/Mukta-SemiBold.ttf);font-weight:600}@font-face{font-family:M;src:url(fonts/Mukta-ExtraBold.ttf);font-weight:800}@font-face{font-family:O;src:url(fonts/Outfit.ttf);font-weight:100 900}
@page{size:210mm 297mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font:400 13.5pt/1.45 M;color:#101a35;-webkit-print-color-adjust:exact}a{color:inherit;text-decoration:none}
.p{width:210mm;height:297mm;position:relative;overflow:hidden;break-after:page;background:#fff}.p:last-child{break-after:auto}
.hd{position:absolute;top:0;left:0;right:0;height:17mm;padding:0 15mm;display:flex;align-items:center;justify-content:space-between;background:#06194a;color:#fff;font:600 11pt O,M}.hd img{height:10mm;display:block}
.ft{position:absolute;bottom:0;left:0;right:0;height:13mm;padding:0 15mm;display:flex;align-items:center;justify-content:space-between;font:600 10.5pt O,M;color:#06194a;border-top:.4mm solid #ffa312}
.b{position:absolute;top:23mm;bottom:16mm;left:15mm;right:15mm}
.mast{background:#06194a;color:#fff;margin:-23mm -15mm 6mm;padding:13mm 15mm 9mm}.mast img{height:17mm;display:block;margin-bottom:8mm}.mast h1{font:800 33pt/1.15 O,M}.mast p{font:600 15pt/1.3 O,M;color:#ffa312;margin-top:1.5mm}
h2{font:800 17pt/1.2 O,M;color:#06194a;border-bottom:.9mm solid #ffa312;padding-bottom:1.2mm;margin:1mm 0 4mm}
.i{padding-bottom:5mm;display:flex;gap:4mm}.i>div{flex:1}.i>b{font:800 19pt/1.1 O;color:#b34a00;width:10mm;flex:none}h3{font:800 15pt/1.28 O,M;color:#06194a;margin-bottom:1mm}
li{margin:0 0 .6mm 5mm}.k{background:#fff3dc;border-radius:2mm;padding:1.6mm 3.5mm;margin-top:1.6mm;font-weight:600;font-size:12.5pt}.k b{color:#b34a00;font-weight:800}.s{font-size:10pt;color:#5a6278;margin-top:1mm}.s a{text-decoration:underline}
table{width:100%;border-collapse:collapse;margin-bottom:3mm}td{padding:2.2mm 2mm;border-bottom:.3mm solid #dfe2ea;font-size:12.5pt;vertical-align:top}td:first-child{font-weight:800;width:48mm;color:#06194a}td:last-child{width:46mm;font-size:11pt;color:#5a6278}
.q{padding-bottom:4mm}.q p{font-weight:800;color:#06194a}.q div{display:grid;grid-template-columns:1fr 1fr;gap:0 6mm;padding-left:7mm}.an{background:#eef1f8;border-radius:2mm;padding:3mm 4mm;font-weight:600}
.ad{background:#06194a;color:#fff;padding:22mm 18mm}.ad h1{font:800 40pt/1.12 O,M;margin-top:14mm}.ad h1 span{color:#ffa312}.ad ul{list-style:none;margin-top:9mm;width:88mm}.ad li{margin:0 0 4.5mm;font:600 15pt/1.32 O,M}.ad li small{display:block;font:400 12.5pt/1.35 M;color:#cdd5ea}
.ph{position:absolute;right:16mm;top:98mm;width:66mm;height:126mm;border:2mm solid #000a26;border-radius:9mm;overflow:hidden;transform:rotate(4deg)}.ph img{width:100%;height:100%;object-fit:cover;object-position:top}
.cta{position:absolute;left:0;right:0;bottom:0;background:#ffa312;color:#06194a;padding:8mm 18mm 6mm}.cta .r{display:flex;gap:9mm;align-items:center}.qr{background:#fff;border-radius:4mm;padding:1.5mm;width:40mm;flex:none}.qr img{width:100%;display:block}.btn{display:inline-block;background:#06194a;color:#fff;font:800 19pt/1.2 O,M;padding:4mm 9mm;border-radius:20mm;margin:2.5mm 0}.sm{font-size:9.5pt;line-height:1.35;margin-top:4mm}`;
const L = {
  hi: { t: 'आज का करेंट अफेयर्स', k: 'याद रखें:', s: 'स्रोत', jobs: 'परीक्षा और नौकरी', jn: 'तारीखें ख़बरों से ली गई हैं। Form भरने से पहले आधिकारिक website पर ज़रूर देखें।', quiz: 'आज के 10 सवाल', ans: 'उत्तर', app: 'App डाउनलोड करें', foot: 'उलझन है? बात करिए।',
    h: 'पढ़ाई हो रही है।<br><span>रास्ता साफ़ है?</span>', f: [['ConsultBaat AI से बात', 'पहले सुनता है, फिर रास्ता सुझाता है'], ['करियर Experts से Chat', 'अपने field का expert चुनें'], ['58 छोटे टेस्ट', 'नतीजा तुरंत'], ['300+ guides', 'हिंदी और English में'], ['परीक्षा और नौकरी की ख़बरें', 'स्रोत के link के साथ']], c: 'Scan करें या button दबाएँ। शुरुआत मुफ़्त है।', d: 'ConsultBaat एक निजी सेवा है, सरकारी app नहीं। ख़बरें PIB और सार्वजनिक समाचार स्रोतों से लेकर अपने शब्दों में लिखी गई हैं। कोई गलती दिखे तो app में बताएँ।' },
  en: { t: 'Daily Current Affairs', k: 'Remember:', s: 'Source', jobs: 'Exams and jobs', jn: 'Dates are taken from news reports. Check the official website before you apply.', quiz: '10 questions for today', ans: 'Answers', app: 'Download the app', foot: 'Confused? Let’s talk.',
    h: 'You are studying.<br><span>Is your path clear?</span>', f: [['Talk to ConsultBaat AI', 'It listens first, then suggests a path'], ['Chat with career experts', 'Choose an expert in your field'], ['58 short tests', 'Get your result at once'], ['300+ guides', 'In Hindi and English'], ['Exam and job news', 'With a link to the source']], c: 'Scan the code or tap the button. Free to start.', d: 'ConsultBaat is a private service, not a government app. News is taken from PIB and public news sources and written in our own words. If you see a mistake, tell us in the app.' } };
const br = await chromium.launch();
for (const [n, l] of ['hi', 'en'].entries()) {
  const T = L[l], date = new Date(day + 'T00:00:00Z').toLocaleDateString(l + '-IN', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' });
  const logo = '../consultbaat/logo/logo-white.svg'; let c = 0;
  const bl = [`<div class="mast"><a href="${U}"><img src="${logo}"></a><h1>${T.t}</h1><p>${date}</p></div>`];
  for (const s of D.sections) s.items.forEach((x, i) => bl.push((i ? '' : `<h2>${esc(s.t[n])}</h2>`) + `<div class="i"><b>${++c}</b><div><h3>${esc(x.h[n])}</h3><ul>${x.p[n].map(y => `<li>${esc(y)}</li>`).join('')}</ul><div class="k"><b>${T.k}</b> ${esc(x.k[n])}</div><div class="s">${T.s}: <a href="${esc(x.u)}">${esc(x.s)}</a></div></div></div>`));
  if (D.jobs?.length) bl.push(`<h2>${T.jobs}</h2><table>${D.jobs.map(j => `<tr>${j[n].map(y => `<td>${esc(y)}</td>`).join('')}</tr>`).join('')}</table><div class="s" style="margin-bottom:6mm">${T.jn}</div>`);
  D.quiz.forEach((q, i) => bl.push((i ? '' : `<h2>${T.quiz}</h2>`) + `<div class="q"><p>${i + 1}. ${esc(q[n][0])}</p><div>${q[n].slice(1).map((o, j) => `<span>(${'ABCD'[j]}) ${esc(o)}</span>`).join('')}</div></div>`));
  bl.push(`<div class="an">${T.ans}: ${D.quiz.map((q, i) => `${i + 1}-${'ABCD'[q[2]]}`).join(', ')}</div>`);
  const ad = `<div class="p ad"><img src="${logo}" style="height:21mm"><h1>${T.h}</h1><ul>${T.f.map(f => `<li>${f[0]}<small>${f[1]}</small></li>`).join('')}</ul><div class="ph"><img src="app-home-${l}.png"></div><div class="cta"><div class="r"><a class="qr" href="${U}"><img src="qr.svg"></a><div><div style="font:600 14pt/1.3 O,M">${T.c}</div><a class="btn" href="${U}">${T.app}</a><div style="font:700 15pt O">consultbaat.com</div></div></div><p class="sm">${T.d}</p></div></div>`;
  const f = new URL(`.tmp-${l}.html`, dir); writeFileSync(f, `<!DOCTYPE html><html lang="${l}"><meta charset="utf-8"><title>ConsultBaat ${T.t} ${day}</title><style>${css}</style><body></body></html>`);
  const p = await br.newPage(); await p.goto(f.href);
  await p.evaluate(async ({ bl, ad, T, U, logo, date }) => {
    await Promise.all([...document.fonts].map(x => x.load())); let b, pg = 0;
    const add = () => { pg++; document.body.insertAdjacentHTML('beforeend', `<div class="p">${pg > 1 ? `<div class="hd"><a href="${U}"><img src="${logo}"></a><span>${T.t} · ${date}</span></div>` : ''}<div class="b"></div><div class="ft"><a href="${U}">${T.foot} <u>consultbaat.com</u></a><span>${pg}</span></div></div>`); b = document.body.lastElementChild.querySelector('.b'); };
    const put = h => { const w = document.createElement('div'); w.innerHTML = h; b.append(w); return w; };
    add(); for (const h of bl) { const w = put(h); if (b.scrollHeight > b.clientHeight + 1 && b.children.length > 1) { w.remove(); add(); put(h); } }
    document.body.insertAdjacentHTML('beforeend', ad); await Promise.all([...document.images].map(i => i.decode()));
  }, { bl, ad, T, U, logo, date });
  await p.pdf({ path: new URL(`pdf/${day}-${l}.pdf`, dir).pathname, preferCSSPageSize: true, printBackground: true }); rmSync(f);
}
await br.close();
