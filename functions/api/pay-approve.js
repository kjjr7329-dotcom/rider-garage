// POST /api/pay/approve — Pi SDK onReadyForServerApproval.
// Checks the payment belongs to the signed-in user and is exactly the Pro product, then approves it.
import { json, readBody, verifyUser, piServer, validId, isProPayment, getPro, savePaymentState } from "../../lib/pi.js";

export async function onRequestPost({ request, env }) {
  const { paymentId, accessToken } = await readBody(request);
  if (!validId(paymentId)) return json({ error: "paymentId" }, 400);
  const user = await verifyUser(env, accessToken);
  if (!user) return json({ error: "auth" }, 401);

  const p = await piServer(env, `/payments/${paymentId}`);
  if (!p.ok) return json({ error: "lookup" }, p.status === 404 ? 404 : 502);
  const pay = p.data || {};
  const st = pay.status || {};
  if (pay.user_uid !== user.uid) return json({ error: "owner" }, 403);
  if (!isProPayment(pay)) return json({ error: "product" }, 400);
  if (st.cancelled || st.user_cancelled) return json({ error: "cancelled" }, 409);
  if (await getPro(env, user.uid)) return json({ error: "already_pro" }, 409);
  if (st.developer_approved) return json({ approved: true }); // retry of an earlier approval

  await savePaymentState(env, paymentId, { uid: user.uid, state: "approving" });
  const a = await piServer(env, `/payments/${paymentId}/approve`, "POST");
  if (!a.ok) return json({ error: "approve" }, 502);
  await savePaymentState(env, paymentId, { state: "approved" });
  return json({ approved: true });
}
