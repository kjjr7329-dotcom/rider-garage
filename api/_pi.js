// Shared helpers for talking to the Pi Platform API (files starting with "_" are not public routes).
export const PI_API = "https://api.minepi.com/v2";

export function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}

// Calls Pi with the app's Server API Key (Vercel → Settings → Environment Variables: PI_NETWORK_API_KEY).
export async function piServer(path, method = "GET", body) {
  const key = process.env.PI_NETWORK_API_KEY || process.env.PI_API_KEY;
  if (!key) return { ok: false, status: 500, data: { error: "PI_NETWORK_API_KEY is not set" } };
  const r = await fetch(PI_API + path, {
    method,
    headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
export const validId = (v) => typeof v === "string" && ID_RE.test(v);
