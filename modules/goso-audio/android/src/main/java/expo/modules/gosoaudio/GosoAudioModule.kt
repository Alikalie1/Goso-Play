package expo.modules.gosoaudio

import android.media.audiofx.BassBoost
import android.media.audiofx.Equalizer
import android.media.audiofx.LoudnessEnhancer
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GosoAudioModule : Module() {
  private var player: ExoPlayer? = null
  private var equalizer: Equalizer? = null
  private var bassBoost: BassBoost? = null
  private var loudness: LoudnessEnhancer? = null
  private var eqEnabled = true
  private var bandLevels = mutableListOf<Int>()
  private var bassStrength = 200

  override fun definition() = ModuleDefinition {
    Name("GosoAudio")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      val exoPlayer = ExoPlayer.Builder(context).build()
      exoPlayer.addListener(object : Player.Listener {
        override fun onAudioSessionIdChanged(audioSessionId: Int) {
          attachEffects(audioSessionId)
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
          sendEvent("onPlaybackState", mapOf(
            "state" to playbackState,
            "positionMs" to exoPlayer.currentPosition,
            "durationMs" to exoPlayer.duration.coerceAtLeast(0),
            "audioSessionId" to exoPlayer.audioSessionId
          ))
        }

        override fun onPlayerError(error: androidx.media3.common.PlaybackException) {
          sendEvent("onPlaybackError", mapOf("message" to (error.message ?: "Playback failed")))
        }
      })
      player = exoPlayer
    }

    OnDestroy {
      releaseEffects()
      player?.release()
      player = null
    }

    Function("setQueue") { tracks: List<Map<String, Any?>>, index: Int ->
      val exoPlayer = player ?: throw IllegalStateException("Goso Audio player is not ready")
      val mediaItems = tracks.map { track ->
        MediaItem.Builder()
          .setUri(track["uri"] as String)
          .setMediaMetadata(
            androidx.media3.common.MediaMetadata.Builder()
              .setTitle(track["title"] as? String)
              .build()
          )
          .build()
      }
      exoPlayer.setMediaItems(mediaItems, index.coerceIn(0, mediaItems.size.coerceAtLeast(1) - 1), 0)
      exoPlayer.prepare()
    }

    Function("play") {
      player?.play()
    }

    Function("pause") {
      player?.pause()
    }

    Function("seekTo") { seconds: Double ->
      player?.seekTo((seconds * 1000).toLong())
    }

    Function("next") {
      player?.seekToNextMediaItem()
    }

    Function("previous") {
      player?.seekToPreviousMediaItem()
    }

    AsyncFunction("setEq") { settings: Map<String, Any?> ->
      eqEnabled = settings["enabled"] as? Boolean ?: true
      val levels = settings["bandLevels"] as? List<*> ?: emptyList<Any?>()
      bandLevels = levels.mapNotNull { (it as? Number)?.toInt() }.toMutableList()
      bassStrength = ((settings["bassStrength"] as? Number)?.toInt() ?: 200).coerceIn(0, 100)
      player?.audioSessionId?.takeIf { it > 0 }?.let { attachEffects(it) }
    }

    AsyncFunction("getEqInfo") {
      val exoPlayer = player
      val eq = equalizer
      if (exoPlayer == null) {
        mapOf(
          "bandCount" to 0,
          "centerFreqsHz" to emptyList<Int>(),
          "minLevelMillibel" to 0,
          "maxLevelMillibel" to 0,
          "audioSessionId" to 0
        )
      } else {
        mapOf(
          "bandCount" to (eq?.numberOfBands ?: 0),
          "centerFreqsHz" to (0 until (eq?.numberOfBands ?: 0)).map { band ->
            eq?.getCenterFreq(band.toShort())?.toInt() ?: 0
          },
          "minLevelMillibel" to (eq?.bandLevelRange?.get(0) ?: 0).toInt(),
          "maxLevelMillibel" to (eq?.bandLevelRange?.get(1) ?: 0).toInt(),
          "audioSessionId" to exoPlayer.audioSessionId
        )
      }
    }
  }

  @Synchronized
  private fun releaseEffects() {
    try { equalizer?.enabled = false } catch (_: Throwable) {}
    try { bassBoost?.enabled = false } catch (_: Throwable) {}
    try { loudness?.enabled = false } catch (_: Throwable) {}
    try { equalizer?.release() } catch (_: Throwable) {}
    try { bassBoost?.release() } catch (_: Throwable) {}
    try { loudness?.release() } catch (_: Throwable) {}
    equalizer = null
    bassBoost = null
    loudness = null
  }

  @Synchronized
  private fun attachEffects(audioSessionId: Int) {
    if (audioSessionId == 0) return
    releaseEffects()
    if (!eqEnabled) return

    try {
      val eq = Equalizer(0, audioSessionId)
      eq.enabled = true
      val range = eq.bandLevelRange
      val minLevel = range[0]
      val maxLevel = range[1]
      val bandCount = eq.numberOfBands
      val mappedLevels = if (bandLevels.isNotEmpty()) {
        (0 until bandCount).map { actualBand ->
          val uiBand = ((actualBand.toFloat() / bandCount.coerceAtLeast(1).toFloat()) * bandLevels.size).toInt()
            .coerceIn(0, bandLevels.size - 1)
          val millibel = bandLevels[uiBand] * 100
          millibel.coerceIn(minLevel.toInt(), maxLevel.toInt()).toShort()
        }
      } else emptyList()
      mappedLevels.forEachIndexed { index, level ->
        eq.setBandLevel(index.toShort(), level)
      }
      equalizer = eq
    } catch (_: Throwable) {}

    try {
      val bass = BassBoost(0, audioSessionId)
      bass.enabled = bassStrength > 0
      bass.setStrength((bassStrength * 10).coerceIn(0, 1000).toShort())
      bassBoost = bass
    } catch (_: Throwable) {}

    try {
      val loudnessEnhancer = LoudnessEnhancer(audioSessionId)
      loudnessEnhancer.setTargetGain(150)
      loudnessEnhancer.enabled = true
      loudness = loudnessEnhancer
    } catch (_: Throwable) {}
  }
}
