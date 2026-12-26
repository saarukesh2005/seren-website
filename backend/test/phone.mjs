// Orders from the phone menu: today's items only, dine in / takeaway, paying at the counter, and the payment gateway
// (a stand-in for Razorpay runs here on port 8799). Needs the local backend and seeded prices:
//   npm run db:local && npm run prices:local && npm run dev     then: node test/phone.mjs
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { PLAN } from "../src/plan.js";

const BASE = process.env.API || "http://127.0.0.1:8790";
const vars = Object.fromEntries(readFileSync(new URL("../.dev.vars", import.meta.url), "utf8").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const results = [];
const check = (name, ok, detail) => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (${JSON.stringify(detail)})`}`);
const sign = (secret, text) => createHmac("sha256", secret).update(text).digest("hex");

/* ---------- a stand-in for the gateway ---------- */
const gw = { orders: new Map(), payments: new Map(), n: 0 };
const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (d) => { raw += d; });
  req.on("end", () => {
    const send = (s, d) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
    const ok = req.headers.authorization === `Basic ${Buffer.from(`${vars.RAZORPAY_KEY_ID}:${vars.RAZORPAY_KEY_SECRET}`).toString("base64")}`;
    if (!ok) return send(401, { error: { code: "BAD_REQUEST_ERROR" } });
    const b = raw ? JSON.parse(raw) : {};
    if (req.method === "POST" && req.url === "/v1/orders") { const o = { ...b, id: `order_TEST${Date.now()}${++gw.n}`, status: "created" }; gw.orders.set(o.id, o); return send(200, o); }
    const m = req.url.match(/^\/v1\/payments\/(pay_\w+)(\/capture)?$/);
    const p = m && gw.payments.get(m[1]);
    if (!p) return send(400, { error: { code: "BAD_REQUEST_ERROR", description: "no such payment" } });
    if (m[2]) p.status = "captured";
    return send(200, p);
  });
});
const payFor = (order_id, over = {}) => { const p = { id: `pay_TEST${Date.now()}${++gw.n}`, order_id, amount: gw.orders.get(order_id).amount, currency: "INR", method: "upi", status: "authorized", ...over }; gw.payments.set(p.id, p); return p; };

