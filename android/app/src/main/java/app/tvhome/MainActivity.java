package app.tvhome;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.InputType;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.WebView;
import android.widget.EditText;

/** The home screen: the web page, full screen. */
public class MainActivity extends Activity {
    private WebView web;
    private long loadedAt;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = Web.make(this);
        setContentView(web);
        hideBars();
        if (Web.prefs(this).getString("city", "").isEmpty()) askCity();
        else load();
    }

    private void load() {
        web.loadUrl(Web.url(this, false));
        loadedAt = SystemClock.elapsedRealtime();
        web.requestFocus();
    }

    /** First start: which city is the weather for? Kept on the box only. */
    private void askCity() {
        final EditText box = new EditText(this);
        box.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        box.setHint("City name");
        new AlertDialog.Builder(this)
            .setTitle("Your city, for the weather")
            .setView(box)
            .setCancelable(false)
            .setPositiveButton("Done", (d, w) -> {
                String c = box.getText().toString().trim();
                if (c.isEmpty()) { askCity(); return; }
                Web.prefs(this).edit().putString("city", c).apply();
                load();
            })
            .show();
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            // Back goes to the page (closes "More", leaves the idle scene). It never exits Home.
            if (e.getAction() == KeyEvent.ACTION_UP) web.evaluateJavascript("window.tvBack && window.tvBack()", null);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    protected void onResume() {
        super.onResume();
        HomeWatch.googleUntil = 0; // back on TV Home: Home comes here again
        hideBars();
        web.onResume();
        // Pick up changes to the page at least every 6 hours.
        if (loadedAt > 0 && SystemClock.elapsedRealtime() - loadedAt > 6 * 3600_000L) load();
        else web.evaluateJavascript("window.tvResume && window.tvResume()", null);
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.tvPause && window.tvPause()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
