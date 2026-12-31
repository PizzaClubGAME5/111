# FACE SWAP model selection and release gate

**Decision: no model or weights are approved for bundling yet.**

A video face-swap pipeline requires more than a runtime. It needs a compatible detector, face alignment/landmark model, swap model, and often restoration or blending stages. Every component and every weight file has its own provenance and license.

## Mandatory approval checklist

- [ ] Identify exact project, version, immutable commit and model file hashes.
- [ ] Review source-code license and each model-weight license separately.
- [ ] Confirm commercial/non-commercial use, redistribution, attribution and derivative restrictions.
- [ ] Confirm provenance and permitted use of training data where documented.
- [ ] Inspect model input/output tensor names, shapes, data types, color order and normalization.
- [ ] Validate ONNX operator compatibility with Android ONNX Runtime Mobile and iOS Core ML/ONNX.
- [ ] Quantize only after measuring quality loss and memory savings.
- [ ] Scan model files and dependencies; pin versions and hashes.
- [ ] Document the intended-use safeguards and require consent for depicted people.

## Device-specific decision

### Redmi A5, 4 GB RAM

Start with a quantized CPU model and strict memory limits. XNNPACK/NNAPI are experiments, not guaranteed accelerators. Reject model packages that exceed the measured memory budget or cause repeated thermal throttling/ANRs. Do not count storage-backed RAM expansion as physical RAM.

### iPhone 12 Pro Max

Evaluate a Core ML package on actual A14 hardware. Do not assume Android model compatibility implies Core ML compatibility or performance.

## Release rule

No model weights, app build, or VIDEO enablement may be described as complete until licensing, integrity, device, privacy, audio-sync, cancellation, cleanup and regression gates pass. No cloud fallback is permitted.
