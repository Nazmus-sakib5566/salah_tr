# Salah Tracker

A mobile app to track the five daily Fard prayers and the Qada (make-up)
prayers you still owe. Built with Expo (SDK 54) and Expo Router.

All data stays on the device (AsyncStorage). There is no account and no
server.

## Features

- **Daily Salah**: mark each of Fajr, Dhuhr, Asr, Maghrib and Isha as
  YES (completed) or NO (missed). A NO creates a Daily Qada.
- **Automatic Qada**: from the Fard Start Date up to yesterday, every prayer
  not marked YES becomes Missed and is added to Qada. Days the app was
  never opened count too. Today's unanswered prayers stay Pending.
- **Qada**: enter the Qada you owed before using the app (Previous Qada),
  and mark Daily or Previous Qada as performed.
- **History**: review past days and correct a YES / NO. Qada follows the
  change.
- **Statistics**: total days, total Fard, completed / missed / pending, and
  Qada per prayer.
- **Settings**: change the Fard Start Date, or reset all Salah and Qada data.

## Getting started

```bash
npm install
npx expo start
```

Then open the app in a development build, the Android emulator, the iOS
simulator or Expo Go.

## Checks

```bash
npx tsc --noEmit   # typecheck
npx expo lint      # lint
```

## Project layout

```
app/                  Screens (Expo Router: every file is a route)
  _layout.tsx         Root stack, safe area, status bar
  index.tsx           Start: goes to Setup or Home
  setup.tsx           Pick the Fard Start Date
  statistics.tsx      Statistics
  (tabs)/             Home, Salah, Qada, History, Settings (profile.tsx)
constants/theme.ts    Color palette used by every screen
utils/
  prayerCalculation.ts  Prayer names, local date keys, day counts
  qada.ts               All Salah / Qada storage logic
  legacyAccount.ts      Removes login data left by older versions
```

## How data is stored

| Key | Value |
| --- | --- |
| `fard_start_date` | `YYYY-MM-DD`, first day that is tracked |
| `setup_completed` | `"true"` once the start date is set |
| `salah_YYYY-MM-DD` | `{ Fajr, Dhuhr, Asr, Maghrib, Isha }`, each `pending` / `completed` / `missed` |
| `qada_records` | Daily Qada list: `{ id, date, prayer, performed, source }` |
| `initial_qada_counts` | Previous Qada per prayer: `{ outstanding, performed }` |
| `qada_conversion_state` | Day and start date of the last full past-day check |

Dates are local-time keys (`getLocalDateKey`), not UTC.

Every change to `salah_*` or Qada data goes through `utils/qada.ts`, which
runs writes one at a time (`withStorageLock`) so two screens cannot
overwrite each other. Screens should use its functions (for example
`updatePrayerStatus`, `setFardStartDate`) instead of writing those keys
directly.

## Build

Builds use EAS (`eas.json`): `npx eas-cli@latest build --profile preview`.
