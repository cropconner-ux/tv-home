package app.tvhome;

import android.service.dreams.DreamService;
import android.webkit.WebView;

/** The screensaver: the idle scene with music. Any button wakes the TV back up. */
public class Dream extends DreamService {
    private WebView web;

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(false);
        setFullscreen(true);
        web = Web.make(this);
        setContentView(web);
        web.loadUrl(Web.url(this, true));
    }

    @Override
    public void onDetachedFromWindow() {
        if (web != null) {
            web.evaluateJavascript("window.tvPause && window.tvPause()", null);
            web.destroy();
            web = null;
        }
        super.onDetachedFromWindow();
    }
}
