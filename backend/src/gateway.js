// The payment gateway (Razorpay): UPI, cards, netbanking and wallets, confirmed by the gateway itself, so nobody has to
// check a bank app. Switched on by three secrets; without them the shop's own UPI ID is used as before:
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET  (dashboard → API keys)   RAZORPAY_WEBHOOK_SECRET  (dashboard → Webhooks)
// Docs: razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps
import { HttpError } from "./http.js";
import { safeEqual } from "./util.js";

const API = "https://api.razorpay.com/v1";
export const GATEWAY_ORDER = /^order_[A-Za-z0-9]{6,40}$/;
export const GATEWAY_PAYMENT = /^pay_[A-Za-z0-9]{6,40}$/;

// All three or nothing: without the webhook a payment could be taken and never reach the order.
export const gatewayOn = (env) => /^rzp_(test|live)_[A-Za-z0-9]+$/.test(String(env.RAZORPAY_KEY_ID || "")) && Boolean(env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET);
export const gatewayKey = (env) => String(env.RAZORPAY_KEY_ID);

async function call(env, method, path, body) {
  const base = env.RAZORPAY_API || API; // RAZORPAY_API is only set by the local tests
  let res;
  try {
    res = await fetch(base + path, {
      method,
      headers: { Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
  } catch (e) {
    console.error("gateway unreachable", path, e.message);
    throw new HttpError(502, "Online payment isn't answering right now. Please try again, or pay at the counter.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("gateway error", res.status, path, data?.error?.code, data?.error?.description);
    throw new HttpError(502, "Online payment isn't working right now. Please pay at the counter.");
  }
  return data;
}

export async function createGatewayOrder(env, { code, total }) {
  const o = await call(env, "POST", "/orders", { amount: total, currency: "INR", receipt: code, notes: { seren_order: code } });
  if (!GATEWAY_ORDER.test(String(o.id)) || o.amount !== total) throw new HttpError(502, "Online payment isn't working right now. Please pay at the counter.");
  return o.id;
}

// The payment as the gateway sees it. One that is only authorised is captured, otherwise the money goes back by itself.
export async function fetchPayment(env, paymentId) {
  let p = await call(env, "GET", `/payments/${paymentId}`);
  if (p.status === "authorized") p = await call(env, "POST", `/payments/${paymentId}/capture`, { amount: p.amount, currency: p.currency });
  return p;
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const paymentSignatureOk = async (env, orderId, paymentId, signature) => safeEqual(await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`), signature);
export const webhookSignatureOk = async (env, rawBody, signature) => safeEqual(await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, rawBody), signature);
