// Shared server helpers for the Pi Platform API (Cloudflare Worker).
// Secrets live only in Cloudflare → Worker → Settings → Variables and Secrets:
//   PI_NETWORK_API_KEY (Secret)  — never in the browser, never in git.
// Storage: Workers KV binding RG_KV (created automatically on deploy).
export const PI_API = "https://api.minepi.com/v2";

// What the app sells. The server is the only source of truth for the price.
export const PRO = { product: "garage_pro", amount: 20, memo: "Rider Garage Pro (lifetime)" };
export const BACKUP_MAX_BYTES = 512 * 1024; // cloud backup = records only (no photos)

const apiBase = (env) => (env && env.PI_API_BASE) || PI_API; // PI_API_BASE is only for local tests

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function readBody(request, maxBytes = 64 * 1024) {
  try {
    const text = await request.text();
    if (text.length > maxBytes) return { __tooBig: true };
    return JSON.parse(text || "{}");
  } catch {
    return {};
  }
}

export async function piServer(env, path, method = "GET", body) {
  const key = env.PI_NETWORK_API_KEY;
  if (!key) return { ok: false, status: 500, data: { error: "PI_NETWORK_API_KEY is not set" } };
  const r = await fetch(apiBase(env) + path, {
    method,
    headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}

// Ask Pi who owns this access token. Returns {uid, username} or null.
export async function verifyUser(env, accessToken) {
  if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096) return null;
  try {
    const r = await fetch(apiBase(env) + "/me", { headers: { Authorization: "Bearer " + accessToken } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.uid ? { uid: String(u.uid), username: u.username || "" } : null;
  } catch {
    return null;
  }
}

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
export const validId = (v) => typeof v === "string" && ID_RE.test(v);

// Is this Pi payment exactly our Pro product?
export function isProPayment(p) {
  if (!p) return false;
  const amountOk = Math.abs(Number(p.amount) - PRO.amount) < 1e-9;
  const productOk = !!(p.metadata && p.metadata.product === PRO.product);
  const directionOk = !p.direction || p.direction === "user_to_app";
  return amountOk && productOk && directionOk;
}

export const kv = (env) => env.RG_KV;

export async function getPro(env, uid) {
  if (!kv(env) || !uid) return null;
  return await kv(env).get("pro:" + uid, "json");
}

// Grant Pro once. Safe to call again for the same payment.
export async function grantPro(env, uid, payment) {
  const existing = await getPro(env, uid);
  if (existing) return existing;
  const rec = {
    since: new Date().toISOString(),
    paymentId: payment.identifier,
    txid: (payment.transaction && payment.transaction.txid) || "",
    amount: Number(payment.amount),
  };
  await kv(env).put("pro:" + uid, JSON.stringify(rec));
  return rec;
}

export async function savePaymentState(env, paymentId, state) {
  if (!kv(env)) return;
  const prev = (await kv(env).get("pay:" + paymentId, "json")) || {};
  await kv(env).put("pay:" + paymentId, JSON.stringify({ ...prev, ...state, at: new Date().toISOString() }));
}
