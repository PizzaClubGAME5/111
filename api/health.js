export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).end();
  }

  const ready = Boolean(
    process.env.WAVESPEED_API_KEY &&
    process.env.NEXO_ACCESS_TOKEN
  );

  return res.status(ready ? 200 : 503).json({
    service: "NEXO AI X1",
    configured: ready
  });
}
