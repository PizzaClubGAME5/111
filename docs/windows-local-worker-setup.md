# NEXO AI X1 — worker local para Windows

Esta entrega añade una API local de procesamiento de vídeo. No activa el botón VIDEO en la web ni modifica el endpoint de fotografías.

## Requisitos
- Windows 10/11 de 64 bits y Node.js 22 o superior.
- FaceFusion instalado y probado, con su entorno Python y modelos autorizados.
- FFmpeg/FFprobe instalado localmente.
- Espacio libre para archivos temporales y el resultado.

FaceFusion es un proyecto externo. Sus requisitos cambian; consulta su guía y revisa las licencias del código y de cada modelo antes de instalar o redistribuir:
- https://github.com/facefusion/facefusion
- https://docs.facefusion.io/
- https://docs.facefusion.io/usage/cli-commands/general

## Preparación
1. Instala FaceFusion siguiendo la documentación oficial.
2. Instala FFmpeg y localiza ffprobe.exe.
3. Abre PowerShell en la carpeta del repositorio.
4. Ejecuta: powershell -ExecutionPolicy Bypass -File .\scripts\setup-local-video-worker.ps1
5. Introduce las rutas completas solicitadas.
6. Inicia scripts\start-local-video-worker.bat.
7. Comprueba http://127.0.0.1:4317/health desde el mismo equipo.

El script genera un token aleatorio y lo guarda en local-worker/.env. No publiques ni compartas ese archivo. El worker escucha únicamente en 127.0.0.1. No abras puertos del router ni uses túneles públicos.

## API local
- GET /health: estado de configuración.
- POST /jobs: JSON con video y face como data URLs base64, además de consent=true. Requiere Authorization: Bearer TOKEN.
- GET /jobs/{id}: estado del proceso.
- GET /jobs/{id}/result: descarga MP4 tras verificación.
- DELETE /jobs/{id}: solicita cancelación.

Límites iniciales: MP4/MOV, 100 MB, 15 segundos, H.264/HEVC, 1280×720, 30 FPS; retrato hasta 20 MB; un trabajo a la vez. FFprobe valida metadatos reales.

## Límites y seguridad
- Usa solo rostros y vídeos para los que tengas autorización.
- No hay inferencia cloud, cola externa ni almacenamiento remoto.
- Los temporales viven en local-worker/work/<jobId> y se eliminan al fallar o cancelar. Al eliminar un resultado completado también se borra el directorio.
- Los trabajos están en memoria; cerrar el worker interrumpe el trabajo y borra la disponibilidad de IDs anteriores.
- La primera entrega no incluye integración visual en la web, progreso porcentual, ni medición de sincronía A/V por correlación. Verifica audio presente y duración con tolerancia de 0.75 s.
- Navegadores pueden bloquear conexiones desde HTTPS a localhost por políticas de red privada/CORS. No desactives sus protecciones para evitarlo; si el navegador lo bloquea, hará falta un puente de origen local firmado o una app de escritorio.
- No actives VIDEO en producción hasta superar pruebas de seguridad, rendimiento y sincronía con clips autorizados.

## Coste
No se crean servicios cloud ni suscripciones: coste de servicios alojados = $0 MXN. El equipo consume electricidad y el rendimiento depende de su hardware.
