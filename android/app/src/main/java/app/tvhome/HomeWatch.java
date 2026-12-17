package app.tvhome;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.Set;

/**
 * Makes the Home button open TV Home. When the box's own home screen comes up,
 * open TV Home on top of it. It only hears which screen opened, from the
 * Google home app alone (see res/xml/home_watch.xml). It cannot read what is
 * on screen or what you type.
 */
public class HomeWatch extends AccessibilityService {
    private final Set<String> homeScreens = new HashSet<>();
    private long lastJump;

    @Override
    protected void onServiceConnected() {
        // The other home screens on the box, by name, so the Google settings
        // panel and other parts of that app still open as normal.
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        for (ResolveInfo r : getPackageManager().queryIntentActivities(home, 0)) {
            if (!r.activityInfo.packageName.equals(getPackageName())) homeScreens.add(r.activityInfo.name);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getClassName() == null) return;
        if (!homeScreens.contains(e.getClassName().toString())) return;
        long now = SystemClock.elapsedRealtime();
        if (now - lastJump < 1500) return;
        lastJump = now;
        Intent i = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(i); } catch (Exception ignored) { }
    }

    @Override
    public void onInterrupt() { }
}
