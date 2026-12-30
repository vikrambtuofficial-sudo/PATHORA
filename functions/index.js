// ConsultBaat Cloud Functions: Razorpay online payment
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { buildItem, BadInput, checkPaymentSig, checkWebhookSig, fulfill } = require('./core');

initializeApp();
const db = getFirestore();
const KEY_ID = defineSecret('RAZORPAY_KEY_ID');
const KEY_SECRET = defineSecret('RAZORPAY_KEY_SECRET');
const HOOK_SECRET = defineSecret('RAZORPAY_WEBHOOK_SECRET');
const REGION = 'asia-south1';
const API = process.env.RZP_API || 'https://api.razorpay.com';

// 1) Student asks to pay: we create a Razorpay order for the right price.
exports.rzpOrder = onCall({ region: REGION, secrets: [KEY_ID, KEY_SECRET] }, async req => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Login first');
  const site = (await db.doc('site/settings').get()).data() || {};
  if (!site.rzpOn) throw new HttpsError('failed-precondition', 'Online payment is off');
  let it;
  try { it = buildItem(req.data || {}, site); } catch (e) {
    if (e instanceof BadInput) throw new HttpsError('invalid-argument', 'Bad ' + e.message);
    throw e;
  }
  const keyId = KEY_ID.value().trim(), secret = KEY_SECRET.value().trim();
  const r = await fetch(API + '/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(keyId + ':' + secret).toString('base64') },
    body: JSON.stringify({ amount: it.amt * 100, currency: 'INR', receipt: ('p_' + uid.slice(0, 10) + '_' + Date.now()).slice(0, 40), notes: { uid, kind: it.kind, item: it.label } }),
  });
  if (!r.ok) { console.error('razorpay order failed', r.status, await r.text()); throw new HttpsError('unavailable', 'Payment gateway error'); }
  const order = await r.json();
  const name = String((req.auth.token && req.auth.token.name) || '').slice(0, 80);
  await db.doc('rzp/' + order.id).set({ ...it, uid, name, status: 'created', at: Date.now() });
  return { orderId: order.id, amount: order.amount, currency: 'INR', keyId, label: it.label };
});

// 2) Checkout finished in the browser: check Razorpay's signature, then give the student what they paid for.
exports.rzpVerify = onCall({ region: REGION, secrets: [KEY_SECRET] }, async req => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Login first');
  const { orderId, paymentId, signature } = req.data || {};
  if (typeof orderId !== 'string' || typeof paymentId !== 'string' || !/^order_\w+$/.test(orderId))
    throw new HttpsError('invalid-argument', 'Bad payment data');
  const o = await db.doc('rzp/' + orderId).get();
  if (!o.exists || o.data().uid !== uid) throw new HttpsError('not-found', 'Order not found');
  if (!checkPaymentSig(KEY_SECRET.value().trim(), orderId, paymentId, signature))
    throw new HttpsError('permission-denied', 'Payment could not be verified');
  const res = await fulfill(db, FieldValue, orderId, paymentId);
  if (!res.ok) throw new HttpsError('failed-precondition', res.why);
  return res;
});

// 3) Razorpay webhook (backup): works even if the student closes the app right after paying.
exports.rzpWebhook = onRequest({ region: REGION, secrets: [HOOK_SECRET] }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('POST only');
  const raw = req.rawBody ? req.rawBody.toString('utf8') : '';
  if (!checkWebhookSig(HOOK_SECRET.value().trim(), raw, req.get('x-razorpay-signature'))) return res.status(400).send('bad signature');
  const ev = req.body || {};
  const p = ev.payload && ev.payload.payment && ev.payload.payment.entity;
  if ((ev.event === 'payment.captured' || ev.event === 'order.paid') && p && p.order_id && p.status === 'captured') {
    const r = await fulfill(db, FieldValue, p.order_id, p.id, p.amount);
    if (!r.ok) console.warn('webhook not applied', p.order_id, r.why);
  }
  res.status(200).send('ok');
});
