// POST /api/pay/complete — Pi SDK onReadyForServerCompletion.
// Re-checks the payment with Pi, completes it with Pi's own txid, then grants Pro exactly once.
import { json, readBody, verifyUser, piServer, validId, isProPayment, grantPro, savePaymentState } from "../../lib/pi.js";

export async function onRequestPost({ request, env }) {
  const { paymentId, accessToken } = await readBody(request);
  if (!validId(paymentId)) return json({ error: "paymentId" }, 400);
  const user = await verifyUser(env, accessToken);
  if (!user) return json({ error: "auth" }, 401);
  return completeAndGrant(env, paymentId, user.uid);
}

export async function completeAndGrant(env, paymentId, expectUid) {
  const p = await piServer(env, `/payments/${paymentId}`);
  if (!p.ok) return json({ error: "lookup" }, p.status === 404 ? 404 : 502);
  const pay = p.data || {};
  const st = pay.status || {};
  if (expectUid && pay.user_uid !== expectUid) return json({ error: "owner" }, 403);
  if (!isProPayment(pay)) return json({ error: "product" }, 400);
  const txid = pay.transaction && pay.transaction.txid;
  if (!txid) return json({ error: "no_tx" }, 409);

  if (!st.developer_completed) {
    const c = await piServer(env, `/payments/${paymentId}/complete`, "POST", { txid });
    if (!c.ok) return json({ error: "complete" }, 502);
  }
  await savePaymentState(env, paymentId, { uid: pay.user_uid, state: "completed", txid });
  const pro = await grantPro(env, pay.user_uid, pay);
  return json({ completed: true, pro: true, proSince: pro.since });
}
