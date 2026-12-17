# Fix list

Fixes to do together in one batch, so the app is reinstalled once.
Page-only fixes (docs/) go live without a reinstall; app fixes (android/) need one.

## To fix

1. Music restarts with a different song when you wake the idle scene. App fix.
   Likely cause: after 10 minutes the system screensaver (Dream.java) starts on top of
   TV Home. It is a second copy of the page with its own shuffled music. A key press
   closes it, TV Home comes back and starts its own music, so it sounds like a
   glitch and a song change. Fix: while TV Home is in front, keep the screen awake
   (FLAG_KEEP_SCREEN_ON in MainActivity) so the page's own idle scene is all that
   runs and the music never switches. Clear the flag after 4 hours with no key
   press, so the box's energy saver can still turn the TV off. The screensaver
   then only shows over other apps (e.g. paused YouTube).

## Parked

- Home pressed 3 times quickly lets Google's home screen stay (built, then undone in 9efc781; revert that commit to bring it back). App fix.
- If the TV is OLED: drift the clock slowly against burn-in. Page fix. Waiting to hear the TV type.

## After any reinstall

1. Type the city again.
2. Screensaver + Home button settings (5 adb lines).
3. Copy the music back in (it is wiped by the uninstall).

## Scheduled

- Security lockdown: Sun Dec 20, 10 AM. Do after the batch, since it turns adb off.

## Context for a new session (local, on the Windows PC)

- Box: onn 4K Pro Gen 2 (Google TV), IP 192.168.0.179, adb over Wi-Fi port 5555.
  adb lives in C:\Users\Conne\TV Build\platform-tools.
- The owner is not a coder: explain every step plainly, click by click.
- App is debug-signed with a new key per CI build, so every install needs
  `adb uninstall app.tvhome` first. APK: release tag `tv-app` (built by
  .github/workflows/tv-app.yml on pushes to android/).
- Home button: HomeWatch.java accessibility service. Never disable the Google
  launcher (com.google.android.apps.tv.launcherx): it killed the remote and adb.
- Settings after install:
  adb shell settings put secure screensaver_components app.tvhome/.Dream
  adb shell settings put system screen_off_timeout 600000
  adb shell settings put secure screensaver_enabled 1
  adb shell settings put secure enabled_accessibility_services app.tvhome/app.tvhome.HomeWatch
  adb shell settings put secure accessibility_enabled 1
- Music: mp3s in C:\Users\Conne\TV Build\All (two C418 album subfolders). Android
  blocks adb from the app's shared folder, so copy via run-as into private storage:
  adb shell rm -rf /data/local/tmp/tvmusic
  adb shell "run-as app.tvhome sh -c 'mkdir -p files/music/all'"
  adb push "C:\Users\Conne\TV Build\All" /data/local/tmp/tvmusic
  adb shell "run-as app.tvhome sh -c 'cp /data/local/tmp/tvmusic/*/*.mp3 files/music/all/ && ls files/music/all'"
  adb shell rm -rf /data/local/tmp/tvmusic
- Keep personal info out of this public repo. City is typed on the TV only.
