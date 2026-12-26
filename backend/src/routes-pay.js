// Paying an order online through the gateway, and changing your mind about how to pay.
// An order becomes "paid" in one place only (settleGateway), whoever tells us first: the guest's phone or the gateway's webhook.
import { audit } from "./staff.js";
import { GATEWAY_ORDER, GATEWAY_PAYMENT, createGatewayOrder, fetchPayment, gatewayKey, gatewayOn, paymentSignatureOk, webhookSignatureOk } from "./gateway.js";
import { HttpError, json, readJson } from "./http.js";
import { notifyOwner } from "./notify.js";
import { afterPaid, reholdExpired } from "./routes-admin.js";
import { counterExpiry, limit, ownOrder } from "./routes-public.js";
import * as store from "./store.js";
import { rupees } from "./util.js";

const GATEWAY_USER = { id: -2, name: "Payment gateway", role: "system" };
const canPay = (o) => ["awaiting_payment", "expired"].includes(o.status) && !o.invoice_no;

// Opens (or re-opens) the gateway for this order. One gateway order per SEREN order, so it can't be paid twice by accident.
export async function startPayment(c) {
  const { env, params } = c;
  const body = await readJson(c.request);
  const o = await ownOrder(env, params[0], body.t);
  if (!gatewayOn(env)) throw new HttpError(503, "Online payment isn't switched on. Please pay at the counter.");
  if (o.invoice_no) throw new HttpError(409, "This order is already paid");
  if (!canPay(o)) throw new HttpError(409, "This order can't take a payment now.");
  await limit(env, c.request, "pay", 20, 600);
  let id = o.gateway_order_id;
  if (!id) {
    await env.DB.prepare("UPDATE orders SET gateway_order_id = ?1 WHERE id = ?2 AND gateway_order_id IS NULL").bind(await createGatewayOrder(env, o), o.id).run();
    id = (await store.getOrder(env.DB, o.code)).gateway_order_id; // two taps at once: both get the one that was saved
  }
  const settings = await store.getSettings(env.DB);
  return json({ gateway: { key: gatewayKey(env), orderId: id, amount: o.total, currency: "INR", name: settings.upiName || "SEREN" } });
}

// The phone says the payment went through: check the signature, then ask the gateway itself.
export async function finishPayment(c) {
  const { env, params } = c;
  const body = await readJson(c.request);
  const o = await ownOrder(env, params[0], body.t);
  await limit(env, c.request, "pay", 20, 600);
  const paymentId = String(body.paymentId || "");
  if (!gatewayOn(env) || !o.gateway_order_id || !GATEWAY_PAYMENT.test(paymentId) || !(await paymentSignatureOk(env, o.gateway_order_id, paymentId, String(body.signature || "")))) {
    throw new HttpError(400, "We couldn't confirm that payment. If money left your account, show this order at the counter.");
  }
  const paid = await settleGateway(c, o, await fetchPayment(env, paymentId));
  return json({ paid });
}

// The gateway's own message (order.paid / payment.captured), for when the guest closes the page right after paying.
export async function gatewayHook(c) {
  const { env, request } = c;
  if (!gatewayOn(env)) throw new HttpError(404, "Not found");
  if (Number(request.headers.get("Content-Length") || 0) > 65536) throw new HttpError(413, "Request too large");
  const raw = await request.text(); // the signature covers the exact bytes sent
  if (raw.length > 65536 || !(await webhookSignatureOk(env, raw, request.headers.get("X-Razorpay-Signature") || ""))) throw new HttpError(401, "Not allowed");
  let event;
  try { event = JSON.parse(raw); } catch { throw new HttpError(400, "Not JSON"); }
  const payment = event?.payload?.payment?.entity;
  if (!["order.paid", "payment.captured"].includes(event.event) || !payment || !GATEWAY_ORDER.test(String(payment.order_id))) return json({ ignored: true });
  const row = await env.DB.prepare("SELECT code FROM orders WHERE gateway_order_id = ?1").bind(payment.order_id).first();
  if (!row) return json({ ignored: true }); // another system's payment on the same gateway account
  await settleGateway(c, await store.getOrder(env.DB, row.code), payment);
  return json({ ok: true });
}

