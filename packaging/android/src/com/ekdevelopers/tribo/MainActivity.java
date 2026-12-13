package com.ekdevelopers.tribo;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final int BACKGROUND = Color.rgb(18, 26, 23);
    private static final int GOLD = Color.rgb(230, 197, 125);
    private static final int TEXT = Color.rgb(234, 228, 212);
    private static final int NETWORK_TIMEOUT_MS = 20_000;
    private static final int CONFIG_MAX_BYTES = 8_192;

    private final ExecutorService network = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private SharedPreferences preferences;
    private EditText address;
    private TextView status;
    private Button connect;
    private WebView game;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback fullscreenCallback;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        preferences = getSharedPreferences("tribo", MODE_PRIVATE);
        root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, windowInsets) -> {
                Insets safe = windowInsets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        String savedServer = preferences.getString("server", "");
        showSetup(savedServer, "");
        if (!savedServer.isEmpty() && (savedInstanceState == null || savedInstanceState.getBoolean("playing"))) {
            connect();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        outState.putBoolean("playing", game != null);
        super.onSaveInstanceState(outState);
    }

    private void showSetup(String server, String message) {
        closeGame();
        root.removeAllViews();
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        root.addView(scroll, matchFrame());

        LinearLayout form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setGravity(Gravity.CENTER_VERTICAL);
        form.setPadding(dp(24), dp(20), dp(24), dp(20));
        scroll.addView(form, new ScrollView.LayoutParams(-1, -2));

        ImageView icon = new ImageView(this);
        icon.setImageResource(getApplicationInfo().icon);
        LinearLayout.LayoutParams iconSize = new LinearLayout.LayoutParams(dp(68), dp(68));
        iconSize.gravity = Gravity.CENTER_HORIZONTAL;
        form.addView(icon, iconSize);

        TextView title = label("TRIBO", 32, GOLD);
        title.setGravity(Gravity.CENTER);
        title.setTypeface(android.graphics.Typeface.SERIF, android.graphics.Typeface.BOLD);
        addRow(form, title, 4);
        addRow(form, label("Endereço do servidor", 17, TEXT), 22);

        address = new EditText(this);
        address.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        address.setSingleLine();
        address.setImeOptions(EditorInfo.IME_ACTION_GO);
        address.setHint("https://… ou http://192.168.1.25:3010");
        address.setText(server);
        address.setOnEditorActionListener((field, action, event) -> {
            if (action != EditorInfo.IME_ACTION_GO || !connect.isEnabled()) return false;
            connect();
            return true;
        });
        addRow(form, address, 4);

        connect = new Button(this);
        connect.setText("Jogar");
        connect.setOnClickListener(view -> connect());
        addRow(form, connect, 12);

        status = label(message, 15, GOLD);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        addRow(form, status, 4);
        addRow(form, label("Para jogar na rede local, conecte o celular ao Wi-Fi do PC e use o IP do PC com a porta do TRIBO.", 15, TEXT), 12);
        form.setFocusableInTouchMode(true);
        form.requestFocus();
    }

    private void connect() {
        URI server;
        try {
            server = ServerAddress.parse(address.getText().toString());
        } catch (URISyntaxException e) {
            status.setText("Informe um endereço HTTPS ou um IP da rede local com http:// e a porta.");
            return;
        }
        ((InputMethodManager)getSystemService(Context.INPUT_METHOD_SERVICE))
                .hideSoftInputFromWindow(address.getWindowToken(), 0);
        connect.setEnabled(false);
        address.setEnabled(false);
        status.setText("Conectando ao TRIBO…");
        network.submit(() -> {
            String problem = probe(server);
            main.post(() -> {
                if (isDestroyed() || isFinishing()) return;
                if (problem == null) {
                    preferences.edit().putString("server", server.toString()).apply();
                    openGame(server);
                } else {
                    status.setText(problem);
                    address.setEnabled(true);
                    connect.setEnabled(true);
                }
            });
        });
    }

    private String probe(URI server) {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection)server.resolve("/api/config").toURL().openConnection();
            connection.setConnectTimeout(NETWORK_TIMEOUT_MS);
            connection.setReadTimeout(NETWORK_TIMEOUT_MS);
            connection.setInstanceFollowRedirects(false);
            if (connection.getResponseCode() != 200) return "O servidor ainda não respondeu. Confira o endereço ou tente novamente.";
            try (InputStream stream = connection.getInputStream()) {
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                byte[] chunk = new byte[1024];
                int size;
                while ((size = stream.read(chunk)) != -1) {
                    if (body.size() + size > CONFIG_MAX_BYTES) return "Esse endereço não abriu um servidor TRIBO.";
                    body.write(chunk, 0, size);
                }
                JSONObject config = new JSONObject(new String(body.toByteArray(), StandardCharsets.UTF_8));
                return "tribo".equals(config.optString("game")) ? null : "Esse endereço não abriu um servidor TRIBO.";
            }
        } catch (JSONException e) {
            return "Esse endereço não abriu um servidor TRIBO.";
        } catch (IOException e) {
            return "Não foi possível conectar. Verifique o Wi-Fi, o endereço e se o servidor está ligado.";
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void openGame(URI server) {
        root.removeAllViews();
        try {
            game = new WebView(this);
        } catch (RuntimeException e) {
            showSetup(server.toString(), "Atualize o Android System WebView ou o Chrome e tente novamente.");
            return;
        }
        game.setBackgroundColor(BACKGROUND);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (game == null || fullscreen != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                fullscreen = view;
                fullscreenCallback = callback;
                game.setVisibility(View.GONE);
                root.addView(view, matchFrame());
            }

            @Override
            public void onHideCustomView() {
                exitFullscreen();
            }
        });
        game.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !ServerAddress.sameOrigin(server, request.getUrl().toString());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String scheme = request.getUrl().getScheme();
                // Phaser usa texturas embutidas em data: e recursos gerados na página.
                if (ServerAddress.sameOrigin(server, request.getUrl().toString())
                        || (!request.isForMainFrame() && ("data".equals(scheme) || "blob".equals(scheme)))) return null;
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                showLoadError(view, request);
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                showLoadError(view, request);
            }

            private void showLoadError(WebView view, WebResourceRequest request) {
                if (view == game && request.isForMainFrame()) {
                    showSetup(server.toString(), "A página do TRIBO não carregou. Tente conectar novamente.");
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == game) showSetup(server.toString(), "O jogo foi interrompido. Toque em Jogar para voltar.");
                return true;
            }
        });
        root.addView(game, matchFrame());
        game.loadUrl(server.toString());
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (fullscreen != null) exitFullscreen();
        else if (game == null) super.onBackPressed();
        else if (game.canGoBack()) game.goBack();
        else showSetup(preferences.getString("server", ""), "");
    }

    @Override
    protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override
    protected void onDestroy() {
        closeGame();
        network.shutdownNow();
        main.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private void closeGame() {
        if (game == null) return;
        exitFullscreen();
        WebView previous = game;
        game = null;
        root.removeView(previous);
        previous.destroy();
    }

    private void exitFullscreen() {
        if (fullscreen == null) return;
        root.removeView(fullscreen);
        fullscreen = null;
        WebChromeClient.CustomViewCallback callback = fullscreenCallback;
        fullscreenCallback = null;
        if (game != null) game.setVisibility(View.VISIBLE);
        callback.onCustomViewHidden();
    }

    private TextView label(String text, int size, int color) {
        TextView label = new TextView(this);
        label.setText(text);
        label.setTextColor(color);
        label.setTextSize(size);
        return label;
    }

    private void addRow(LinearLayout form, View view, int marginTop) {
        LinearLayout.LayoutParams layout = new LinearLayout.LayoutParams(-1, -2);
        layout.topMargin = dp(marginTop);
        form.addView(view, layout);
    }

    private FrameLayout.LayoutParams matchFrame() {
        return new FrameLayout.LayoutParams(-1, -1);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
