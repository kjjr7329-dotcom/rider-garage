// POST /api/me — verifies a Pi access token with Pi Network before the app trusts the username.
import { PI_API, json, readBody } from "../../lib/pi.js";

export async function onRequestPost({ request }) {
  const { accessToken } = await readBody(request);
  if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096)
    return json({ error: "token" }, 400);
  try {
    const r = await fetch(PI_API + "/me", { headers: { Authorization: "Bearer " + accessToken } });
    if (!r.ok) return json({ error: "invalid" }, 401);
    const u = await r.json();
    if (!u || !u.uid) return json({ error: "invalid" }, 401);
    // Nothing is stored. Only the verified uid and username go back to the app.
    return json({ uid: u.uid, username: u.username || "" });
  } catch {
    return json({ error: "upstream" }, 502);
  }
}
