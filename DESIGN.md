---
name: Meditation Timer
description: A dark, quiet Android meditation timer that draws each session as the bells it will sound.
colors:
  patina: "#5E8C7A"
  onPatina: "#0C1411"
  patinaContainer: "#1F2E28"
  onPatinaContainer: "#A9CDBE"
  bronze: "#A27B4C"
  ground: "#14110C"
  surface: "#1E1913"
  surfaceHigh: "#28211A"
  seam: "#2E261D"
  text: "#D2C9BB"
  ash: "#D2C9BB"
  textDim: "#9A907F"
  track: "#746A5B"
  timeRunning: "#A1978A"
  quiet: "#877D6E"
  quietPatina: "#6F8C7F"
  quietContainer: "#18201B"
  scrim: "rgba(5, 4, 3, 0.72)"
typography:
  timeRunning:
    fontFamily: "Roboto"
    fontSize: "104px"
    fontWeight: 200
    letterSpacing: "-2px"
    fontFeature: "tnum"
  timeSetup:
    fontFamily: "Roboto"
    fontSize: "72px"
    fontWeight: 300
    letterSpacing: "-1px"
    fontFeature: "tnum"
  headline:
    fontFamily: "Roboto"
    fontSize: "24px"
    fontWeight: 400
  title:
    fontFamily: "Roboto"
    fontSize: "22px"
    fontWeight: 400
  body:
    fontFamily: "Roboto"
    fontSize: "16px"
    fontWeight: 400
  bodySmall:
    fontFamily: "Roboto"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "Roboto"
    fontSize: "14px"
    fontWeight: 500
    letterSpacing: "0.1px"
  labelLarge:
    fontFamily: "Roboto"
    fontSize: "18px"
    fontWeight: 500
    letterSpacing: "0.1px"
  labelSmall:
    fontFamily: "Roboto"
    fontSize: "12px"
    fontWeight: 500
    fontFeature: "tnum"
rounded:
  chip: "8px"
  button: "24px"
  overlay: "28px"
  buttonLarge: "32px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-filled:
    backgroundColor: "{colors.patina}"
    textColor: "{colors.onPatina}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  button-filled-large:
    backgroundColor: "{colors.patina}"
    textColor: "{colors.onPatina}"
    typography: "{typography.labelLarge}"
    rounded: "{rounded.buttonLarge}"
    padding: "0 24px"
    height: "64px"
  button-tonal:
    backgroundColor: "{colors.patinaContainer}"
    textColor: "{colors.onPatinaContainer}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  button-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  button-quiet-tonal:
    backgroundColor: "{colors.quietContainer}"
    textColor: "{colors.quietPatina}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  button-quiet-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.quiet}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 24px"
    height: "48px"
  icon-button:
    textColor: "{colors.text}"
    size: "48px"
  list-row:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "8px 24px"
    height: "64px"
  radio-row:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "0 24px"
    height: "56px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "0 16px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.patinaContainer}"
    textColor: "{colors.onPatinaContainer}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "0 16px"
    height: "40px"
  section-label:
    textColor: "{colors.textDim}"
    typography: "{typography.label}"
    padding: "24px 24px 8px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.overlay}"
  dialog:
    backgroundColor: "{colors.surfaceHigh}"
    textColor: "{colors.text}"
    rounded: "{rounded.overlay}"
    padding: "24px"
---

# Design System: Meditation Timer

## Overview

**Creative North Star: "Struck Bronze"**

Every bell is a strike that dies away into a tail. The session is drawn as the sound it will make, on a dark bronze ground with verdigris patina as the working colour. The materials stay matte: flat fills, thin lines, no light effects.

The app is used in a dim room, often right after waking. It is dark only, has generous empty ground, and gets dimmer still while a session runs. Controls are familiar Material 3 patterns (rows, bottom sheets, chips, dialogs) built in plain React Native. The time is the only text that breaks the ordinary type scale.

