# Meditation Timer

A simple personal meditation timer for Android. Built with Expo (React Native), TypeScript and yarn.

## Features

### Timer setup
- **Duration:** warm-up (default 15 s; 0 turns it off) plus the meditation length
- **Ambient sound:** picked from a list, or none
- **Interval bells:** a set number of bells, or one every N minutes, with the bell sound picked from a list; can be off
- **Starting bell / ending bell:** each picked from a list, or none

### Volume
- Device volume slider (controls the phone's real volume)
- Separate volume for the starting bell, interval bells, ambient sound and ending bell, each relative to the device volume, with a preview button

### Do Not Disturb
- A quiet reminder above Start when Do Not Disturb is off, or when total silence would mute the bells; tapping it opens the phone's settings

### Running a session
- Warm-up countdown, then the starting bell and the meditation countdown, with interval bells on schedule
- Works with the screen locked (media foreground service with a persistent notification)
- Pause / resume and stop
- The screen stays on while the app is open

### Stopping early
- Asks whether to **keep** the time meditated so far as a session or **discard** it
- Warm-up time never counts; stopping during the warm-up just cancels
- Kept early stops show as partial in history (e.g. "6:42 / 10:00")

### Overtime
- When the main time ends, the ending bell rings and the ambient sound keeps playing
- The timer switches to counting up (`+02:37`)
- **Finish** fades out the ambient sound and opens a summary that asks whether to count the overtime (yes by default)
- Overtime only counts toward stats; it never changes the timer settings
- Safety cap: the ambient sound fades out after about 30 minutes of overtime, and that time isn't counted

### Presets
- Save the current setup under a name; load, rename or delete it

### Statistics
- Total time, number of sessions, current and longest streak, average session length
- Bar chart of the last 7 or 30 days
- Session history you can scroll and delete entries from

## Technical
- Expo (React Native), TypeScript, yarn; built as an Android APK
- Sessions are stored locally in SQLite; nothing goes to the cloud
- Free (CC0 or public domain) bell, gong and ambient sounds bundled with the app; sources in `assets/sounds/CREDITS.md`

## Implementation plan
1. **Project setup:** Expo with expo-router, expo-audio, expo-sqlite, expo-notifications, expo-keep-awake and a volume module. The first test build checks that background audio works with the screen locked.
2. **Core logic:** `buildSchedule` and the session state machine (warm-up → running → overtime → finished), with unit tests
3. **Audio engine:** ambient loop and bells with a gain per sound, a foreground service, and a notification as backup for the ending bell
4. **Screens:** timer setup, volume sheet, running screen with overtime, session summary
5. **Presets and statistics**
6. **Sounds and APK build**
