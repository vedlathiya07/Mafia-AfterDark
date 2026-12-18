package com.mafiaafterdark

import android.speech.tts.TextToSpeech
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.Locale

class TtsModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), TextToSpeech.OnInitListener {

    private var tts: TextToSpeech? = null
    private var ready = false

    init {
        tts = TextToSpeech(reactContext, this)
    }

    override fun getName(): String = "TtsModule"

    override fun onInit(status: Int) {
        ready = status == TextToSpeech.SUCCESS
    }

    @ReactMethod
    fun speak(text: String, language: String, rate: Double, pitch: Double, promise: Promise) {
        if (!ready || tts == null) {
            promise.resolve(false)
            return
        }
        val locale = when (language) {
            "hi" -> Locale("hi", "IN")
            "gu" -> Locale("gu", "IN")
            else -> Locale.US
        }
        tts?.language = locale
        tts?.setSpeechRate(rate.toFloat())
        tts?.setPitch(pitch.toFloat())
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "mod_${System.currentTimeMillis()}")
        promise.resolve(true)
    }

    @ReactMethod
    fun stop() {
        tts?.stop()
    }

    override fun invalidate() {
        tts?.stop()
        tts?.shutdown()
        super.invalidate()
    }
}