The code is the source of truth: tokens live in `src/ui/theme.ts`, controls in `src/ui/controls.tsx`, the sheet and dialog in `src/ui/overlays.tsx`, the strip in `src/ui/ResonanceStrip.tsx` with its geometry in `src/core/strip.ts`. Sizes written as px in the frontmatter are sp for type and dp for everything else.

**Key Characteristics:**
- Dark only, warm near-black ground, matte surfaces.
- One working colour, patina; bronze belongs to the starting bell and the app mark.
- One oversized light time per screen; everything else is 12 to 24 sp.
- Full-width rows divided by hairlines, with values right-aligned in tabular figures.
- Settings open in bottom sheets; one main action sits at the bottom of the screen.

## Colors

Warm, low-chroma darks with a muted green and a muted bronze. Ratios below are WCAG contrast, computed from the hex values.

### Primary
- **Verdigris Patina** (`patina`): the main button fill, the selected radio, the slider's filled track and thumb, the switch thumb when on, the interval-bell strikes, and overtime figures. It is 4.9:1 on ground and 4.6:1 on sheets, but only 4.2:1 on dialogs, so don't set small text in it there.
- **Patina Ink** (`onPatina`): label and icon on a patina fill (4.9:1).
- **Deep Patina** (`patinaContainer`): tonal button and selected chip fill, and the switch track when on.
- **Pale Patina** (`onPatinaContainer`): label and icon on Deep Patina (8.2:1), and the tint of preview icons in sheets.

### Secondary
- **Struck Bronze** (`bronze`): the starting-bell strike and its tail, the launcher icon and the splash mark. It is not used on controls or text.

### Neutral
- **Bronze Ground** (`ground`): every screen, the splash background, the system background and the icon background.
- **Raised Bronze** (`surface`): bottom sheets.
- **High Bronze** (`surfaceHigh`): dialogs.
- **Seam** (`seam`): hairline dividers and the strip's baseline. It is about 1.3:1 on ground, so it must never be the only sign of a control or state.
- **Ash** (`text`, and `ash` for the ending bell): primary text and icons (11.5:1 on ground, 9.7:1 on dialogs). `ash` has the same value; use `text` for text and `ash` for the ending-bell ink.
- **Dim Ash** (`textDim`): row labels, help text, section labels, notes, strip labels, outlined borders, the sheet handle and empty radio marks. At least 4.5:1 on ground (6.0), sheets (5.5) and dialogs (5.0).
- **Quiet Line** (`track`): the Stop button's outline, the unfilled slider track and the switch track when off; 3.5:1 on ground and 3.3:1 on sheets. For graphics, not text, and not on dialogs, where it falls just under 3:1.
- **Scrim** (`scrim`): behind sheets and dialogs.

### Running screen
- **Running Time** (`timeRunning`): the countdown (6.6:1), dimmer than `text`.
- **Quiet Ash** (`quiet`): the Stop label and icon (4.7:1 on ground).
- **Quiet Patina** (`quietPatina`) on **Quiet Container** (`quietContainer`): the Pause and Resume button (4.6:1).

### Named Rules
**The Dark Only Rule.** There is no light theme and no theme switch. The ground colour is also set in `app.json` and as the system background, so no launch or transition flashes white; a change to `ground` has to be made there and in `scripts/make-icons.py` too.

**The Dim Session Rule.** On the running screen, nothing the app draws is brighter than `timeRunning`. Use the quiet colours and button variants, and hide the status bar, whose white icons would outshine the time.

**The Bell Ink Rule.** Starting bell bronze, interval bells patina, ending bell ash. Colour never carries the meaning alone: height and line weight, or doubling, repeat it.

**The Contrast Floor Rule.** Text is at least 4.5:1 on the surface it sits on, and graphics that carry meaning at least 3:1. `quiet` only reaches that on the ground, so don't move it onto sheets or dialogs.

## Typography

**Font:** the Android system font, Roboto on the Pixel 7a this was checked on. No font family is set in code.

