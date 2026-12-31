# NEXO AI X1 — Face Swap

Aplicación web de reemplazo facial con autorización explícita. La interfaz está en `index.html` y el procesamiento del servidor en `api/generate.js`.

## Despliegue en Vercel

1. Importa este repositorio en Vercel y despliega la rama `main` (o la rama de revisión para pruebas).
2. Configura como variables de entorno privadas: `HF_TOKEN`, `HF_SPACE`, `HF_ENDPOINT` y `NEXO_ACCESS_TOKEN`.
3. `HF_SPACE` debe identificar el Space Hugging Face compatible configurado por el proyecto; el adaptador valida el Space admitido.
4. `HF_ENDPOINT` debe coincidir con un endpoint compatible que exponga los parámetros esperados. El servidor consulta `/gradio_api/info` para validar el esquema.
5. No guardes tokens en el repositorio ni los incluyas en el HTML.

## Comprobaciones y límites

- `GET /api/health` solo confirma que las variables están configuradas; no prueba la disponibilidad del modelo ni la validez de las credenciales.
- `POST /api/generate` exige `Authorization: Bearer <NEXO_ACCESS_TOKEN>` y consentimiento explícito.
- Las imágenes se procesan a través del Space remoto de Hugging Face; revisa sus condiciones, privacidad, disponibilidad y posibles costes antes de usarlo.
- La interfaz actual procesa fotografías. El modo de vídeo no está habilitado.
- La aplicación no incluye almacenamiento propio de resultados; el proveedor remoto puede aplicar sus propias políticas de retención.

## Validación pendiente

Antes de producción, prueba con credenciales reales en un entorno privado: conexión al Space, esquema del endpoint, subida de imágenes, inferencia, lectura del evento SSE y descarga del resultado. La prueba local estática no sustituye esta validación remota.
