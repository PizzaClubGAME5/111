import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_VIDEO_LIMITS, validateVideoMetadata, canTransitionJob,
  transitionJob, normalizeProgress
} from "../video/job-contract.js";

const valid = {
  size: 8_000_000, container: "mp4", videoCodec: "h264",
  audioCodec: "aac", durationSeconds: 12, width: 1280,
  height: 720, fps: 30
};

test("accepts metadata inside the conservative default limits", () => {
  assert.deepEqual(validateVideoMetadata(valid), []);
});

test("rejects unsupported container, duration, dimensions and codec", () => {
  const errors = validateVideoMetadata({
    ...valid, container: "avi", durationSeconds: 99,
    width: 3840, videoCodec: "vp9"
  });
  assert.ok(errors.includes("CONTAINER_UNSUPPORTED"));
  assert.ok(errors.includes("DURATION_UNSUPPORTED"));
  assert.ok(errors.includes("DIMENSIONS_UNSUPPORTED"));
  assert.ok(errors.includes("VIDEO_CODEC_UNSUPPORTED"));
});

test("rejects missing metadata and oversized uploads", () => {
  assert.deepEqual(validateVideoMetadata(null), ["METADATA_REQUIRED"]);
  assert.ok(validateVideoMetadata({ ...valid, size: DEFAULT_VIDEO_LIMITS.maxBytes + 1 }).includes("FILE_SIZE_UNSUPPORTED"));
});

test("job state machine allows only forward pipeline transitions", () => {
  assert.equal(canTransitionJob("queued", "validating"), true);
  assert.equal(canTransitionJob("processing", "completed"), false);
  assert.equal(canTransitionJob("completed", "processing"), false);
  assert.equal(canTransitionJob("processing", "cancelling"), true);
});

test("transition returns a new job and timestamp", () => {
  const job = { id: "job_test", state: "queued", createdAt: "2026-01-01T00:00:00Z" };
  const next = transitionJob(job, "validating", "2026-01-01T00:00:01Z");
  assert.equal(job.state, "queued");
  assert.equal(next.state, "validating");
  assert.equal(next.updatedAt, "2026-01-01T00:00:01Z");
  assert.throws(() => transitionJob(next, "completed"), /JOB_TRANSITION_INVALID/);
});

test("progress rejects fabricated or out-of-range values", () => {
  assert.deepEqual(normalizeProgress("processing", 42.4), { stage: "processing", percent: 42 });
  assert.throws(() => normalizeProgress("processing", 140), /JOB_PROGRESS_INVALID/);
  assert.throws(() => normalizeProgress("completed", 99), /JOB_PROGRESS_INVALID/);
});
