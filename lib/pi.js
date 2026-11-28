// Shared helpers for the Pi Platform API (Cloudflare Pages Functions).
export const PI_API = "https://api.minepi.com/v2";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function readBody(request) {
  try { return await request.json(); } catch { return {}; }
}

// Server API Key: Cloudflare → Pages project → Settings → Variables and Secrets → PI_NETWORK_API_KEY (type: Secret)
export async function piServer(env, path, method = "GET", body) {
  const key = env.PI_NETWORK_API_KEY;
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
