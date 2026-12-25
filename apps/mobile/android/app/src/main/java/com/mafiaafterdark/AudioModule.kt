package com.mafiaafterdark

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.SoundPool
import android.media.ToneGenerator
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.ConcurrentHashMap

class AudioModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val audioManager: AudioManager =
        reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null
    private var musicPlayer: MediaPlayer? = null
    private var fadingOutPlayer: MediaPlayer? = null
    private var currentMusicRes: String? = null
    private var previousMusicRes: String? = null
    private var currentResId: Int = 0
    private var playerInstanceSeq: Int = 0
    private var currentPlayerId: Int = 0
    private var musicVolume: Float = 0.72f
    private var isDucked: Boolean = false
    private val mainHandler = android.os.Handler(android.os.Looper.getMainLooper())

    private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
        when (focusChange) {
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
                isDucked = true
                applyEffectiveMusicVolume()
            }
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> {
                pauseMusic()
            }
            AudioManager.AUDIOFOCUS_GAIN -> {
                isDucked = false
                applyEffectiveMusicVolume()
                resumeMusic()
            }
            AudioManager.AUDIOFOCUS_LOSS -> {
                pauseMusic()
            }
        }
    }

    private val soundPool: SoundPool = SoundPool.Builder()
        .setMaxStreams(6)
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        )
        .build()

    private val loadedSounds = ConcurrentHashMap<String, Int>()
    private val pendingVolumes = ConcurrentHashMap<Int, Float>()

    init {
        soundPool.setOnLoadCompleteListener { pool, sampleId, status ->
            if (status == 0) {
                val vol = pendingVolumes.remove(sampleId)
                if (vol != null) {
                    pool.play(sampleId, vol, vol, 1, 0, 1.0f)
                }
            } else {
                pendingVolumes.remove(sampleId)
            }
        }
    }

    override fun getName(): String = "AudioModule"

    @ReactMethod
    fun requestAudioFocus(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusChangeListener)
                    .build()
                focusRequest = req
                val granted = audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
                promise.resolve(granted)
            } else {
                @Suppress("DEPRECATION")
                val granted = audioManager.requestAudioFocus(
                    focusChangeListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN
                ) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
                promise.resolve(granted)
            }
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun abandonAudioFocus() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                audioManager.abandonAudioFocus(null)
            }
        } catch (_: Exception) {}
    }

    @ReactMethod
    fun playSfx(resourceName: String, volume: Double, promise: Promise) {
        try {
            val vol = volume.toFloat().coerceIn(0f, 1f)
            if (vol <= 0f) {
                promise.resolve(true)
                return
            }
            val existingId = loadedSounds[resourceName]
            if (existingId != null) {
                soundPool.play(existingId, vol, vol, 1, 0, 1.0f)
                promise.resolve(true)
                return
            }
            val resId = reactContext.resources.getIdentifier(
                resourceName,
                "raw",
                reactContext.packageName
            )
            if (resId == 0) {
                promise.resolve(false)
                return
            }
            val sampleId = soundPool.load(reactContext, resId, 1)
            loadedSounds[resourceName] = sampleId
            pendingVolumes[sampleId] = vol
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun preloadSfx(resourceNames: com.facebook.react.bridge.ReadableArray, promise: Promise) {
        try {
            for (i in 0 until resourceNames.size()) {
                val name = resourceNames.getString(i) ?: continue
                if (!loadedSounds.containsKey(name)) {
                    val resId = reactContext.resources.getIdentifier(name, "raw", reactContext.packageName)
                    if (resId != 0) {
                        val sampleId = soundPool.load(reactContext, resId, 1)
                        loadedSounds[name] = sampleId
                    }
                }
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun playMusic(resourceName: String, volume: Double, loop: Boolean, promise: Promise) {
        try {
            val vol = volume.toFloat().coerceIn(0f, 1f)
            musicVolume = vol
            if (currentMusicRes == resourceName && musicPlayer?.isPlaying == true) {
                applyEffectiveMusicVolume()
                promise.resolve(true)
                return
            }
            val resId = reactContext.resources.getIdentifier(
                resourceName,
                "raw",
                reactContext.packageName
            )
            if (resId == 0) {
                promise.resolve(false)
                return
            }
            val nextPlayer = MediaPlayer.create(reactContext, resId)
            if (nextPlayer == null) {
                promise.resolve(false)
                return
            }
            nextPlayer.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            nextPlayer.isLooping = loop

            val oldPlayer = musicPlayer
            previousMusicRes = currentMusicRes
            musicPlayer = nextPlayer
            currentMusicRes = resourceName
            currentResId = resId
            playerInstanceSeq += 1
            currentPlayerId = playerInstanceSeq
            mainHandler.removeCallbacksAndMessages(null)
            android.util.Log.i(
                "MafiaAudioDiag",
                "playMusic res=$resourceName resId=$resId playerId=$currentPlayerId prev=$previousMusicRes vol=$vol loop=$loop mode=${audioManager.mode}"
            )

            if (oldPlayer != null && oldPlayer.isPlaying) {
                // Smooth 400ms crossfade
                try { fadingOutPlayer?.release() } catch (_: Exception) {}
                fadingOutPlayer = oldPlayer
                nextPlayer.setVolume(0f, 0f)
                nextPlayer.start()
                val steps = 8
                val stepMs = 50L
                for (step in 1..steps) {
                    val frac = step.toFloat() / steps.toFloat()
                    mainHandler.postDelayed({
                        val targetVol = if (isDucked) musicVolume * 0.28f else musicVolume
                        try { nextPlayer.setVolume(targetVol * frac, targetVol * frac) } catch (_: Exception) {}
                        try { oldPlayer.setVolume(targetVol * (1f - frac), targetVol * (1f - frac)) } catch (_: Exception) {}
                        if (step == steps) {
                            try {
                                oldPlayer.stop()
                                oldPlayer.release()
                            } catch (_: Exception) {}
                            if (fadingOutPlayer == oldPlayer) fadingOutPlayer = null
                        }
                    }, step * stepMs)
                }
            } else {
                stopPlayerQuietly(oldPlayer)
                applyEffectiveMusicVolume()
                nextPlayer.start()
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    private fun stopPlayerQuietly(player: MediaPlayer?) {
        if (player == null) return
        try {
            player.stop()
            player.release()
        } catch (_: Exception) {}
    }

    @ReactMethod
    fun setMusicVolume(volume: Double) {
        musicVolume = volume.toFloat().coerceIn(0f, 1f)
        applyEffectiveMusicVolume()
    }

    @ReactMethod
    fun duckMusic(ducked: Boolean) {
        isDucked = ducked
        applyEffectiveMusicVolume()
    }

    @ReactMethod
    fun pauseMusic() {
        try {
            if (musicPlayer?.isPlaying == true) {
                musicPlayer?.pause()
            }
        } catch (_: Exception) {}
    }

    @ReactMethod
    fun resumeMusic() {
        try {
            if (musicPlayer != null && musicPlayer?.isPlaying == false && musicVolume > 0f) {
                musicPlayer?.start()
            }
        } catch (_: Exception) {}
    }

    @ReactMethod
    fun setVoiceCommunicationMode(enabled: Boolean) {
        try {
            if (enabled) {
                audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
                val hasExternal = audioManager.isWiredHeadsetOn || audioManager.isBluetoothScoOn || audioManager.isBluetoothA2dpOn
                audioManager.isSpeakerphoneOn = !hasExternal
            } else {
                audioManager.isSpeakerphoneOn = false
                audioManager.mode = AudioManager.MODE_NORMAL
            }
        } catch (_: Exception) {}
    }

    private fun applyEffectiveMusicVolume() {
        val effective = if (isDucked) musicVolume * 0.25f else musicVolume
        try {
            musicPlayer?.setVolume(effective, effective)
        } catch (_: Exception) {}
    }

    private fun stopMusicInternal() {
        try {
            musicPlayer?.stop()
            musicPlayer?.release()
        } catch (_: Exception) {}
        musicPlayer = null
        currentMusicRes = null
    }

    @ReactMethod
    fun playTone(toneType: Int, durationMs: Int, volumePercent: Int, promise: Promise) {
        try {
            val vol = volumePercent.coerceIn(0, 100)
            val tg = ToneGenerator(AudioManager.STREAM_MUSIC, vol)
            tg.startTone(toneType, durationMs)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun getAudioDiagnostics(promise: Promise) {
        try {
            val map = com.facebook.react.bridge.Arguments.createMap()
            map.putString("currentTrack", currentMusicRes ?: "none")
            map.putString("previousTrack", previousMusicRes ?: "none")
            map.putInt("androidResId", currentResId)
            map.putInt("playerInstanceId", currentPlayerId)
            map.putDouble("effectiveGain", (if (isDucked) musicVolume * 0.28f else musicVolume).toDouble())
            map.putBoolean("isDucked", isDucked)
            map.putBoolean("isPlaying", musicPlayer?.isPlaying == true)
            map.putInt("playbackPositionMs", try { musicPlayer?.currentPosition ?: 0 } catch (_: Exception) { 0 })
            map.putInt("audioMode", audioManager.mode)
            @Suppress("DEPRECATION")
            val route = when {
                audioManager.isBluetoothScoOn || audioManager.isBluetoothA2dpOn -> "bluetooth"
                audioManager.isWiredHeadsetOn -> "wired"
                audioManager.isSpeakerphoneOn -> "speaker"
                else -> "media_output"
            }
            map.putString("activeOutputRoute", route)
            promise.resolve(map)
        } catch (e: Exception) {
            promise.resolve(null)
        }
    }

    @ReactMethod
    fun stopMusic() {
        mainHandler.removeCallbacksAndMessages(null)
        stopPlayerQuietly(fadingOutPlayer)
        fadingOutPlayer = null
        stopMusicInternal()
    }

    override fun invalidate() {
        stopMusicInternal()
        try {
            soundPool.release()
        } catch (_: Exception) {}
        abandonAudioFocus()
        super.invalidate()
    }
}
