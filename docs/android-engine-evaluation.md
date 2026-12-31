# Android engine evaluation — Redmi A5

Research date: 2026-12-31.

## Candidate evaluated: ff-android

Project: https://github.com/AbrahamPaulJ/ff-android

The project's published README describes an offline Android image/video face-swap app, with a CPU/GPU fallback for non-Qualcomm phones and an automatic low-memory path. It says the general CPU/GPU path needs about 2 GB of memory after model load, while its low-memory mode reduces that by roughly half at approximately three times the processing time. Its stated hardware validation is primarily Snapdragon 8 Elite; it does not publish a Redmi A5 / UNISOC T7250 benchmark.

### Fit for Redmi A5

- The README says Android 12+ and 64-bit ARM are required; Redmi A5 ships Android 15 Go and a 64-bit UNISOC T7250 according to Xiaomi.
- The non-Qualcomm CPU/GPU path means a Qualcomm Hexagon NPU is not mandatory.
- The documented low-memory mode is promising for a 4 GB phone, but the Redmi A5 has not been tested. The app may still be too slow, memory hungry, or unstable on this SoC.
- Do not infer compatibility or acceptable performance from the README's Snapdragon benchmark.

### Licensing blocker

The project's own README identifies the upstream FaceFusion code as OpenRAIL-AS with use restrictions. It also states that arcface_w600k_r50 and inswapper_128 model weights are Non-Commercial, yoloface_8n is GPL-3.0, and hyperswap_1a_256 is ResearchRAIL. These licenses are not interchangeable and do not grant blanket rights to bundle all assets in FACE SWAP.

**Decision:** Do not copy, bundle, redistribute, or integrate this candidate's source/models into the user's repository until the applicable upstream and weight licenses have been reviewed and the intended use has been confirmed to be permitted. A public GitHub repository or downloadable APK does not establish permission to relicense or redistribute its model weights.

## Current recommendation

1. Treat ff-android as a technical benchmark candidate only, not as an approved dependency.
2. Obtain a clean, license-compatible model pipeline (detector, landmarks/alignment, swapper and any optional enhancer) or written permission for the exact model files.
3. Only then build a native Android test APK and benchmark on the physical Redmi A5, starting with low-memory CPU mode and short 480p clips.
4. Keep video disabled if peak memory, thermal stability, frame correctness, audio sync, or elapsed time is unacceptable.
5. Build iOS independently with Core ML/AVFoundation; Android compatibility does not imply iOS compatibility.

## Sources

- Xiaomi Mexico REDMI A5 specifications: https://www.mi.com/mx/product/redmi-a5/specs/
- ff-android published README and its stated hardware / low-memory behavior / license summary: https://github.com/AbrahamPaulJ/ff-android
- ONNX Runtime mobile deployment guidance: https://onnxruntime.ai/docs/tutorials/mobile/
- ONNX Runtime Core ML execution provider: https://onnxruntime.ai/docs/execution-providers/CoreML-ExecutionProvider.html

This is a research and licensing decision, not a successful build or device test.