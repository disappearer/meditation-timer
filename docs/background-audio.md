# Background audio: what the step 1 spike found

Tested on a Pixel 7a, Android 17, with an EAS development build, December 2026.
The test screen is `src/app/index.tsx` (temporary; replaced in step 4).

## Findings

1. **JS timers stop while the screen is locked.** A `setTimeout` bell never rang while
   locked, and rang as soon as the phone was unlocked. React Native drives its timers from
   screen-refresh callbacks, which stop when the screen is off. Unlocked, timers were within
   about a second.
2. **expo-audio status updates keep coming while locked**, as long as the player is playing.
   On Android they come from a native coroutine loop (`BaseAudioPlayer.startUpdating`), not
   from screen refreshes. With `updateInterval: 250` we got about 4 a second the whole time.
   A bell checked on each update rang on time while locked.
3. **The media foreground service works.** With `setActiveForLockScreen(true)` the loop kept
   playing past Android's ~3-minute limit for background audio (4.5 min with noise, 9+ min
   with the near-silent loop), and the media notification stayed up.
4. **A pure digital-silence loop failed.** A 10-second file of zeros stopped after about
   3:50 with `Unexpected runtime error` at the loop point. A 60-second loop of brown noise at
   about −74 dB (inaudible) ran 9+ minutes with no errors. Which change fixed it (not zeros,
   or fewer loop restarts) is unknown; we keep both.
5. **In a dev build, bundled sounds stream from the dev server.** When the phone was locked
   the connection dropped and the player failed with `Source error`. Copying sounds to the
   phone first (`Asset.loadAsync`, then play `localUri`) fixed it. A release APK packages the
   sounds, but loading them this way is harmless there too.
6. **Fast Refresh leaves old players behind.** After several reloads the loop played no
   sound until the app was restarted. Restart the app fully before testing audio.

## What step 3 should do

- **One loop player always plays during a session**: the chosen ambient sound, or the
  near-silent loop (`assets/sounds/silence.mp3`) when the ambient sound is set to none.
  Its status updates are the session clock: on each update, dispatch `tick` and play any
  bells from `buildSchedule` that are now due. No `setTimeout` for anything that must
  happen while locked.
- Create players outside React (`createAudioPlayer`), load sounds via `Asset.loadAsync`.
- If the loop player reports an error, replace its source and play again, and log it.
- Keep the scheduled-notification backup for the ending bell (README step 3).
