// GET /api/config — public settings for the app. Never returns secrets.
import { json, PRO } from "../../lib/pi.js";

export function onRequestGet({ env }) {
  return json({
    sandbox: env.PI_SANDBOX === "true",
    network: env.PI_NETWORK || "testnet",
    shareUrl: env.PI_SHARE_URL || "",
    serverReady: !!env.PI_NETWORK_API_KEY && !!env.RG_KV,
    apiKey: !!env.PI_NETWORK_API_KEY, // true/false only — the key itself is never returned
    storage: !!env.RG_KV,
    pro: { amount: PRO.amount, memo: PRO.memo, product: PRO.product },
  });
}
