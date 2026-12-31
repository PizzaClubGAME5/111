# Video Face Swap — foundation and integration contract

Status: design scaffold only. This document does not enable video processing.

## Non-regression boundary
- Keep the existing photo endpoint and FACE UI behavior unchanged.
- Do not route video files to `POST /api/generate`.
- Keep VIDEO disabled until the end-to-end acceptance checklist passes.
- Never expose Hugging Face, provider, queue, or storage credentials to the browser.

## Proposed job API
All routes require the existing application authorization and explicit user consent.

### Create
`POST /api/video/jobs`
- Accept multipart upload or a short-lived private upload reference.
- Validate container, codec, duration, dimensions, file size, and actual media signature.
- Return `202 Accepted` with an opaque `jobId` and initial state.
- Reject unsupported formats with a stable machine-readable error.

### Status
`GET /api/video/jobs/{jobId}`
- Return state: `queued | validating | extracting | processing | muxing | completed | failed | cancelled`.
- Return real progress stage/percentage only when measured; never fabricate progress.
- Do not return internal provider URLs, secrets, or storage credentials.

### Cancel
`POST /api/video/jobs/{jobId}/cancel`
- Idempotent cancellation request.
- Worker must stop safely and schedule temporary-object cleanup.

### Result
`GET /api/video/jobs/{jobId}/result`
- Available only after successful completion.
- Use a short-lived signed download URL or authenticated stream.
- Expire result access with the underlying temporary object.

## Worker pipeline
1. Claim job with an atomic lease; enforce per-user concurrency and quotas.
2. Validate media again server-side using FFprobe; reject malformed or oversized input.
3. Normalize video while preserving frame timestamps and rotation metadata.
4. Run a video-capable temporal face-swap model through a versioned provider adapter.
5. Rebuild video with original timing; mux original audio and verify duration/A/V sync.
6. Verify output decodes and has expected streams, dimensions, and duration.
7. Publish result, update job state, and delete intermediates on success, failure, cancellation, and expiry.

The current Hugging Face photo Space is not a valid video provider. Do not call it once per frame in production: temporal consistency, throughput, audio, and synchronization are not established.

## Storage and privacy
- Private bucket only; random object keys; encryption in transit and at rest.
- No public bucket ACLs or permanent public result URLs.
- Configure lifecycle expiration for inputs, frames, intermediates, logs containing identifiers, and outputs.
- Store minimal job metadata; avoid logging media contents or access tokens.
- Require explicit authorization to use the source and reference face; provide clear retention/deletion messaging.

## Required configuration (names are placeholders, no secrets committed)
- `VIDEO_QUEUE_URL`
- `VIDEO_STORAGE_BUCKET`
- `VIDEO_STORAGE_ENDPOINT`
- `VIDEO_STORAGE_ACCESS_KEY` / `VIDEO_STORAGE_SECRET_KEY`
- `VIDEO_WORKER_URL` or worker deployment binding
- `VIDEO_PROVIDER` and provider credentials
- `VIDEO_MAX_UPLOAD_BYTES`, `VIDEO_MAX_DURATION_SECONDS`, `VIDEO_MAX_WIDTH`, `VIDEO_MAX_HEIGHT`
- `VIDEO_RETENTION_HOURS`

Do not add these to Vercel or any provider until the service, pricing, region, retention, and credentials are explicitly selected.

## Provider contract
A provider adapter must declare:
- accepted input type and maximum duration/resolution/FPS;
- whether it accepts a clip/sequence and preserves temporal identity;
- audio handling (prefer separate original-audio mux after inference);
- async/sync semantics, progress mechanism, cancellation, and retry behavior;
- model/license/usage terms, data retention, region, rate limits, and measured cost;
- output codec/container and timestamp guarantees.

No provider is production-ready until a real authorized sample passes quality, temporal stability, privacy, and cost checks.

## Acceptance checklist
- [ ] Existing photo flow passes regression tests unchanged.
- [ ] Upload validation covers extension, MIME, magic bytes, codec, duration, dimensions, and size.
- [ ] Queue/job state transitions are tested, including duplicate delivery and worker lease expiry.
- [ ] Progress reflects actual worker stages.
- [ ] Cancellation and retry are safe and idempotent.
- [ ] Output video decodes; frame timing and duration are preserved.
- [ ] Original audio is present and A/V sync is measured within an agreed tolerance.
- [ ] Private result access expires; temporary inputs/intermediates/results are deleted by lifecycle and verified.
- [ ] Rate limits, quotas, abuse controls, and consent are tested.
- [ ] Mobile and desktop E2E tests pass with an authorized clip.
- [ ] CI covers API validation, job state machine, worker adapter contract, and photo regression.

## Current blockers
- No selected/verified video model with a stable API contract.
- No configured long-running worker or FFmpeg runtime.
- No queue or private temporary storage provisioned.
- No provider credentials or approved budget.
- No authorized sample clip for end-to-end verification.

Until all blockers are resolved and the checklist passes, keep VIDEO unavailable in production.
