# Fix list

Fixes to do together in one batch, so the app is reinstalled once.
Page-only fixes (docs/) go live without a reinstall; app fixes (android/) need one.

## To fix

(none yet)

## Parked

- Home pressed 3 times quickly lets Google's home screen stay (built, then undone in 9efc781; revert that commit to bring it back). App fix.
- If the TV is OLED: drift the clock slowly against burn-in. Page fix. Waiting to hear the TV type.

## After any reinstall

1. Type the city again.
2. Screensaver + Home button settings (5 adb lines).
3. Copy the music back in (it is wiped by the uninstall).

## Scheduled

- Security lockdown: Sun Dec 20, 10 AM. Do after the batch, since it turns adb off.
