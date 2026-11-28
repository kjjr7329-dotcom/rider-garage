// GET /api/config — public settings for the app. Never returns secrets.
import { json } from "../../lib/pi.js";

export function onRequestGet({ env }) {
  return json({ sandbox: env.PI_SANDBOX === "true", serverReady: !!env.PI_NETWORK_API_KEY });
}
