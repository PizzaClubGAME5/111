# Video job contract module

This is a dependency-free contract layer and unit-test foundation, not a deployed video service.

- `video/job-contract.js` defines conservative initial media metadata limits, legal job state transitions, and progress validation.
- `test/video-job-contract.test.js` exercises those rules with Node's built-in test runner.
- `.github/workflows/video-contract.yml` runs these tests in GitHub Actions.

Important: metadata checks here are not a substitute for inspecting uploaded bytes with FFprobe. The server/worker must independently inspect the media, enforce authorization and quotas, and use private storage. Limits are provisional product defaults, not provider-confirmed capabilities. The current photo model is not a video provider.

Run locally with Node.js 22:

```sh
node --test test/video-job-contract.test.js
```
