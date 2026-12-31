# FACE SWAP — Android native target

**Status: scaffold/contract only; no video inference is implemented.**

Target device: Xiaomi Redmi A5, 4 GB physical RAM, Android 15 Go Edition.

## Architecture

- Native Kotlin application, independent from the existing web page and Windows worker.
- User-selected media URIs only; use Android Photo Picker / Storage Access Framework.
- Incremental decode/encode with MediaExtractor, MediaCodec and MediaMuxer.
- ONNX Runtime Mobile is the candidate inference runtime. Start with quantized CPU execution; benchmark XNNPACK and NNAPI separately. Provider availability does not guarantee model acceleration on a specific device.
- One job at a time, bounded frame buffers, cancellation and cleanup.
- No network permission is needed by the video engine. No media, frames, face data, embeddings or outputs may be uploaded.
- No silent cloud fallback.

## Redmi A5 initial test envelope

Proposed first benchmark only: 3–5 seconds, up to 854x480, one face, one job at a time. These are conservative test limits, not a performance guarantee. Reject unsupported inputs and low-memory/low-storage conditions before inference. Never use Android RAM expansion as physical RAM.

## Not yet implemented

- Gradle project / installable APK.
- Media picker and codec pipeline.
- Face detection, alignment and swap model.
- ONNX Runtime session and provider selection.
- Audio remux and output verification.
- Device profiling, instrumentation tests and release signing.

The source file `app/src/main/java/app/faceswap/mobile/video/VideoJobContract.kt` defines the job interface and states only. Do not expose VIDEO as ready until a reviewed model and a real Redmi A5 test pass all acceptance gates in `docs/mobile-local-video-foundation.md`.

## Build environment

Build and test with Android Studio, Android SDK/NDK as required by the selected runtime, and a physical Redmi A5. A successful web deployment or Windows worker test is not an Android validation.
