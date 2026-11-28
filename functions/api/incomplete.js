// POST /api/incomplete — a payment that was started earlier but never finished.
// If Pi reports a blockchain transaction, complete it; if not, cancel it.
import { json, readBody, piServer, validId } from "../../lib/pi.js";

export async function onRequestPost({ request, env }) {
  const { paymentId } = await readBody(request);
  if (!validId(paymentId)) return json({ error: "paymentId" }, 400);
  try {
    const p = await piServer(env, `/payments/${paymentId}`);
    if (!p.ok) return json({ error: "lookup", detail: p.data }, p.status);
    const pay = p.data || {};
    const st = pay.status || {};
    if (st.developer_completed || st.cancelled || st.user_cancelled) return json({ done: true });
    const txid = pay.transaction && pay.transaction.txid;
    if (txid) {
      // use the txid reported by Pi itself, not one sent by the phone
      const c = await piServer(env, `/payments/${paymentId}/complete`, "POST", { txid });
      return json({ completed: c.ok }, c.ok ? 200 : c.status);
    }
    const x = await piServer(env, `/payments/${paymentId}/cancel`, "POST");
    return json({ cancelled: x.ok }, x.ok ? 200 : x.status);
  } catch {
    return json({ error: "upstream" }, 502);
  }
}
