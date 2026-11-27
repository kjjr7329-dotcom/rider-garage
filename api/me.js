// Verifies a Pi access token with Pi Network before the app trusts the username.
import { PI_API, readBody } from "./_pi.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { accessToken } = readBody(req);
  if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096)
    return res.status(400).json({ error: "token" });
  try {
    const r = await fetch(PI_API + "/me", { headers: { Authorization: "Bearer " + accessToken } });
    if (!r.ok) return res.status(401).json({ error: "invalid" });
    const u = await r.json();
    if (!u || !u.uid) return res.status(401).json({ error: "invalid" });
    // Nothing is stored. Only the verified uid and username go back to the app.
    return res.status(200).json({ uid: u.uid, username: u.username || "" });
  } catch {
    return res.status(502).json({ error: "upstream" });
  }
}
