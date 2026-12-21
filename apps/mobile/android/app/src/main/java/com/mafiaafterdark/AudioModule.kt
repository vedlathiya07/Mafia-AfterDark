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
    private var currentMusicRes: String? = null
    private var musicVolume: Float = 0.6f
    private var isDucked: Boolean = false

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
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .build()
                focusRequest = req
                val granted = audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
                promise.resolve(granted)
            } else {
                @Suppress("DEPRECATION")
                val granted = audioManager.requestAudioFocus(
                    null,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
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
    fun playMusic(resourceName: String, volume: Double, loop: Boolean, promise: Promise) {
        try {
            val vol = volume.toFloat().coerceIn(0f, 1f)
            musicVolume = vol
            if (currentMusicRes == resourceName && musicPlayer?.isPlaying == true) {
                applyEffectiveMusicVolume()
                promise.resolve(true)
                return
            }
            stopMusicInternal()
            val resId = reactContext.resources.getIdentifier(
                resourceName,
                "raw",
                reactContext.packageName
            )
            if (resId == 0) {
                promise.resolve(false)
                return
            }
            val player = MediaPlayer.create(reactContext, resId)
            if (player == null) {
                promise.resolve(false)
                return
            }
            player.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            player.isLooping = loop
            musicPlayer = player
            currentMusicRes = resourceName
            applyEffectiveMusicVolume()
            player.start()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.resolve(false)
        }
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
    fun stopMusic() {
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
