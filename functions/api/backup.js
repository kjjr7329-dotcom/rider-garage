// Cloud backup for Garage Pro members — records only (photos are not uploaded).
// POST /api/backup/save   {accessToken, data}
// POST /api/backup/load   {accessToken}
// POST /api/backup/delete {accessToken}
import { json, readBody, verifyUser, getPro, kv, BACKUP_MAX_BYTES } from "../../lib/pi.js";

async function proUser(env, body) {
  const user = await verifyUser(env, body.accessToken);
  if (!user) return { err: json({ error: "auth" }, 401) };
  if (!(await getPro(env, user.uid))) return { err: json({ error: "not_pro" }, 403) };
  return { user };
}

export async function onSave({ request, env }) {
  const body = await readBody(request, BACKUP_MAX_BYTES + 8192);
  if (body.__tooBig) return json({ error: "too_big" }, 413);
  const { user, err } = await proUser(env, body);
  if (err) return err;
  const data = body.data;
  if (!data || typeof data !== "object" || !Array.isArray(data.bikes)) return json({ error: "data" }, 400);
  const text = JSON.stringify({ savedAt: new Date().toISOString(), data });
  if (text.length > BACKUP_MAX_BYTES) return json({ error: "too_big" }, 413);
  await kv(env).put("bk:" + user.uid, text);
  return json({ saved: true, bytes: text.length });
}

export async function onLoad({ request, env }) {
  const { user, err } = await proUser(env, await readBody(request));
  if (err) return err;
  const rec = await kv(env).get("bk:" + user.uid, "json");
  return json(rec ? { found: true, savedAt: rec.savedAt, data: rec.data } : { found: false });
}

export async function onDelete({ request, env }) {
  const user = await verifyUser(env, (await readBody(request)).accessToken);
  if (!user) return json({ error: "auth" }, 401);
  await kv(env).delete("bk:" + user.uid);
  return json({ deleted: true });
}
