package ph.cse.reviewer.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

public class MainActivity extends BridgeActivity implements TextToSpeech.OnInitListener {

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private volatile boolean volumeInterceptEnabled = false;
    private volatile boolean updateDownloading = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tts = new TextToSpeech(this, this);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            wv.addJavascriptInterface(new AudioJsBridge(), "AndroidAudioBridge");
            wv.addJavascriptInterface(new UpdaterJsBridge(), "AndroidUpdaterBridge");
        }
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            int res = tts.setLanguage(Locale.US);
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.getDefault());
            }
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {}

                @Override
                public void onDone(String utteranceId) {
                    notifyTtsDone(utteranceId);
                }

                @Override
                public void onError(String utteranceId) {
                    notifyTtsDone(utteranceId);
                }
            });
            ttsReady = true;
        }
    }

    private void evalJs(final String js) {
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private void notifyTtsDone(final String utteranceId) {
        String safeId = utteranceId == null ? "" : utteranceId.replace("'", "");
        evalJs("window.__onNativeTtsDone && window.__onNativeTtsDone('" + safeId + "');");
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (volumeInterceptEnabled) {
            int keyCode = event.getKeyCode();
            if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
                if (event.getAction() == KeyEvent.ACTION_DOWN) {
                    final String dir = (keyCode == KeyEvent.KEYCODE_VOLUME_UP) ? "up" : "down";
                    evalJs("window.dispatchEvent(new CustomEvent('cse-volume-key', { detail: { direction: '" + dir + "' } }));");
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private void launchApkInstaller(File apkFile) {
        runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                    Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                    permIntent.setData(Uri.parse("package:" + getPackageName()));
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(permIntent);
                    evalJs("window.__onApkUpdateError && window.__onApkUpdateError('Allow Install Unknown Apps, then tap Update Now again.');");
                    return;
                }

                Uri apkUri = FileProvider.getUriForFile(
                    MainActivity.this,
                    getPackageName() + ".fileprovider",
                    apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(installIntent);
                evalJs("window.__onApkUpdateProgress && window.__onApkUpdateProgress(100);");
            } catch (Exception e) {
                String msg = (e.getMessage() == null ? "Install failed" : e.getMessage()).replace("'", "");
                evalJs("window.__onApkUpdateError && window.__onApkUpdateError('" + msg + "');");
            }
        });
    }

    @Override
    public void onDestroy() {
        volumeInterceptEnabled = false;
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    public class AudioJsBridge {
        @JavascriptInterface
        public boolean isNative() {
            return true;
        }

        @JavascriptInterface
        public void speak(String text, float rate, String utteranceId) {
            if (ttsReady && tts != null && text != null) {
                tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
            } else {
                notifyTtsDone(utteranceId);
            }
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) {
                tts.stop();
            }
        }

        @JavascriptInterface
        public void setVolumeIntercept(boolean enabled) {
            volumeInterceptEnabled = enabled;
        }
    }

    public class UpdaterJsBridge {
        @JavascriptInterface
        public boolean isSupported() {
            return true;
        }

        @JavascriptInterface
        public void downloadAndInstallApk(final String apkUrl) {
            if (updateDownloading || apkUrl == null || apkUrl.trim().isEmpty()) {
                return;
            }
            updateDownloading = true;
            new Thread(() -> {
                HttpURLConnection conn = null;
                try {
                    String currentUrl = apkUrl.trim();
                    int redirects = 0;
                    while (redirects < 6) {
                        conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "CSE-Reviewer-PH-Android");
                        int status = conn.getResponseCode();
                        if (status == HttpURLConnection.HTTP_MOVED_PERM ||
                            status == HttpURLConnection.HTTP_MOVED_TEMP ||
                            status == 307 || status == 308) {
                            String next = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (next == null) break;
                            currentUrl = next;
                            redirects++;
                        } else {
                            break;
                        }
                    }

                    if (conn == null || conn.getResponseCode() >= 400) {
                        throw new Exception("Download failed (HTTP " + (conn == null ? 0 : conn.getResponseCode()) + ")");
                    }

                    int totalBytes = conn.getContentLength();
                    File outFile = new File(getCacheDir(), "cse-reviewer-update.apk");
                    if (outFile.exists()) {
                        outFile.delete();
                    }

                    try (InputStream in = conn.getInputStream();
                         FileOutputStream out = new FileOutputStream(outFile)) {
                        byte[] buf = new byte[16384];
                        long downloaded = 0;
                        int lastPct = -1;
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            out.write(buf, 0, n);
                            downloaded += n;
                            if (totalBytes > 0) {
                                int pct = (int) Math.min(99, (downloaded * 100L) / totalBytes);
                                if (pct != lastPct) {
                                    lastPct = pct;
                                    evalJs("window.__onApkUpdateProgress && window.__onApkUpdateProgress(" + pct + ");");
                                }
                            }
                        }
                        out.flush();
                    }

                    launchApkInstaller(outFile);
                } catch (Exception e) {
                    String msg = (e.getMessage() == null ? "Download error" : e.getMessage()).replace("'", "");
                    evalJs("window.__onApkUpdateError && window.__onApkUpdateError('" + msg + "');");
                } finally {
                    if (conn != null) conn.disconnect();
                    updateDownloading = false;
                }
            }).start();
        }
    }
}
