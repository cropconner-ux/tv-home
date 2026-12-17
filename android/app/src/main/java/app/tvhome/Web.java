package app.tvhome;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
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
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                // Wi-Fi often isn't up yet right after the box starts: try again shortly.
                if (req.isForMainFrame()) h.postDelayed(view::reload, 10000);
            }
        });
        return w;
    }

    private Web() {}
}
