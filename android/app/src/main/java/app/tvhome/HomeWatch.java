package app.tvhome;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.util.Log;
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
    private long lastSeen;
    private final long[] presses = new long[3];
    // Set by pressing Home 3 times quickly: Google's home screen may stay until
    // TV Home is opened again, or for 10 minutes.
    static volatile long googleUntil;

    @Override
    protected void onServiceConnected() {
        // The other home screens on the box, by name, so the Google settings
        // panel and other parts of that app still open as normal.
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        PackageManager pm = getPackageManager();
        for (ResolveInfo r : pm.queryIntentActivities(home, PackageManager.MATCH_ALL)) {
            ActivityInfo a = r.activityInfo;
            if (a.packageName.equals(getPackageName())) continue;
            homeScreens.add(a.name);
            // The listed name can be a stand-in for the real screen: add that too.
            if (a.targetActivity != null) homeScreens.add(a.targetActivity);
            // Any other screen of that app with "home" in its name.
            try {
                ActivityInfo[] all = pm.getPackageInfo(a.packageName, PackageManager.GET_ACTIVITIES).activities;
                if (all != null) for (ActivityInfo x : all) {
                    if (x.name.toLowerCase().contains("home")) homeScreens.add(x.name);
                }
            } catch (Exception ignored) { }
        }
        // Google TV's own home screen, by name, in case the box hides it from the list above.
        homeScreens.add("com.google.android.apps.tv.launcherx.home.HomeActivity");
        Log.i("TVHome", "watching for " + homeScreens);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getClassName() == null) return;
        String cls = e.getClassName().toString();
        Log.i("TVHome", "opened " + e.getPackageName() + " / " + cls);
        if (!homeScreens.contains(cls)) return;
        long now = SystemClock.elapsedRealtime();
        if (now - lastSeen < 300) return; // one opening, reported twice
        lastSeen = now;
        if (now < googleUntil) return;
        presses[0] = presses[1]; presses[1] = presses[2]; presses[2] = now;
        if (presses[0] > 0 && now - presses[0] < 3000) {
            googleUntil = now + 10 * 60_000L;
            presses[0] = presses[1] = presses[2] = 0;
            return;
        }
        Intent i = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(i); } catch (Exception ignored) { }
    }

    @Override
    public void onInterrupt() { }
}
