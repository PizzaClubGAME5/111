# Personal-use scope and model licensing decision

**Project scope confirmed by the owner:** FACE SWAP is for the owner's personal use only. It is not intended for public release, resale, commercial deployment, or distribution to other users.

## Product constraints

- All photo and video processing stays on the device.
- No cloud fallback, remote inference, upload, account, or paid processing service.
- Preserve the existing photo workflow; video work must not regress it.
- Do not enable the video control until the real on-device pipeline passes device tests.
- Require the user's authorization for every depicted real person's likeness.

## Personal use does not waive model terms

Personal/non-commercial intent is not, by itself, proof that a model license permits private consumer use. Some licenses are limited to academic research; some have additional use restrictions; code and weights can have different terms. The exact license for every code component, model weight, conversion, and dependency must be checked independently.

## ff-android evaluation outcome

The upstream ff-android project is an Android-only offline implementation and remains a **reference/benchmark candidate only**. It is not approved for copying or integration into this repository.

Its published model card identifies mixed terms, including:
- `yoloface_8n`: GPL-3.0
- `arcface_w600k_r50` and `inswapper_128`: Non-Commercial
- `hyperswap_1a_256`: ResearchRAIL
- `gpen_bfr_256` and `wav2lip_gan_96`: Non-Commercial
- `2dfan4` weights: research-only terms
- `nsfw_2`: Apache-2.0
- LivePortrait components: MIT

The upstream FaceFusion pipeline also identifies OpenRAIL-AS use restrictions. These summaries are not a substitute for reading each full license and its exact version. In particular, a Non-Commercial label must not be interpreted as automatic permission for all private/personal uses, and ResearchRAIL must not be assumed to cover ordinary personal entertainment.

The candidate's published performance figures are primarily from a Snapdragon 8 Elite. They do not establish performance or compatibility on the Redmi A5's UNISOC T7250. The published non-Qualcomm model set is large, and its performance has not been validated on the target Redmi device.

## Approval conditions before selecting any model

1. Identify the exact upstream source, immutable revision, model file, hash, and complete license text.
2. Confirm that the license expressly permits this project's intended private use and any required local installation/conversion. If unclear, obtain written permission or reject the component.
3. Check the model weights separately from the source-code license.
4. Prefer a model/runtime combination that can be used locally on both target devices without a server.
5. Benchmark on the Redmi A5 (4 GB RAM, Android 15 Go) and iPhone 12 Pro Max before making performance claims.
6. Keep model weights out of Git unless redistribution rights are explicit.

## Current decision

**No model or weights are approved yet.** Do not copy ff-android code or weights, add its models to this repository, or treat personal-use scope as a license exemption. Continue with architecture and codec work that does not depend on unapproved model assets. Keep VIDEO disabled until the complete pipeline, consent safeguards, export/audio synchronization, cancellation, cleanup, and real-device regression tests pass.

## Sources checked

- ff-android project: https://github.com/AbrahamPaulJ/ff-android
- ff-android model card and per-model license summary: https://huggingface.co/AbrahamPJ/facefusion-mobile-models
- FaceFusion license notice: https://github.com/facefusion/facefusion/blob/master/LICENSE.md
- InsightFace license policy: https://github.com/deepinsight/insightface
