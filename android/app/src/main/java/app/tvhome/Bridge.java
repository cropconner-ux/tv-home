package app.tvhome;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.util.Arrays;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** What the web page can ask the TV for, as window.TVHost. */
final class Bridge {
    private final Context ctx;
    private final Map<String, String> banners = new HashMap<>();

    Bridge(Context c) { ctx = c.getApplicationContext(); }

    /** Open another app. False if it isn't installed. */
    @JavascriptInterface
    public boolean launchApp(String pkg) {
        PackageManager pm = ctx.getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        if (i == null) i = pm.getLaunchIntentForPackage(pkg);
        if (i == null) return false;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { ctx.startActivity(i); return true; } catch (Exception e) { return false; }
    }

    /** Every app on the TV, for the "More" screen. */
    @JavascriptInterface
    public String getApps() {
        PackageManager pm = ctx.getPackageManager();
        List<ResolveInfo> found = new ArrayList<>();
        found.addAll(pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER), 0));
        found.addAll(pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0));
        Set<String> seen = new HashSet<>();
        List<JSONObject> apps = new ArrayList<>();
        for (ResolveInfo r : found) {
            String pkg = r.activityInfo.packageName;
            if (pkg.equals(ctx.getPackageName()) || !seen.add(pkg)) continue;
            try {
                JSONObject o = new JSONObject();
                o.put("label", r.loadLabel(pm).toString());
                o.put("pkg", pkg);
                apps.add(o);
            } catch (Exception ignored) { }
        }
        apps.sort((a, b) -> a.optString("label").compareToIgnoreCase(b.optString("label")));
        return new JSONArray(apps).toString();
    }

    /** An app's own TV banner as a picture the page can show, or "" if it has none. */
    @JavascriptInterface
    public String getBanner(String pkg) {
        if (banners.containsKey(pkg)) return banners.get(pkg);
        String out = "";
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            Drawable d = pm.getApplicationBanner(ai);
            if (d != null) {
                Bitmap bm = Bitmap.createBitmap(320, 180, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(bm);
                d.setBounds(0, 0, 320, 180);
                d.draw(c);
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                bm.compress(Bitmap.CompressFormat.PNG, 100, bytes);
                out = "data:image/png;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP);
            }
        } catch (Exception ignored) { }
        banners.put(pkg, out);
        return out;
    }

    /** The page finds the city's location itself. */
    @JavascriptInterface
    public String getLocation() { return "null"; }

    static boolean safeName(String s) { return s != null && s.matches("[a-z0-9_-]{1,40}"); }

    static String audioType(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".m4a") || n.endsWith(".aac")) return "audio/mp4";
        if (n.endsWith(".ogg") || n.endsWith(".oga")) return "audio/ogg";
        if (n.endsWith(".wav")) return "audio/wav";
        if (n.endsWith(".flac")) return "audio/flac";
        return null;
    }

    /** The songs in one music folder on the box (e.g. "christmas"), as page addresses. */
    @JavascriptInterface
    public String getTracks(String folder) {
        JSONArray out = new JSONArray();
        String f = folder == null ? "" : folder.toLowerCase();
        File root = Web.musicDir(ctx);
        if (!safeName(f) || root == null) return out.toString();
        root.mkdirs(); // so the folder is there to copy music into
        File[] files = new File(root, f).listFiles();
        if (files == null) return out.toString();
        Arrays.sort(files);
        for (File x : files) {
            if (x.isFile() && !x.getName().startsWith(".") && audioType(x.getName()) != null) {
                out.put("https://" + Web.MUSIC_HOST + "/music/" + f + "/" + android.net.Uri.encode(x.getName()));
            }
        }
        return out.toString();
    }
}
