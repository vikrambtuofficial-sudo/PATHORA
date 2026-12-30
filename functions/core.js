// Razorpay payment logic (server). Prices always come from site/settings, never from the browser.
const crypto = require('crypto');

const CATS = ['school', 'grad', 'pro'];
const TOPICS = ['Which coaching should I join', 'Preparing for government jobs', 'Just general guidance'];
const DEF_PRICE = { school: { chat: 19, video: 19 }, grad: { chat: 49, video: 49 }, pro: { chat: 99, video: 99 } };
const TOPUP_MIN = 10, TOPUP_MAX = 50000;

const pick = (site, cat, kind) => {
  const p = ((site && site.prices) || {})[cat];
  return p && p[kind] != null && p[kind] !== '' ? +p[kind] : DEF_PRICE[cat][kind];
};
const str = (v, n) => String(v == null ? '' : v).slice(0, n);

class BadInput extends Error {}

// Works out what is being bought and its price from the request + site settings.
function buildItem(req, site) {
  const kind = req && req.kind;
  const lang = req && req.lang === 'hi' ? 'hi' : 'en';
  if (kind === 'topup') {
    const amt = Number(req.amt);
    if (!Number.isInteger(amt) || amt < TOPUP_MIN || amt > TOPUP_MAX) throw new BadInput('amount');
    return { kind, amt, label: 'Wallet Top-up', lang };
  }
  if (kind === 'chat' || kind === 'video') {
    if (!CATS.includes(req.cat)) throw new BadInput('cat');
    if (!TOPICS.includes(req.topic)) throw new BadInput('topic');
    const amt = pick(site, req.cat, kind);
    if (!(amt >= 1)) throw new BadInput('price');
    const it = { kind, amt, cat: req.cat, topic: req.topic, label: (kind === 'video' ? 'Video Call' : 'Chat') + ' session', lang };
    if (req.cons) { it.cons = str(req.cons, 80); it.consId = str(req.consId, 40); }
    return it;
  }
  if (kind === 'plan') {
    const P = (Array.isArray(site && site.plans) ? site.plans : []).find(p => p && p.n === req.plan);
    if (!P) throw new BadInput('plan');
    const amt = Math.round(Number(P.price)), days = Math.round(Number(P.days)) || 30;
    if (!(amt >= 1)) throw new BadInput('price');
    return { kind, amt, plan: str(P.n, 60), days, label: str(P.n, 60), lang };
  }
  throw new BadInput('kind');
}

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
function safeEq(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
// Checkout handler signature: HMAC(order_id|payment_id, key secret)
const checkPaymentSig = (secret, orderId, paymentId, sig) => safeEq(hmac(secret, orderId + '|' + paymentId), sig);
// Webhook signature: HMAC(raw body, webhook secret)
const checkWebhookSig = (secret, raw, sig) => safeEq(hmac(secret, raw), sig);

function jitsiLink(seed) {
  return 'https://meet.jit.si/ConsultBaat-' + String(seed || 'call').replace(/[^\w-]/g, '').slice(0, 24) + '-' + crypto.randomBytes(4).toString('hex');
}
const rupee = n => '₹' + Number(n).toLocaleString('en-IN');

// Marks the order paid and gives the student what they bought. Safe to call twice (checkout + webhook).
async function fulfill(db, FieldValue, orderId, paymentId, paidPaise) {
  const oref = db.doc('rzp/' + orderId);
  return db.runTransaction(async tx => {
    const os = await tx.get(oref);
    if (!os.exists) return { ok: false, why: 'no-order' };
    const o = os.data();
    if (o.status === 'paid') return { ok: true, kind: o.kind, already: true };
    if (paidPaise != null && Number(paidPaise) !== o.amt * 100) return { ok: false, why: 'amount' };
    const uid = o.uid, now = Date.now(), hi = o.lang === 'hi';
    const T = (en, h) => (hi ? h : en);
    const subRef = db.doc('subs/' + uid);
    const sub = o.kind === 'plan' ? await tx.get(subRef) : null;

    let msg;
    if (o.kind === 'topup') {
      tx.set(db.doc('wallet/' + uid), { bal: FieldValue.increment(o.amt), updated: now }, { merge: true });
      msg = T(`💰 ${rupee(o.amt)} paid online and added to your wallet, thank you! You can start a live chat / video call now.`,
        `💰 ${rupee(o.amt)} का online payment मिल गया और Wallet में जुड़ गया, धन्यवाद! अब आप Live Chat / Video Call शुरू कर सकते हैं।`);
    } else if (o.kind === 'plan') {
      const cur = sub.exists ? sub.data() : null;
      const from = cur && cur.until > now ? cur.until : now;
      tx.set(subRef, { plan: o.plan, amt: o.amt, utr: 'razorpay:' + paymentId, name: o.name || '', until: from + o.days * 86400000, updated: now, by: 'razorpay' });
      msg = T(`✅ ${rupee(o.amt)} paid online, thank you! Your plan "${o.plan}" is active for ${o.days} days.`,
        `✅ ${rupee(o.amt)} का online payment मिल गया, धन्यवाद! आपका Plan "${o.plan}" ${o.days} दिन के लिए चालू है।`);
    } else {
      const meta = { open: true, sessKind: 'paid', sessAt: now, cat: o.cat || '', topic: o.topic || '' };
      if (o.name) meta.name = o.name;
      if (o.cons) { meta.cons = o.cons; meta.consId = o.consId || ''; }
      tx.set(db.doc('chats/' + uid), meta, { merge: true });
      msg = T(`✅ ${rupee(o.amt)} paid online, thank you! Your ${o.kind === 'video' ? 'video call' : 'chat'} session is open.`,
        `✅ ${rupee(o.amt)} का online payment मिल गया, धन्यवाद! आपका ${o.kind === 'video' ? 'Video Call' : 'Chat'} सेशन चालू है।`);
      if (o.kind === 'video') {
        const link = jitsiLink(uid.slice(0, 8));
        tx.set(db.doc('reports/' + uid), { meet: link, updated: now }, { merge: true });
        msg += `\n📹 Video Call link: ${link}\n` + T('The team will tell you the time; join on this link then.', 'टीम आपको समय बताएगी, उसी समय इस link पर जुड़ें।');
      }
    }
    tx.set(db.collection('chats/' + uid + '/msgs').doc(), { t: msg.slice(0, 1000), by: 't', at: now, from: 'razorpay' });
    tx.set(db.doc('chats/' + uid), { last: msg.slice(0, 120), lastAt: now, lastBy: 't', seenT: now }, { merge: true });
    tx.update(oref, { status: 'paid', paymentId, paidAt: now });
    return { ok: true, kind: o.kind };
  });
}

module.exports = { buildItem, BadInput, checkPaymentSig, checkWebhookSig, hmac, fulfill, TOPICS, DEF_PRICE };