let cookie = "";
async function call(method, path, body, { owner = false, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (body !== undefined || raw) h["Content-Type"] = "application/json";
  if (owner) Object.assign(h, { "X-Seren": "1", Origin: BASE, Cookie: cookie });
  const res = await fetch(BASE + path, { method, headers: h, body: raw || (body === undefined ? undefined : JSON.stringify(body)) });
  if (res.headers.get("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
  const text = await res.text();
  try { return { status: res.status, ...JSON.parse(text) }; } catch { return { status: res.status, text }; }
}
const hook = (event, secret = vars.RAZORPAY_WEBHOOK_SECRET) => { const raw = JSON.stringify(event); return call("POST", "/api/hooks/razorpay", undefined, { raw, headers: { "X-Razorpay-Signature": sign(secret, raw) } }); };
const paidEvent = (p) => ({ entity: "event", event: "order.paid", payload: { payment: { entity: { ...p, status: "captured" } } } });

await new Promise((r) => server.listen(8799, "127.0.0.1", r));
await call("POST", "/api/admin/login", { password: vars.ADMIN_PASSWORD }, { owner: true });
let r = await call("POST", "/api/admin/settings", { upiId: "", acceptingOrders: true, openTime: "00:00", closeTime: "23:59", closedDays: [], pickup: true, dineIn: true, dineInTables: "", charges: { packing: 0, servicePercent: 0, roundOff: true, hsn: "996331" } }, { owner: true });
check("shop opens without a UPI ID", r.status === 200, r);

const day = (new Date(Date.now() + 330 * 60000).getUTCDay() + 6) % 7;
const off = Object.keys(PLAN).find((id) => PLAN[id][day] === "0");
const base = { shop: true, name: "Asha", phone: "9876543210", mode: "pickup", items: [{ id: "fruit-mango", qty: 2 }, { id: "croissant-butter", qty: 1 }] };
let guest = 0; // a different guest each time: the shop allows only a few unpaid orders per phone
const place = (over) => call("POST", "/api/orders", { ...base, phone: `98765${String(10000 + ++guest)}`, ...over });
const see = async (o) => (await call("GET", `/api/orders/${o.code}?t=${o.token}`));

r = await call("GET", "/api/menu");
check("menu says orders are open and how to pay online", r.settings.phoneOrders === true && r.settings.payOnline === "gateway" && r.prices["day-pizza-margherita"].price === 54000, r.settings);
check("a soft drink comes with its choices", r.products.find((p) => p.id === "day-soft-drink")?.options[0].choices.length === 3, r.products);

/* ---------- pay at the counter ---------- */
const a = await place({ payAt: "counter" });
check("takeaway, pay at the counter", a.status === 201 && a.total === 102000, a);
const b = await place({ payAt: "counter", mode: "dinein", table: "7" });
check("name and mobile number are always needed", (await place({ payAt: "counter", phone: "" })).status === 400 && (await place({ payAt: "counter", name: "" })).status === 400);
check("a wrong email or birthday is refused", (await place({ payAt: "counter", email: "asha@" })).status === 400 && (await place({ payAt: "counter", birthday: "02-30" })).status === 400);
let va = await see(a); let vb = await see(b);
check("orders get numbers for the day, one after the other", va.order.number > 0 && vb.order.number === va.order.number + 1, [va.order.number, vb.order.number]);
check("the guest sees 'Pay at the counter'", va.order.statusLabel === "Pay at the counter" && va.order.payAt === "counter" && va.order.inShop, va.order);
check("dine in works without a table number yet", (await place({ payAt: "counter", mode: "dinein" })).status === 201);
check("a wrong table name is refused", (await place({ payAt: "counter", mode: "dinein", table: "<b>" })).status === 400);
check("delivery can't be ordered from the shop menu", (await place({ payAt: "counter", mode: "delivery" })).status === 400);
r = await place({ payAt: "counter", items: [{ id: off, qty: 1 }] });
check("an item that isn't on today is refused, by name", r.status === 409 && /isn't on today's menu/.test(r.error), r);
r = await place({ payAt: "counter", items: [{ id: "kit-chicken-parmigiana", qty: 1 }] });
check("kitchen dishes outside the daily menu are refused", r.status === 409, r);
check("a soft drink needs its choice", (await place({ payAt: "counter", items: [{ id: "day-soft-drink", qty: 1 }] })).status === 409);
check("…and is taken with it", (await place({ payAt: "counter", items: [{ id: "day-soft-drink", qty: 1, opts: ["drink-coke"] }] })).status === 201);
r = await call("GET", "/api/admin/orders?status=active", undefined, { owner: true });
check("the shop's order list shows it straight away", r.orders.some((o) => o.code === a.code && o.pay_at === "counter"), r.orders.length);
r = await call("GET", "/api/admin/kitchen", undefined, { owner: true });
check("the kitchen doesn't make it before it is paid", !r.orders.some((o) => o.code === a.code));
r = await call("POST", `/api/admin/orders/${a.code}/confirm`, { method: "cash" }, { owner: true });
check("the cashier takes cash and the bill is made", r.status === 200 && r.order.status === "paid" && r.order.invoice_no, r);
r = await call("POST", `/api/admin/orders/${b.code}/confirm`, { method: "upi" }, { owner: true });
check("UPI at the counter needs no reference number", r.status === 200 && r.order.status === "paid", r);
r = await call("GET", "/api/admin/kitchen", undefined, { owner: true });
check("now the kitchen sees it, with its number", r.orders.find((o) => o.code === a.code)?.number === va.order.number, r.orders);

/* ---------- pay online ---------- */
const c = await place({ payAt: "online" });
r = await call("POST", `/api/orders/${c.code}/pay`, { t: c.token });
const g = r.gateway;
check("the gateway opens for the exact amount", r.status === 200 && g.amount === c.total && gw.orders.get(g.orderId).receipt === c.code && g.key === vars.RAZORPAY_KEY_ID, r);
check("no secret is sent to the phone", !JSON.stringify(r).includes(vars.RAZORPAY_KEY_SECRET));
check("opening it again uses the same gateway order", (await call("POST", `/api/orders/${c.code}/pay`, { t: c.token })).gateway.orderId === g.orderId);
check("someone else's link can't pay or look", (await call("POST", `/api/orders/${c.code}/pay`, { t: a.token })).status === 404);
const p = payFor(g.orderId);
r = await call("POST", `/api/orders/${c.code}/paid`, { t: c.token, paymentId: p.id, signature: sign("wrong", `${g.orderId}|${p.id}`) });
check("a forged 'I paid' is refused", r.status === 400 && (await see(c)).order.status === "awaiting_payment", r);
const small = payFor(g.orderId, { amount: 100 });
r = await call("POST", `/api/orders/${c.code}/paid`, { t: c.token, paymentId: small.id, signature: sign(vars.RAZORPAY_KEY_SECRET, `${g.orderId}|${small.id}`) });
check("a payment of the wrong amount doesn't count", r.status === 409 && (await see(c)).order.status === "awaiting_payment", r);
const finish = () => call("POST", `/api/orders/${c.code}/paid`, { t: c.token, paymentId: p.id, signature: sign(vars.RAZORPAY_KEY_SECRET, `${g.orderId}|${p.id}`) });
const [f1, f2, f3] = await Promise.all([finish(), hook(paidEvent(p)), finish()]);
r = await see(c);
check("paid online: phone and gateway report together, one bill", f1.paid && f2.ok && f3.paid && r.order.status === "paid" && r.order.paid, [f1, f2, f3, r.order.status]);
const detail = await call("GET", `/api/admin/orders/${c.code}`, undefined, { owner: true });
check("the money is recorded once, as online", detail.payments.length === 1 && detail.payments[0].method === "gateway" && detail.payments[0].ref === p.id && p.status === "captured", detail.payments);
check("the bill says 'Paid online'", (await call("GET", `/invoice/${c.code}?t=${c.token}`)).text.includes("Paid online"));
check("a paid order can't be paid again", (await call("POST", `/api/orders/${c.code}/pay`, { t: c.token })).status === 409);
r = await call("POST", `/api/admin/orders/${c.code}/refund`, { method: "gateway", ref: "rfnd_1" }, { owner: true });
check("a refund through the gateway can be recorded", r.status === 200 && r.order.credit_note_no, r);

// the guest closes the page right after paying: only the webhook arrives
const d = await place({ payAt: "online" });
const gd = (await call("POST", `/api/orders/${d.code}/pay`, { t: d.token })).gateway;
const pd = payFor(gd.orderId, { method: "card" });
check("a forged gateway message is refused", (await hook(paidEvent(pd), "wrong")).status === 401 && (await see(d)).order.status === "awaiting_payment");
await hook(paidEvent(pd));
check("the gateway's message alone confirms the order", (await see(d)).order.status === "paid");
check("messages about other orders are ignored", (await hook(paidEvent({ ...pd, order_id: "order_SOMEONEELSE" }))).ignored === true);

/* ---------- from the website: collect later today ---------- */
const slotDay = (await call("GET", "/api/slots?notice=0")).days?.[0];
const late = slotDay && slotDay.times[slotDay.times.length - 1];
const w = await place({ payAt: "counter", collect: late });
const wo = (await see(w)).order;
check("a takeaway can be collected later today", w.status === 201 && wo.collect === late && wo.time === late, w);
check("it is kept until after that time", Date.parse(wo.expiresAt) >= Date.parse(`${wo.date}T${late}:00+05:30`), wo);
check("a time that isn't offered is refused", (await place({ payAt: "counter", collect: "03:17" })).status === 400);

/* ---------- the guest's details ---------- */
const h = await place({ payAt: "counter", phone: "9123456780", email: "Asha.R@Example.com", birthday: "03-14", optIn: true });
r = await call("GET", "/api/admin/customers?q=9123456780", undefined, { owner: true });
check("details aren't kept in the customer list until the order is paid", !JSON.stringify(r).includes("asha.r@example.com"), r);
await call("POST", `/api/admin/orders/${h.code}/confirm`, { method: "cash" }, { owner: true });
r = await call("GET", "/api/admin/customers?q=9123456780", undefined, { owner: true });
check("then the customer list has email, birthday and offers", r.customers[0].email === "asha.r@example.com" && r.customers[0].birthday === "03-14" && r.customers[0].opt_in === 1, r);
check("the order page never shows phone or email", !/9123456780|example\.com/.test(JSON.stringify(await see(h))));

/* ---------- changing your mind ---------- */
const e = await place({ payAt: "online" });
await call("POST", `/api/orders/${e.code}/pay`, { t: e.token }).then((x) => { e.g = x.gateway; });
r = await call("POST", `/api/orders/${e.code}/pay-at`, { t: e.token, payAt: "counter" });
check("switch from online to the counter", r.status === 200 && (await see(e)).order.payAt === "counter", r);
await call("POST", `/api/admin/orders/${e.code}/confirm`, { method: "cash" }, { owner: true });
await hook(paidEvent(payFor(e.g.orderId)));
r = await call("GET", `/api/admin/orders/${e.code}`, undefined, { owner: true });
check("paid twice (cash and online): flagged for a refund, not billed twice", r.payments.length === 1 && r.events.some((x) => /Extra online payment/.test(x.note)), r.events);
const f = await place({ payAt: "counter" });
check("the guest can cancel before paying", (await call("POST", `/api/orders/${f.code}/cancel`, { t: f.token })).status === 200 && (await see(f)).order.status === "cancelled");
check("but not after paying", (await call("POST", `/api/orders/${b.code}/cancel`, { t: b.token })).status === 409);

const bad = results.filter((x) => x.startsWith("FAIL"));
console.log(results.join("\n")); console.log(`\n${results.length - bad.length}/${results.length} passed`);
server.close();
process.exit(bad.length ? 1 : 0);
