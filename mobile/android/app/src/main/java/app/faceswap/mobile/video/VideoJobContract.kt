package app.faceswap.mobile.video

import java.util.UUID

/**
 * Platform-neutral job contract for the native on-device video pipeline.
 *
 * This contract deliberately contains no inference implementation. A job must not
 * be marked completed until a reviewed model has actually processed every frame
 * and the exported MP4 has passed media verification.
 */
enum class VideoJobState {
    QUEUED, VALIDATING, DECODING, DETECTING, SWAPPING, ENCODING,
    VERIFYING, COMPLETED, FAILED, CANCELLED
}

enum class VideoFailure {
    UNSUPPORTED_VIDEO, UNSUPPORTED_IMAGE, DURATION_LIMIT, DIMENSION_LIMIT,
    INSUFFICIENT_MEMORY, INSUFFICIENT_STORAGE, THERMAL_LIMIT,
    MODEL_NOT_INSTALLED, MODEL_LICENSE_UNVERIFIED, MODEL_INCOMPATIBLE,
    DECODE_FAILED, INFERENCE_FAILED, ENCODE_FAILED, AUDIO_MUX_FAILED,
    OUTPUT_VERIFICATION_FAILED, CANCELLED
}

data class VideoInput(
    val sourceVideoUri: String,
    val referenceImageUri: String,
    val consentConfirmed: Boolean
)

data class VideoLimits(
    val maxDurationMs: Long = 5_000,
    val maxWidth: Int = 854,
    val maxHeight: Int = 480,
    val maxFrameRate: Int = 30,
    val maxInputBytes: Long = 50L * 1024L * 1024L,
    val maxReferenceBytes: Long = 10L * 1024L * 1024L
)

data class VideoJobSnapshot(
    val id: String,
    val state: VideoJobState,
    /** Null until progress can be measured; never fabricate progress. */
    val progressPercent: Int? = null,
    val outputUri: String? = null,
    val failure: VideoFailure? = null
)

fun interface VideoJobObserver {
    fun onChanged(snapshot: VideoJobSnapshot)
}

/**
 * Implementations must be local-only. Do not implement a network/cloud fallback.
 * Returned outputUri must be a user-accessible local URI, not a remote URL.
 */
interface OnDeviceVideoEngine {
    fun submit(input: VideoInput, observer: VideoJobObserver): String
    fun cancel(jobId: String)
    fun close()
}

internal fun validateConsent(input: VideoInput) {
    require(input.consentConfirmed) { "Explicit consent is required." }
    require(input.sourceVideoUri.isNotBlank()) { "A source video is required." }
    require(input.referenceImageUri.isNotBlank()) { "A reference image is required." }
}

internal fun newVideoJobId(): String = UUID.randomUUID().toString()
