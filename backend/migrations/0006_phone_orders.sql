-- Orders from the phone menu in the shop, and the payment gateway.
ALTER TABLE orders ADD COLUMN pay_at TEXT NOT NULL DEFAULT '';            -- 'counter' = the guest pays the cashier; '' = pays on the phone (or a counter bill)
ALTER TABLE orders ADD COLUMN day_no INTEGER NOT NULL DEFAULT 0;          -- 1, 2, 3… each day, to call out; 0 = no number
ALTER TABLE orders ADD COLUMN gateway_order_id TEXT;                      -- the gateway's own order (Razorpay: order_…)
CREATE UNIQUE INDEX orders_gateway ON orders (gateway_order_id) WHERE gateway_order_id IS NOT NULL;

-- The guest's details from the phone menu (asked before payment). Birthday is day and month only, as "MM-DD".
ALTER TABLE orders ADD COLUMN customer_email TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN customer_birthday TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN email TEXT NOT NULL DEFAULT '';
-- A takeaway ordered on the website for later today: the time the guest comes ("19:30"); '' = as soon as it is ready.
ALTER TABLE orders ADD COLUMN collect_time TEXT NOT NULL DEFAULT '';
