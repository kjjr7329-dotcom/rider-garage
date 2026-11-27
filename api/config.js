// Public settings for the app. Never returns secrets.
export default function handler(req, res) {
  res.status(200).json({
    sandbox: process.env.PI_SANDBOX === "true",
    serverReady: !!(process.env.PI_NETWORK_API_KEY || process.env.PI_API_KEY),
  });
}
