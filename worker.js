// Cloudflare Worker entry: /api/* runs our server code, everything else is the app in public/.
import * as config from "./functions/api/config.js";
import * as me from "./functions/api/me.js";
import * as incomplete from "./functions/api/incomplete.js";
import * as approve from "./functions/api/pay-approve.js";
import * as complete from "./functions/api/pay-complete.js";
import * as backup from "./functions/api/backup.js";
import { json } from "./lib/pi.js";

const ROUTES = {
  "/api/config": { GET: config.onRequestGet },
  "/api/me": { POST: me.onRequestPost },
  "/api/incomplete": { POST: incomplete.onRequestPost },
  "/api/pay/approve": { POST: approve.onRequestPost },
  "/api/pay/complete": { POST: complete.onRequestPost },
  "/api/backup/save": { POST: backup.onSave },
  "/api/backup/load": { POST: backup.onLoad },
  "/api/backup/delete": { POST: backup.onDelete },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/validation-key.txt") {
      // Each Pi app (testnet / mainnet) has its own key. Mainnet reads it from the
      // VALIDATION_KEY setting in Cloudflare; testnet still has its file in public/.
      if (env.VALIDATION_KEY)
        return new Response(env.VALIDATION_KEY.trim(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      if (env.PI_NETWORK === "mainnet") return new Response("not set", { status: 404 });
      return env.ASSETS.fetch(request);
    }
    if (url.pathname.startsWith("/api/")) {
      const route = ROUTES[url.pathname.replace(/\/$/, "")];
      if (!route) return json({ error: "not found" }, 404);
      const handler = route[request.method];
      if (!handler) return json({ error: "method" }, 405);
      try {
        return await handler({ request, env, ctx });
      } catch (e) {
        return json({ error: "server" }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
