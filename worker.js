// Cloudflare Worker entry: /api/* runs our server code, everything else is the app in public/.
import * as config from "./functions/api/config.js";
import * as me from "./functions/api/me.js";
import * as incomplete from "./functions/api/incomplete.js";
import { json } from "./lib/pi.js";

const ROUTES = {
  "/api/config": { GET: config.onRequestGet },
  "/api/me": { POST: me.onRequestPost },
  "/api/incomplete": { POST: incomplete.onRequestPost },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const route = ROUTES[url.pathname.replace(/\/$/, "")];
      if (!route) return json({ error: "not found" }, 404);
      const handler = route[request.method];
      if (!handler) return json({ error: "method" }, 405);
      return handler({ request, env, ctx });
    }
    return env.ASSETS.fetch(request);
  },
};
