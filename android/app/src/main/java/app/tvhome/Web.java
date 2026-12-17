package app.tvhome;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import java.io.File;
import java.io.FileInputStream;
import java.util.HashMap;
import java.util.Map;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shared setup for the full-screen web view used by the home screen and the screensaver. */
final class Web {
    // The page itself lives on GitHub Pages, so design changes never need a reinstall.
    static final String BASE = "https://cropconner-ux.github.io/tv-home/";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("tvhome", Context.MODE_PRIVATE);
    }

    /** The page address. The city is typed in on the TV and kept only on the box. */
    static String url(Context c, boolean screensaver) {
        Uri.Builder b = Uri.parse(BASE).buildUpon();
        String city = prefs(c).getString("city", "");
        if (city != null && !city.isEmpty()) b.appendQueryParameter("city", city);
        if (screensaver) b.appendQueryParameter("mode", "ambient").appendQueryParameter("saver", "1");
        return b.build().toString();
    }

    // Music files on the box are served to the page from this made-up address.
    static final String MUSIC_HOST = "tvhome.local";

    // Kept in the app's private storage: Android won't let the app read songs
    // copied into its shared folder from a computer.
    static File musicDir(Context c) {
        return new File(c.getFilesDir(), "music");
    }

    /** A song from the box's music folder, or null for anything else. */
    static WebResourceResponse musicFile(Context c, Uri u) {
        if (!MUSIC_HOST.equals(u.getHost()) || u.getPathSegments().size() != 3) return null;
        String folder = u.getPathSegments().get(1), name = u.getPathSegments().get(2);
        if (!"music".equals(u.getPathSegments().get(0)) || !Bridge.safeName(folder) || name.contains("/") || name.startsWith(".")) return null;
        File dir = musicDir(c);
        if (dir == null) return null;
        File f = new File(new File(dir, folder), name);
        try {
            if (!f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator) || !f.isFile()) return null;
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Content-Length", String.valueOf(f.length()));
            return new WebResourceResponse(Bridge.audioType(name), null, 200, "OK", h, new FileInputStream(f));
        } catch (Exception e) {
            return null;
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    static WebView make(Context c) {
        WebView w = new WebView(c);
        w.setBackgroundColor(Color.BLACK);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // lets the music start on its own
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        // Use the page's own size rules, at the TV's true size, with no zooming or scrolling.
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        w.setVerticalScrollBarEnabled(false);
        w.setHorizontalScrollBarEnabled(false);
        w.addJavascriptInterface(new Bridge(c), "TVHost");
        w.setFocusable(true);
        w.setFocusableInTouchMode(true);
        final Handler h = new Handler(Looper.getMainLooper());
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                // Only our own page may load here (it can open apps), never another site.
                return !req.getUrl().toString().startsWith(BASE);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return musicFile(c, req.getUrl());
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                // Wi-Fi often isn't up yet right after the box starts: try again shortly.
                if (req.isForMainFrame()) h.postDelayed(view::reload, 10000);
            }
        });
        return w;
    }

    private Web() {}
}
