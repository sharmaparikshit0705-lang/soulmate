package com.soulmate.ai;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int AUDIO_PERMISSION_CODE = 1001;

    private SpeechRecognizer speechRecognizer;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean listening = false;
    private String pendingLocale = "en-IN";
    private boolean pendingStartAfterPermission = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            int darkBg = Color.parseColor("#080C0D");
            window.setStatusBarColor(darkBg);
            window.setNavigationBarColor(darkBg);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            webView.addJavascriptInterface(new NativeVoiceBridge(), "SoulMateNative");
        }

        initTts();

        if (!hasAudioPermission() || !hasCameraPermission()) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA},
                    AUDIO_PERMISSION_CODE
            );
        }
    }

    private boolean hasAudioPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
    }

    private boolean hasCameraPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void initTts() {
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                tts.setSpeechRate(1.02f);
                tts.setPitch(1.04f);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {}

                    @Override
                    public void onDone(String utteranceId) {
                        evalJs("window.__nativeTtsDone && window.__nativeTtsDone()");
                    }

                    @Override
                    public void onError(String utteranceId) {
                        evalJs("window.__nativeTtsDone && window.__nativeTtsDone()");
                    }

                    @Override
                    public void onError(String utteranceId, int errorCode) {
                        evalJs("window.__nativeTtsDone && window.__nativeTtsDone()");
                    }
                });
            }
        });
    }

    private void evalJs(String script) {
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(script, null);
            }
        });
    }

    private void destroyRecognizer() {
        listening = false;
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
    }

    private void startNativeListening(String localeTag) {
        runOnUiThread(() -> {
            pendingLocale = (localeTag == null || localeTag.isEmpty()) ? "en-IN" : localeTag;
            if (!hasAudioPermission()) {
                pendingStartAfterPermission = true;
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        AUDIO_PERMISSION_CODE
                );
                return;
            }
            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                evalJs("window.__nativeSpeechError && window.__nativeSpeechError('unavailable')");
                return;
            }

            destroyRecognizer();

            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    listening = true;
                    evalJs("window.__nativeSpeechReady && window.__nativeSpeechReady()");
                }

                @Override
                public void onBeginningOfSpeech() {}

                @Override
                public void onRmsChanged(float rmsdB) {
                    float normalized = Math.max(0f, Math.min(1f, (rmsdB + 2f) / 12f));
                    evalJs("window.__nativeSpeechRms && window.__nativeSpeechRms(" + normalized + ")");
                }

                @Override
                public void onBufferReceived(byte[] buffer) {}

                @Override
                public void onEndOfSpeech() {
                    listening = false;
                }

                @Override
                public void onError(int error) {
                    listening = false;
                    String code;
                    switch (error) {
                        case SpeechRecognizer.ERROR_NO_MATCH:
                            code = "no-match";
                            break;
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                            code = "timeout";
                            break;
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                            code = "not-allowed";
                            break;
                        case SpeechRecognizer.ERROR_AUDIO:
                            code = "audio";
                            break;
                        case SpeechRecognizer.ERROR_NETWORK:
                        case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                            code = "network";
                            break;
                        case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                            code = "busy";
                            break;
                        default:
                            code = "error-" + error;
                            break;
                    }
                    evalJs("window.__nativeSpeechError && window.__nativeSpeechError(" + JSONObject.quote(code) + ")");
                }

                @Override
                public void onResults(Bundle results) {
                    listening = false;
                    ArrayList<String> matches = results != null
                            ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                    String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                    evalJs("window.__nativeSpeechResult && window.__nativeSpeechResult(" + JSONObject.quote(text) + ")");
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    ArrayList<String> matches = partialResults != null
                            ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            : null;
                    if (matches != null && !matches.isEmpty()) {
                        evalJs("window.__nativeSpeechPartial && window.__nativeSpeechPartial(" + JSONObject.quote(matches.get(0)) + ")");
                    }
                }

                @Override
                public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, pendingLocale);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, pendingLocale);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1600L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1400L);

            try {
                speechRecognizer.startListening(intent);
            } catch (Exception e) {
                listening = false;
                evalJs("window.__nativeSpeechError && window.__nativeSpeechError('start-failed')");
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == AUDIO_PERMISSION_CODE && pendingStartAfterPermission) {
            pendingStartAfterPermission = false;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startNativeListening(pendingLocale);
            } else {
                evalJs("window.__nativeSpeechError && window.__nativeSpeechError('not-allowed')");
            }
        }
    }

    @Override
    public void onDestroy() {
        destroyRecognizer();
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {}
            tts = null;
        }
        super.onDestroy();
    }

    private class NativeVoiceBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean hasMicPermission() {
            return hasAudioPermission();
        }

        @JavascriptInterface
        public void startListening(String localeTag) {
            startNativeListening(localeTag);
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(() -> {
                if (speechRecognizer != null && listening) {
                    try {
                        speechRecognizer.stopListening();
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void cancelListening() {
            runOnUiThread(MainActivity.this::destroyRecognizer);
        }

        @JavascriptInterface
        public void speak(String text, String localeTag) {
            speakWithGender(text, localeTag, "female");
        }

        @JavascriptInterface
        public void speakWithGender(String text, String localeTag, String gender) {
            runOnUiThread(() -> {
                if (!ttsReady || tts == null || text == null || text.trim().isEmpty()) {
                    evalJs("window.__nativeTtsDone && window.__nativeTtsDone()");
                    return;
                }
                try {
                    boolean wantMale = "male".equalsIgnoreCase(gender);
                    Locale loc = Locale.forLanguageTag((localeTag == null || localeTag.isEmpty()) ? "en-IN" : localeTag);
                    int avail = tts.isLanguageAvailable(loc);
                    if (avail >= TextToSpeech.LANG_AVAILABLE) {
                        tts.setLanguage(loc);
                    } else {
                        loc = Locale.forLanguageTag("en-IN");
                        tts.setLanguage(loc);
                    }

                    boolean matchedGender = applyNativeVoiceForGender(loc, wantMale);
                    if (wantMale) {
                        tts.setSpeechRate(matchedGender ? 0.97f : 0.96f);
                        tts.setPitch(matchedGender ? 0.97f : 0.88f);
                    } else {
                        tts.setSpeechRate(0.99f);
                        tts.setPitch(matchedGender ? 1.01f : 1.08f);
                    }
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "sm-" + System.currentTimeMillis());
                } catch (Exception e) {
                    evalJs("window.__nativeTtsDone && window.__nativeTtsDone()");
                }
            });
        }

        private boolean isMaleVoiceName(String name) {
            String n = name.toLowerCase(Locale.ROOT);
            return (n.contains("male") && !n.contains("female"))
                    || n.contains("-end-") || n.contains("-ene-") || n.contains("-enf-")
                    || n.contains("-hid-") || n.contains("-hie-")
                    || n.contains("-iom-") || n.contains("-iol-") || n.contains("-tpd-")
                    || n.contains("-rjs-") || n.contains("-fis-") || n.contains("-cne-")
                    || n.contains("ravi") || n.contains("prabhat") || n.contains("madhur")
                    || n.contains("valluvar") || n.contains("mohan") || n.contains("rishi");
        }

        private boolean isFemaleVoiceName(String name) {
            String n = name.toLowerCase(Locale.ROOT);
            return n.contains("female")
                    || n.contains("-ena-") || n.contains("-enc-") || n.contains("-ahp-")
                    || n.contains("-hia-") || n.contains("-hic-")
                    || n.contains("-sfg-") || n.contains("-iob-") || n.contains("-iog-") || n.contains("-tpc-")
                    || n.contains("heera") || n.contains("swara") || n.contains("neerja")
                    || n.contains("pallavi") || n.contains("shruti") || n.contains("aditi");
        }

        private boolean applyNativeVoiceForGender(Locale targetLocale, boolean wantMale) {
            try {
                Set<Voice> voices = tts.getVoices();
                if (voices == null || voices.isEmpty()) return false;

                String targetLang = targetLocale.getLanguage().toLowerCase(Locale.ROOT);
                String targetCountry = targetLocale.getCountry().toLowerCase(Locale.ROOT);
                List<Voice> matching = new ArrayList<>();

                for (Voice v : voices) {
                    if (v == null || v.getLocale() == null) continue;
                    String vLang = v.getLocale().getLanguage().toLowerCase(Locale.ROOT);
                    if (vLang.equals(targetLang)) {
                        matching.add(v);
                    }
                }
                if (matching.isEmpty()) return false;

                // Prefer exact country + offline/local voice matching requested gender
                Voice bestMatch = null;
                int bestScore = -1;
                for (Voice v : matching) {
                    String name = v.getName() != null ? v.getName() : "";
                    boolean genderOk = wantMale ? isMaleVoiceName(name) : isFemaleVoiceName(name);
                    if (!genderOk) continue;
                    int score = 10;
                    if (v.getLocale().getCountry().toLowerCase(Locale.ROOT).equals(targetCountry)) score += 5;
                    if (v.getQuality() >= Voice.QUALITY_HIGH) score += 6;
                    if (v.getQuality() >= Voice.QUALITY_VERY_HIGH) score += 4;
                    if (!v.isNetworkConnectionRequired()) score += 2;
                    if (score > bestScore) {
                        bestScore = score;
                        bestMatch = v;
                    }
                }
                if (bestMatch != null) {
                    tts.setVoice(bestMatch);
                    return true;
                }

                // Fallback: if multiple local voices exist, pick distinct voice index for male vs female
                List<Voice> localExact = new ArrayList<>();
                for (Voice v : matching) {
                    if (!v.isNetworkConnectionRequired()
                            && v.getLocale().getCountry().toLowerCase(Locale.ROOT).equals(targetCountry)) {
                        localExact.add(v);
                    }
                }
                if (localExact.size() >= 2) {
                    tts.setVoice(localExact.get(wantMale ? 1 : 0));
                } else if (!localExact.isEmpty()) {
                    tts.setVoice(localExact.get(0));
                }
                return false;
            } catch (Exception ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                if (tts != null) {
                    try {
                        tts.stop();
                    } catch (Exception ignored) {}
                }
            });
        }
    }
}