**Character:** plain and regular at reading sizes, thin and very large for the time. Roles are sentence case; there are no all-caps labels.

### Hierarchy
- **Running time** (`timeRunning`, 200, 104 sp): the time during a session, centred on one line and shrunk to fit.
- **Setup time** (`timeSetup`, 300, 72 sp): the one large time on setup and summary, left-aligned.
- **Headline** (`headline`, 400, 24 sp): the summary heading, dialog titles and stepper values.
- **Title** (`title`, 400, 22 sp): app bar and sheet titles.
- **Body** (`body`, 400, 16 sp): row values, radio labels, the overtime row's text.
- **Small body** (`bodySmall`, 400, 14 sp): row labels, help text, the note under a large time, dialog text (20 line height).
- **Label** (`label`, 500, 14 sp): buttons, chips, section labels, the note under the running time. Large buttons use 18 sp.
- **Small label** (`labelSmall`, 500, 12 sp): times under the resonance strip. The smallest size in use.

### Named Rules
**The One Big Time Rule.** A screen has at most one oversized figure, and it is a time.

**The Tabular Rule.** Times and numbers that change or line up use tabular figures (`fontVariant: ["tabular-nums"]`), so they don't shift. The time roles and `labelSmall` include it; add it to other roles where needed.

**The Font Scale Rule.** Type follows the phone's font size setting, so containers use a minimum height rather than a fixed one. Row values may wrap to two lines, between names rather than inside one. Anything that computes its own text width, like the strip's labels, must take `fontScale` into account.

## Layout

Portrait phone, one column. The spacing steps are 4, 8, 16, 24 and 32 dp (`space.xs` to `space.xl`).

- **Margins:** screen, sheet and row content sits 24 dp from the edges. The app bar has only 4 dp on the right, so the 48 dp icon button's glyph lands near the margin.
- **Setup screen:** 64 dp app bar (title left, icon actions right), the large time with its note, the strip 32 dp below, then the rows. This part scrolls; the main button stays fixed beneath it.
- **Main action:** one full-width large button at the bottom, 16 dp above the safe area.
- **Rows:** dividers run edge to edge on setup. The summary's overtime row is inset to the 24 dp margin.
- **Running screen:** the time centred in the free space, the controls at the bottom with 16 dp between them. The control area keeps a 64 dp minimum height in every phase, and the note line is always present (blank when there is nothing to say), so the time never moves.
- **Safe areas:** screens add `insets.top` and `insets.bottom` themselves; no navigator header is used.
- **Touch targets:** at least 48 dp (`TOUCH`). Chips are 40 dp high with a 4 dp hit slop on each side.

## Elevation & Depth

Flat, with no shadows or elevation. Depth is tonal: ground, then `surface` for sheets, then `surfaceHigh` for dialogs, each over the scrim. On the ground itself, hairline seams separate content instead of raised cards.

### Named Rules
**The Matte Rule.** No shadows, gradients, glows or blur. A surface that comes forward gets one step lighter.

## Shapes

Buttons are full pills (24 dp radius at 48 dp height, 32 at 64). Sheets have 28 dp top corners and dialogs 28 dp all round. Chips are gently rounded (8 dp). Rows are square and run full width. Borders are 1 dp; dividers are hairlines. Radii are written in the component styles, not exported from the theme.

The recurring figure is the strike with its decaying tail. It appears in the strip, the launcher icon and the splash mark; `scripts/make-icons.py` draws the icons, so change them there.

## Components

Reuse these from `src/ui` before writing new ones. Touch feedback is the Android ripple: white at 8% (rows, radios, quiet buttons), 12% (tonal, outlined, icon buttons, chips) or 20% (filled). There are no hover styles or custom focus styles.