// Returns true once the order is paid by this payment. Safe to call again and again.
async function settleGateway(c, o, p) {
  const { env } = c;
  if (p.status !== "captured" || p.order_id !== o.gateway_order_id || p.amount !== o.total || p.currency !== "INR" || !GATEWAY_PAYMENT.test(String(p.id))) {
    throw new HttpError(409, "The payment hasn't gone through yet. Please wait a moment.");
  }
  const known = await env.DB.prepare("SELECT 1 FROM payments WHERE order_id = ?1 AND ref = ?2").bind(o.id, p.id).first();
  if (known) return true;
  const settings = await store.getSettings(env.DB);
  const kind = p.method === "upi" ? "upi" : "card"; // the bill itself says "Paid online"; the money is kept apart as "gateway"
  const result = await store.confirmPayment(env.DB, o, { method: kind, utr: null, prefix: settings.invoicePrefix, actor: GATEWAY_USER.name, payments: [{ method: "gateway", amount: o.total, ref: p.id }] });
  if (result === "ok") {
    await reholdExpired(env, o);
    const paid = await afterPaid(c, o.code, settings);
    c.ctx.waitUntil(notifyOwner(env, `Order ${o.day_no || o.code}: ${rupees(o.total)} paid online. ${o.mode === "dinein" ? `Dine in${o.table_no ? `, table ${o.table_no}` : ""}` : "Takeaway"} · ${o.customer_name}\n${paid.lines.map((l) => `${l.qty} × ${l.name}`).join("\n")}`));
    return true;
  }
  // The phone and the webhook can arrive together: the other one just saved this very payment.
  if (await env.DB.prepare("SELECT 1 FROM payments WHERE order_id = ?1 AND ref = ?2").bind(o.id, p.id).first()) return true;
  // Money came in for an order that was already paid at the counter or cancelled: someone must give it back.
  const told = await env.DB.prepare("SELECT 1 FROM order_events WHERE order_id = ?1 AND note LIKE ?2").bind(o.id, `%${p.id}%`).first();
  if (!told) {
    const now = await store.getOrder(env.DB, o.code);
    await store.addEvent(env.DB, o.id, now.status, `Extra online payment ${p.id} of ${rupees(p.amount)}: refund it in the gateway's dashboard`, GATEWAY_USER.name);
    await audit(env.DB, GATEWAY_USER, "extra payment", `${o.code} ${p.id} ${rupees(p.amount)}`, env);
    c.ctx.waitUntil(notifyOwner(env, `REFUND NEEDED: ${rupees(p.amount)} was paid online (${p.id}) for order ${o.code}, which is already ${now.invoice_no ? "paid" : "cancelled"}. Refund it in the gateway's dashboard.`));
  }
  return Boolean(o.invoice_no);
}

// "I'll pay at the counter instead", or the other way round. Only while nothing is paid.
export async function changePayAt(c) {
  const { env, params } = c;
  const body = await readJson(c.request);
  const o = await ownOrder(env, params[0], body.t);
  const counter = body.payAt === "counter";
  const settings = await store.getSettings(env.DB);
  if (!counter && !gatewayOn(env) && !settings.upiId) throw new HttpError(409, "Online payment isn't switched on. Please pay at the counter.");
  const res = await env.DB.prepare("UPDATE orders SET pay_at = ?1, expires_at = ?2, updated_at = ?3 WHERE id = ?4 AND status = 'awaiting_payment' AND day_no > 0")
    .bind(counter ? "counter" : "", counter ? counterExpiry(settings, o.collect_time ? { date: o.slot_date, time: o.collect_time } : null) : new Date(Date.now() + settings.paymentMinutes * 60000).toISOString(), new Date().toISOString(), o.id).run();
  if (!res.meta.changes) throw new HttpError(409, "This order can't be changed now.");
  await store.addEvent(env.DB, o.id, "awaiting_payment", counter ? "Will pay at the counter" : "Will pay online", "customer");
  return json({ ok: true });
}

// The guest changes their mind before paying.
export async function cancelOwn(c) {
  const { env, params } = c;
  const body = await readJson(c.request);
  const o = await ownOrder(env, params[0], body.t);
  if (o.status !== "awaiting_payment" || !(await store.moveStatus(env.DB, o, "cancelled", "Cancelled by the guest", "customer"))) throw new HttpError(409, "This order can't be cancelled here any more. Please ask us at the counter.");
  return json({ ok: true });
}
