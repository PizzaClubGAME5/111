# Zero-cost local video processing path

Status: implementation plan; not a working integration or deployment.

## Cost boundary
- Target recurring service spend: MXN $0.
- Do not provision paid cloud compute, paid inference, paid storage, tunnels, or subscriptions.
- Run video inference on a computer controlled by the user. Electricity, internet, hardware wear, and optional hardware upgrades are not included in a cloud bill but are not literally cost-free.
- Do not silently enable a cloud provider's pay-as-you-go billing or trial that can convert to paid usage.

## Candidate local engine
FaceFusion is an open-source project with documented headless execution and video output options. It is a candidate adapter, not yet approved as a production dependency. Before packaging it, pin a reviewed release/commit, inspect its current license and model licenses, and verify redistribution/usage terms. Official references:
- https://github.com/facefusion/facefusion
- https://docs.facefusion.io/usage/cli-commands/general
- https://docs.facefusion.io/usage/cli-arguments/output-creation

Do not download or bundle model weights until their license, provenance, integrity, and usage terms have been checked. The application must process only media the operator is authorized to use, with explicit consent from the people depicted.

## Architecture
1. Keep the current Vercel photo endpoint separate and unchanged.
2. Add a local worker service bound only to 127.0.0.1 by default. Never expose it directly to the public internet.
3. The browser sends a video job to the local worker only after a clear user action and consent confirmation.
4. The worker validates actual media metadata with FFprobe, enforces strict size/duration/resolution limits, and writes to a per-job temporary directory.
5. Invoke the pinned local engine as a child process using an argument array (never shell-concatenate user-controlled paths). Record real process state; do not fake percentage progress.
6. Preserve the source audio where supported and verify output duration, streams, and A/V synchronization with FFprobe before marking a job complete.
7. Provide cancellation by terminating the process tree, then remove temporary inputs, frames, logs, and outputs when the user deletes a job or its retention window expires.
8. Return results only to the same local browser session through an authenticated localhost endpoint. Use random job IDs, CSRF/origin checks, strict CORS, and no public file URLs.

## Hardware and performance
Local inference speed depends on the supported execution provider, model, resolution, and available memory. CPU-only execution may be very slow. Run the engine's own benchmark before selecting defaults. Do not claim support for real-time processing. If the machine cannot run the model reliably, keep video unavailable rather than falling back to a paid cloud API.

## Safe defaults for first local prototype
- MP4/MOV input; validate actual container and codecs, not just filename.
- Short test clips only (initial cap: 15 seconds, 720p, 30 FPS, 100 MB); adjust only after benchmark and regression tests.
- One active job at a time.
- No cloud upload, analytics payload containing media, public storage, or remote tunnel.
- Clear consent for both source/reference faces; block non-consensual impersonation and sexual exploitation.
- Clear deletion control and automatic cleanup after completion/failure/cancellation.

## Required work before enabling VIDEO
- [ ] Pin and review FaceFusion and all model licenses.
- [ ] Verify Windows installation and CPU/GPU provider on the target computer.
- [ ] Build the localhost worker and secure browser-to-worker handshake.
- [ ] Implement process isolation, cancellation, per-job temporary storage, and cleanup.
- [ ] Add FFprobe validation and post-render A/V sync checks.
- [ ] Test authorized clips on the target hardware and measure actual processing time.
- [ ] Run photo regression tests and video E2E tests.
- [ ] Keep the Vercel VIDEO tab disabled until all checks pass.

## Explicit non-goals
This plan does not make Vercel run long-lived FFmpeg/AI jobs, does not provide free hosted GPU compute, and does not make the existing photo Hugging Face Space a video model. No video capability should be advertised as ready until the checklist above passes.