### Buttons
Plain pills with an optional 20 dp leading icon.
- **`filled`:** the main action of a screen or dialog. Use `size="large"` for the one at the bottom of a screen (Start, Finish, Done).
- **`tonal`:** the second safe choice, such as "Continue meditating".
- **`outlined`:** the choice set apart, such as "Discard"; `text` label, `textDim` border. The quiet version uses `quiet` and `track`.
- **`quietTonal` and `quietOutlined`:** Pause or Resume, and Stop, on the running screen only. Overtime returns to a large `filled` Finish, because by then the bell has rung and the phone needs an answer.
- **Disabled:** 38% opacity. The prop exists, but no screen uses it yet.

### Icon button
A 48 dp target with a 24 dp icon from MaterialCommunityIcons, and a required `label` for screen readers. The tint is `text` by default; previews in sheets use `onPatinaContainer`.

### List row
`ListRow`: dim label on the left, current value on the right in ash, at least 64 dp high, with a seam below. The whole row opens a sheet. Show what is set ("2 bells · Singing bowl") or "Off" / "None". A middle dot joins details.

### Do Not Disturb line
`InterruptionNotice`: one centred line above Start, in dim 14 sp with an 18 dp outlined icon, 48 dp high. It shows only when Do Not Disturb is off or total silence would mute the bells, and opens the phone's settings. It is a reminder, not a warning: no colour, no container, and it never blocks Start, which keeps its place.

### Radio row
`RadioRow`: choose one from a vertical list, such as sounds; at least 56 dp high with a 24 dp mark. Lists that allow silence start with "None". It accepts a `trailing` action, which no screen uses yet. Choosing a sound applies it and plays a preview.

### Chips
Choose one from a few short options: preset lengths, or a mode. Unselected has a `textDim` border; selected has a Deep Patina fill and a check mark, so the state doesn't depend on colour. They wrap with 8 dp gaps.

### Stepper
Minus, value and plus for whole numbers. The value is a headline at least 120 dp wide and includes its unit ("15 min"). Values stop at the minimum and maximum. Pair it with chips when some values are common.

### Slider
`VolumeSlider` in `src/setup/sheets.tsx`: patina track and thumb, 48 dp high. Android draws the unfilled track almost invisibly on a sheet, so a 2 dp `track` line is drawn behind a transparent one; keep that if sliders are used elsewhere. The name and percentage go above, in a section label ("Starting bell · 100%"). A sound that is off says "off" and its block drops to 50% opacity.

### Switch
The native switch for a yes or no choice, used for "Count the overtime". On: Deep Patina track with patina thumb. Off: `track` with an ash thumb.

### Section label
`SectionLabel`: names a group inside a sheet, in dim 14 sp sentence case. It is a functional group name, not a decorative line above a heading.

### Sheets
`Sheet` is for changing a setting or choosing from a list.
- A 32 by 4 dp handle, a title, then scrolling content; at most 88% of the screen height.
- Changes apply at once. There is no Save or Cancel.
- Back, a tap on the scrim, or a drag on the header closes it. The drag closes past 30% of the sheet's height or on a fast flick; otherwise the sheet settles back.
- A sheet that plays ambient sound stops it on close.

### Dialogs
`Dialog` is only for a decision that must interrupt, such as stopping early.
- The title is a question, followed by one short paragraph with the facts, then full-width buttons stacked 8 dp apart.
- Safe choices come first. The destructive one is last, outlined, with an extra 16 dp spacer above it.
- Back takes the safe way out (here, it resumes). Tapping the scrim does nothing.

### Resonance strip
The app's signature: `ResonanceStrip` draws a timer's bells along a time axis. Give it a `TimerSettings`; it fills the available width.

| Bell | Ink | Height | Line | Tail |
| --- | --- | --- | --- | --- |
| Starting | `bronze` | 36 dp | 3 dp | up to 110 dp |
| Interval | `patina` | 22 dp | 2 dp | up to 80 dp |
| Ending | `ash` | 44 dp | two 2 dp lines | none |

