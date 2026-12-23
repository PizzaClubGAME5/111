import { timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const key = process.env.WAVESPEED_API_KEY;
  const secret = process.env.NEXO_ACCESS_TOKEN;
  const token = req.headers.authorization || "";

  if (!key || !secret) {
    return res.status(503).json({
      error: "Servidor no configurado"
    });
  }

  const a = Buffer.from(token);
  const b = Buffer.from("Bearer " + secret);

  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({
      error: "Acceso no autorizado"
  function headers()
  }

  const base = "https://api.wavespeed.ai/api/v3";
  const headers = {
    Authorization: "Bearer " + key,
    "Content-Type": "application/json"
  };

  try {
    let response;

    if (req.method === "POST") {
      const body = req.body || {};
      const { image, face_image, consent } = body;
      const index = body.target_index ?? 0;

      const valid = value =>
        typeof value === "string" &&
        value.startsWith("https://") &&
        value.length < 4096;

      if (!valid(image) || !valid(face_image) ||
          consent !== true ||
          !Number.isInteger(index) ||
          index < 0 || index > 10) {
        return res.status(400).json({
          error: "Imágenes o autorización inválidas"
        });
      }
async function submit()
      response = await fetch(
        base + "/wavespeed-ai/image-face-swap",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            image,
            face_image,
            target_index: index,
            output_format: "png"
          }),
          signal: AbortSignal.timeout(20000)
        }
      );
    } else if (req.method === "GET") {
      const id = req.query.id;

      if (typeof id !== "string" ||
          !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
        return res.status(400).json({
          error: "ID inválido"
        });
      }

      response = await fetch(
        base + "/predictions/" + id + "/result",
        {
          headers,
          signal: AbortSignal.timeout(20000)
        }
      );
    } else {
      return res.status(405).end();
    }

    if (!response.ok) {
      return res.status(502).json({
        error: "Error de WaveSpeed",
        provider_status: response.status
      });
    }

    const json = await response.json();
    const data = json.data || json;

    return res.status(200).json({
      id: data.id,
      status: data.status,
      outputs: data.outputs || []
    });

  } catch {
    return res.status(502).json({
      error: "Error de conexión. Revisa el historial antes de repetir."
    });
  }
}
