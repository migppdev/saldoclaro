package dev.migpp.saldoclaro;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.webkit.RenderProcessGoneDetail;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Collections;

/** Paquete local. Ninguna navegación externa o permiso de red. */
public final class MainActivity extends Activity {
    private static final String APP = "https://appassets.androidplatform.net/index.html";
    private static final int EXPORT = 10, IMPORT = 11;
    private WebView browser;
    private ValueCallback<Uri[]> receiver;
    private String pending;

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        browser = new WebView(this);
        root.addView(browser, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // Archivos elegidos en el selector del sistema.
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        browser.setWebViewClient(new WebViewClient() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail details) {
                // WebView deja de ser reutilizable si el proceso de renderizado se cierra.
                if (view == browser) {
                    browser = null;
                    receiver = null;
                    root.removeView(view);
                    view.destroy();
                    if (!isFinishing() && !isDestroyed()) {
                        new AlertDialog.Builder(MainActivity.this)
                            .setTitle("Se interrumpió la pantalla")
                            .setMessage("Puedes volver a abrir SaldoClaro. Si ocurre otra vez, actualiza Android System WebView.")
                            .setPositiveButton("Reabrir", (dialog, which) -> recreate())
                            .setNegativeButton("Cerrar", (dialog, which) -> finish())
                            .setCancelable(false)
                            .show();
                    }
                }
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !APP.equals(request.getUrl().toString());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (APP.equals(request.getUrl().toString()) && request.isForMainFrame()) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                            Collections.singletonMap("Cache-Control", "no-store"),
                            getAssets().open("index.html"));
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        browser.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (receiver != null) receiver.onReceiveValue(null);
                receiver = callback;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
                try {
                    startActivityForResult(i, IMPORT);
                } catch (RuntimeException e) {
                    receiver.onReceiveValue(null);
                    receiver = null;
                    message("No se pudo abrir el selector de archivos.");
                }
                return true;
            }
        });
        browser.addJavascriptInterface(new BackupWriter(), "SaldoAndroid");
        browser.loadUrl(APP);
    }

    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private final class BackupWriter {
        @JavascriptInterface
        public void save(String content) {
            if (content == null || !content.startsWith("{\"format\":\"saldoclaro-1\"")) return;
            runOnUiThread(() -> {
                if (pending != null || isFinishing()) return;
                pending = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                    .putExtra(Intent.EXTRA_TITLE, "SaldoClaro-" + LocalDate.now() + ".backup.json");
                try {
                    startActivityForResult(i, EXPORT);
                } catch (RuntimeException e) {
                    pending = null;
                    message("No se pudo abrir el selector de archivos.");
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        Uri uri = resultCode == RESULT_OK && result != null ? result.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (requestCode == IMPORT && receiver != null) {
            receiver.onReceiveValue(uri == null ? null : new Uri[]{uri});
            receiver = null;
        } else if (requestCode == EXPORT) {
            final String content = pending;
            final Uri file = uri;
            pending = null;
            if (uri == null) return;
            if (content == null) {
                message("Repite la exportación para guardar la copia.");
                return;
            }
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(file, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                } catch (IOException | RuntimeException e) {
                    runOnUiThread(() -> message("No se pudo escribir la copia."));
                    return;
                }
                runOnUiThread(() -> message("Copia cifrada guardada."));
            }).start();
        }
    }

    @Override
    public void onBackPressed() {
        if (browser == null) { finish(); return; }
        browser.evaluateJavascript("window.saldoBack && window.saldoBack()", value -> {
            if (!"true".equals(value)) super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (browser != null) {
            browser.removeJavascriptInterface("SaldoAndroid");
            if (browser.getParent() instanceof ViewGroup) {
                ((ViewGroup) browser.getParent()).removeView(browser);
            }
            browser.destroy();
            browser = null;
        }
        super.onDestroy();
    }
}
