# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

One person, the developer, meditating at home: early morning or evening in a dim room. Built
for them first; it may be shared or published later, so nothing should depend on it being a
single-user build (no hardcoded personal data).

## Product Purpose

A simple meditation timer: set up a session (warm-up, length, ambient sound, starting,
interval and ending bells, per-sound volumes), start it, and be left alone until the ending
bell. Afterwards it records the session for simple statistics. Success is a session that runs
without the phone needing attention, and a setup that takes seconds.

## Positioning

A timer, not a meditation service: no guided content, accounts, streak pressure or cloud.
Sessions work with the screen locked and keep counting into overtime instead of cutting off
when the bell rings.

## Operating Context

- Usual flow: set up or load a preset, press start, lock the screen, put the phone down; look
  at it again only when the ending bell rings or to finish overtime.
- Used in low light, often right after waking: the screen should be easy on dark-adapted eyes.
- Runs as a media session with a persistent notification while active.

## Capabilities and Constraints

- Feature spec and implementation plan: README.md.
- Expo SDK 58 (React Native 0.88), TypeScript, expo-router; Android APK via EAS.
- Session logic: src/core (schedule, session state machine); audio: src/audio/engine.ts.
- Device volume is controllable from the app (react-native-volume-manager).
- Local storage only (SQLite); nothing leaves the phone.
- Background behaviour and its limits: docs/background-audio.md.

## Evidence on Hand

No real sounds yet: placeholder test sounds in assets/sounds; CC0 sounds come in README step 6.
No users, reviews or store presence.

## Product Principles

1. Quiet by default: nothing on screen or in sound competes with the session.
2. Seconds to start: the common path is open, check, start.
3. The session must not need the phone: correct with the screen locked and the phone face down.
4. Honest records: stats show what was actually meditated (partial and overtime marked).
