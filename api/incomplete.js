// Called when Pi reports a payment that was started earlier but never finished.
// If the Pi transaction exists, complete it; if no transaction was made, cancel it.
import { readBody, piServer, validId } from "./_pi.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { paymentId } = readBody(req);
  if (!validId(paymentId)) return res.status(400).json({ error: "paymentId" });
  try {
    const p = await piServer(`/payments/${paymentId}`);
    if (!p.ok) return res.status(p.status).json({ error: "lookup", detail: p.data });
    const pay = p.data || {};
    const st = pay.status || {};
    if (st.developer_completed || st.cancelled || st.user_cancelled) return res.status(200).json({ done: true });
    const txid = pay.transaction && pay.transaction.txid;
    if (txid) {
      // use the txid reported by Pi itself, not the one sent by the phone
      const c = await piServer(`/payments/${paymentId}/complete`, "POST", { txid });
      return res.status(c.ok ? 200 : c.status).json({ completed: c.ok });
    }
    const x = await piServer(`/payments/${paymentId}/cancel`, "POST");
    return res.status(x.ok ? 200 : x.status).json({ cancelled: x.ok });
  } catch {
    return res.status(502).json({ error: "upstream" });
  }
}
