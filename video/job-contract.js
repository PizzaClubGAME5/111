export const VIDEO_JOB_STATES = Object.freeze([
  "queued", "validating", "extracting", "processing", "muxing",
  "verifying", "completed", "failed", "cancelling", "cancelled"
]);

const transitions = Object.freeze({
  queued: ["validating", "cancelling", "failed"],
  validating: ["extracting", "cancelling", "failed"],
  extracting: ["processing", "cancelling", "failed"],
  processing: ["muxing", "cancelling", "failed"],
  muxing: ["verifying", "cancelling", "failed"],
  verifying: ["completed", "cancelling", "failed"],
  cancelling: ["cancelled", "failed"],
  completed: [], failed: [], cancelled: []
});

export const DEFAULT_VIDEO_LIMITS = Object.freeze({
  maxBytes: 100 * 1024 * 1024,
  maxDurationSeconds: 15,
  maxWidth: 1920,
  maxHeight: 1080,
  allowedContainers: ["mp4", "mov"],
  allowedVideoCodecs: ["h264", "hevc"],
  allowedAudioCodecs: ["aac", "mp3", "opus", "none"]
});

export function validateVideoMetadata(meta, limits = DEFAULT_VIDEO_LIMITS) {
  const errors = [];
  if (!meta || typeof meta !== "object") return ["METADATA_REQUIRED"];
  if (!Number.isSafeInteger(meta.size) || meta.size <= 0 || meta.size > limits.maxBytes) errors.push("FILE_SIZE_UNSUPPORTED");
  if (!limits.allowedContainers.includes(String(meta.container || "").toLowerCase())) errors.push("CONTAINER_UNSUPPORTED");
  if (!limits.allowedVideoCodecs.includes(String(meta.videoCodec || "").toLowerCase())) errors.push("VIDEO_CODEC_UNSUPPORTED");
  if (!limits.allowedAudioCodecs.includes(String(meta.audioCodec || "none").toLowerCase())) errors.push("AUDIO_CODEC_UNSUPPORTED");
  if (!Number.isFinite(meta.durationSeconds) || meta.durationSeconds <= 0 || meta.durationSeconds > limits.maxDurationSeconds) errors.push("DURATION_UNSUPPORTED");
  if (!Number.isInteger(meta.width) || !Number.isInteger(meta.height) || meta.width < 1 || meta.height < 1 || meta.width > limits.maxWidth || meta.height > limits.maxHeight) errors.push("DIMENSIONS_UNSUPPORTED");
  if (!Number.isFinite(meta.fps) || meta.fps <= 0 || meta.fps > 60) errors.push("FRAME_RATE_UNSUPPORTED");
  return errors;
}

export function canTransitionJob(from, to) {
  return Boolean(transitions[from]?.includes(to));
}

export function transitionJob(job, nextState, now = new Date().toISOString()) {
  if (!job || typeof job !== "object" || !VIDEO_JOB_STATES.includes(job.state)) {
    throw new TypeError("JOB_STATE_INVALID");
  }
  if (!canTransitionJob(job.state, nextState)) throw new Error("JOB_TRANSITION_INVALID");
  return { ...job, state: nextState, updatedAt: now };
}

export function normalizeProgress(stage, percent) {
  const stages = ["queued", "validating", "extracting", "processing", "muxing", "verifying", "completed"];
  if (!stages.includes(stage) || !Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new TypeError("JOB_PROGRESS_INVALID");
  }
  if (stage === "completed" && percent !== 100) throw new TypeError("JOB_PROGRESS_INVALID");
  return { stage, percent: Math.round(percent) };
}
