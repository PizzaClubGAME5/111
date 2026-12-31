# Mobile on-device video Face Swap foundation

Status: architecture and device profile only. This is **not** an implemented Android/iOS engine, APK, or validated video feature.

## Product boundary

- Keep the existing photo Face Swap flow unchanged.
- Video processing must happen on the phone itself. Do not upload source video, reference face, frames, embeddings, or rendered output to Vercel, Hugging Face, or another remote service.
- Do not add paid cloud inference, storage, tunnels, subscriptions, or automatic cloud fallback.
- Android and iOS are separate native targets. The existing browser UI and the Windows localhost worker are not mobile inference runtimes.
- Only process media the operator is authorized to use, with clear consent from people depicted. Do not enable non-consensual impersonation or sexual exploitation.

## Confirmed target devices

### Xiaomi Redmi A5 (user-confirmed 4 GB RAM)

Xiaomi's published specifications list:
- UNISOC T7250 octa-core CPU, up to 1.8 GHz.
- 4 GB physical LPDDR4X RAM and 128 GB eMMC 5.1 storage for the 4 GB configuration.
- Android 15 (Go Edition).
- Mali-G57 graphics.

The user-visible RAM extension borrows storage and must not be treated as physical RAM for model capacity or performance planning.

**Initial conservative profile (proposed, not benchmarked):**
- One video job at a time.
- First validation clips: 3-5 seconds, 480p output, 24/25/30 fps input only after metadata validation.
- Decode/process/encode frames incrementally; never load the whole video or all frames into memory.
- Reuse bounded frame buffers; release bitmaps/tensors promptly.
- Quantized model candidate, CPU/XNNPACK baseline. Evaluate NNAPI only on-device and keep CPU fallback only if the measured result is stable.
- Reject jobs early when free memory, storage, thermal state, duration, codec, or dimensions exceed safe limits.
- Do not promise real-time speed. Measure elapsed time, peak memory, thermal throttling, output quality, and battery use before increasing limits.

The 480p/3-5 second profile is a starting test envelope, not a guaranteed supported configuration. If the model cannot run reliably within the memory budget, keep video unavailable on this device rather than silently switching to cloud processing.

## Proposed Android implementation

Build a native Kotlin application module (not a browser/Termux workaround):
1. Use Android Photo Picker / Storage Access Framework for user-selected source video and reference image. Do not request broad storage access.
2. Use MediaExtractor + MediaCodec for incremental video decode and encode, and MediaMuxer to preserve/mux audio where supported.
3. Use ONNX Runtime Mobile with a reviewed, quantized face-detection / alignment / swap model pipeline. Start with CPU/XNNPACK. Treat NNAPI as an optional benchmarked provider, not an assumption about the T7250/Mali driver.
4. Keep inference in bounded batches, preferably one frame at a time on the Redmi A5. Avoid unbounded frame queues and full-resolution bitmap copies.
5. Track cancellation and app lifecycle; delete temporary frames, tensors, and intermediate media on completion, failure, cancellation, or explicit deletion.
6. Preserve source audio by remuxing the original audio stream where technically compatible. Verify duration, video/audio streams, and A/V sync before export.
7. Store the final MP4 only in a user-selected destination. No automatic upload, remote analytics containing media, or public result URL.

The exact model and weights are not selected yet. Before inclusion, review source code license, model-weight license, provenance, redistribution terms, supported operators, input/output tensor contracts, and face-swap use restrictions. Do not download or bundle weights until that review is complete.

## Proposed iOS implementation

Build a separate native Swift target:
- Use Photos picker / document picker for explicit media selection.
- Use AVFoundation for incremental decode, composition, audio preservation, and export.
- Evaluate ONNX Runtime Mobile with Core ML execution provider or a native Core ML-converted model on the A14 Bionic.
- Keep the same local-only privacy boundary and temporary-file cleanup rules.
- Do not claim parity with Android until an iPhone 12 Pro Max has passed real-device tests.

## Shared inference contract

Define a platform-neutral contract before implementing either UI:
- Input: reference image, source video URL, explicit consent, output profile.
- Output: job ID, truthful states (queued, decoding, detecting, swapping, encoding, verifying, completed/failed/cancelled), progress only when measurable, and a local exported MP4 URI.
- No fabricated percentage progress.
- No remote media URLs, cloud fallback, or telemetry payloads containing media or face data.
- Errors must be actionable (unsupported codec, insufficient memory/storage, thermal limit, model unavailable, export failure, cancellation).

## Required validation gates

### Gate A — model and licensing
- [ ] Select model architecture and exact immutable model version.
- [ ] Review application, dependency, and weight licenses separately.
- [ ] Verify model input/output tensors, supported operators, quantization, and provenance.
- [ ] Add model integrity hashes; do not bundle unverified weights.

### Gate B — Redmi A5 real-device prototype
- [ ] Build/install a debug APK on the user's Redmi A5.
- [ ] Confirm ABI, Android API level, ONNX Runtime package compatibility, and available execution providers.
- [ ] Benchmark a short, authorized 480p clip with a single reference face.
- [ ] Measure peak PSS/RAM, processing time, battery drain, thermal throttling, and crash/ANR behavior.
- [ ] Verify audio preservation, duration, A/V sync, cancellation, and temporary-file deletion.
- [ ] Run repeated jobs to detect memory leaks and storage accumulation.
- [ ] Keep the VIDEO entry disabled until every required gate passes.

### Gate C — iPhone 12 Pro Max
- [ ] Build a separate iOS target and select a reviewed Core ML / ONNX model path.
- [ ] Benchmark on physical iPhone 12 Pro Max hardware.
- [ ] Verify thermal behavior, memory, battery, audio, export, cancellation, and cleanup.
- [ ] Do not infer iOS readiness from Android results.

### Gate D — regression and release
- [ ] Confirm existing photo Face Swap behavior is unchanged.
- [ ] Verify no video bytes or derived face data leave the device (network inspection).
- [ ] Verify app remains functional offline after model installation.
- [ ] Run tests for malformed media, oversized files, low storage, low memory, app backgrounding, cancellation, and interrupted export.
- [ ] Publish separate Android and iOS release artifacts only after device validation.

## Current repository reality

The current repository contains a browser-based photo flow and a Windows Node.js/FaceFusion local worker foundation. It does not yet contain a native Android or iOS application module. The Windows worker requires Node.js, Python/FaceFusion, and FFmpeg and must not be presented as the Redmi A5 solution.

This document establishes the mobile implementation boundary and acceptance criteria. It does not activate the VIDEO tab, change the production photo flow, create an APK, or claim that on-device video processing is working.
