# FACE SWAP — iOS native target

**Status: architecture only; no Xcode project, model, or working video pipeline exists yet.**

Target device: iPhone 12 Pro Max (A14 Bionic).

## Proposed native stack

- Swift application with PhotosPicker / document picker for explicit media selection.
- AVFoundation for incremental decode, frame timing, audio preservation, and MP4 export.
- Core ML as the preferred native inference route; ONNX Runtime Mobile with CoreML EP is an alternative if the selected ONNX model and operators are compatible.
- Bounded frame buffers, one job at a time, cancellation and temporary-file cleanup.
- Strict local-only processing. No media or face-derived data sent to remote services, and no cloud fallback.

## Required gates

1. Choose an exact face detection/alignment/swap model and audit code and weight licenses independently.
2. Convert or package the model for Core ML / ONNX and verify operators and tensor contracts.
3. Build with Xcode on macOS; ONNX Runtime iOS builds require a Mac and Xcode.
4. Benchmark on a physical iPhone 12 Pro Max.
5. Verify thermal behavior, memory, battery, audio/video sync, export, cancellation, and deletion.
6. Keep video unavailable until the full device test passes.

This document is not an installable iOS app and does not claim video processing is complete.
