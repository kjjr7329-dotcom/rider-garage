// POST /api/incomplete — Pi found a payment this user started earlier but did not finish.
// Only the payment's owner can trigger this. If the blockchain transaction exists, finish it
// (and grant Pro); otherwise cancel it so the user can try again.
import { json, readBody, verifyUser, piServer, validId } from "../../lib/pi.js";
import { completeAndGrant } from "./pay-complete.js";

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
  if (st.cancelled || st.user_cancelled) return json({ done: true });
  if (pay.transaction && pay.transaction.txid) return completeAndGrant(env, paymentId, user.uid);
  const x = await piServer(env, `/payments/${paymentId}/cancel`, "POST");
  return json({ cancelled: x.ok }, x.ok ? 200 : 502);
}
