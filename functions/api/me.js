// POST /api/me — verifies a Pi access token with Pi Network before the app trusts the username.
import { json, readBody, verifyUser, getPro } from "../../lib/pi.js";

export async function onRequestPost({ request, env }) {
  const { accessToken } = await readBody(request);
  const user = await verifyUser(env, accessToken);
  if (!user) return json({ error: "invalid" }, 401);
  const pro = await getPro(env, user.uid);
  // Nothing about the login is stored. Only the verified user and Pro status go back.
  return json({ uid: user.uid, username: user.username, pro: !!pro, proSince: pro ? pro.since : null });
}