- **True to the schedule:** positions come from `buildSchedule`, the same function the session uses. A bell that is switched off isn't drawn; without an ending bell, a small dim cap marks the end.
- **Warm-up:** dashes before the baseline, to scale but at least 24 dp wide so it can be seen. Times count from the start of the meditation, at 0:00.
- **Tails:** one line, about 1 dp thick, that decays to the baseline and fades out as it goes. It stops at least 6 dp short of the next strike so bells never overlap.
- **Labels:** the starting and ending bells always have one. Interval bells have labels only when there are four or fewer, and only where they fit.
- **Static:** it shows the plan, not progress. It doesn't animate and doesn't appear on the running screen.
- **Accessible:** it is read as one sentence listing each bell and its time.

### Daily chart
`DailyChart` in `src/stats`: time meditated per day, one bar a day, for 7 or 30 days.
- Patina bars at most 12 dp wide on a `seam` baseline, at least 2 dp apart; the picked day is `onPatinaContainer`. One series, so no legend.
- There is no axis scale. The day and its time are written above the chart, today at first; touching or sliding over the chart picks another day. The history below holds the exact figures.
- Screen readers get one adjustable control that steps through the days.

### Figures and history
Statistics are rows with a dim label and a value on the right, 48 dp high, and can't be pressed. A history row (64 dp) shows the day and start time, then the meditated time; `/ 15:00` in dim marks an early stop and `+2:37` in patina the counted overtime. It opens a sheet with the details and an outlined Delete.

### Text field
One field in a dialog, for naming a preset: 56 dp high, 8 dp radius, `textDim` border, patina cursor. A line under it is reserved for a message, so the dialog doesn't jump when one appears. Focus it from the dialog's `onShow` after a short delay, or Android won't open the keyboard.

### Motion
Short and only for things that appear or leave. Values are in milliseconds.
- **Sheet:** slides up in 320 (exponential ease-out) and down in 200 (quadratic ease-in); the scrim fades in 200. A drag that isn't completed settles in 200 (cubic ease-out).
- **Dialog:** rises 16 dp in 280 (exponential ease-out) with the system modal fade.
- **Screens:** the navigator's fade.
- **During a session:** nothing moves except the digits.
- **Reduced motion:** with Android's animations turned off, sheets open and close at once and the dialog doesn't rise. New motion must do the same; `useReduceMotion` is currently private to `overlays.tsx`.

### Status text and accessibility
State is always written out: "warm-up", "paused" and "overtime" under the running time, "Stopped early" or "Session complete" on the summary. Overtime has a plus sign as well as patina. Times are `m:ss`, or `h:mm:ss` from an hour up (`formatClock`); lengths read "15 s" or "15 min". Titles are marked as headers, rows announce label and value, and the running time is not a live region, so a screen reader doesn't read out every second.

## Do's and Don'ts

### Do:
- **Do** take colours, type and spacing from `src/ui/theme.ts`, and check contrast against the surface the element sits on.
- **Do** keep one filled button per screen or dialog, and make it the expected next step.
- **Do** use hairline rows for lists of settings or records, with values right-aligned in tabular figures.
- **Do** open settings and choices in a `Sheet`, and apply changes at once.
- **Do** back up every colour signal with words, an icon, or line weight.
- **Do** set destructive choices apart: last, outlined, with extra space.
- **Do** check new screens at a font scale of 1.3 and with animations turned off.

### Don't:
- **Don't** add a light theme, or white or bright areas.
- **Don't** put anything but the time, its state and the session controls on the running screen.
- **Don't** use shadows, gradients, glows or blur.
- **Don't** group settings into raised cards, or show the session as a progress ring.
- **Don't** use bronze for buttons, links or text; it means the starting bell.
- **Don't** use `quiet`, `quietPatina` or `quietContainer` outside the running screen.
- **Don't** use `seam` or `track` for text.
- **Don't** animate the strip, or use motion as decoration.
- **Don't** turn records into rewards: streaks are plain figures in the statistics, with no badges, goals, reminders or congratulations.
