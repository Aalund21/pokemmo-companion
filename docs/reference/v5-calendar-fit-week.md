# Fit the weekly calendar and dismiss event popups by tapping outside

Dot follow-up, Dec 8 UTC. Prepared and regression-tested on hosted #439 `748efdae52657883a4531ca64b11f8a6668ba5fe`; clean application on #440 `af868e7fa77c5d12249c25b2c6940a2274ded705`.

```sh
git apply --check docs/reference/v5-calendar-fit-week.patch
git apply docs/reference/v5-calendar-fit-week.patch
```

Dashboard → Calendar → Weekly: all seven weekday/date buttons and corresponding timeline positions fit the panel without side scrolling, even on a narrow viewport. Dates still drill down to Daily. Adjacent date spans can share a lane when their time ranges do not overlap. Daily and Monthly retain their existing horizontal scrolling. Event details, Add event, Seasonal dates and Jump to date close when a tap starts and finishes outside the dialog; interactions inside do not dismiss it. Existing Close and Escape work, with focus returned to the opener.

Verified 1796 Node tests, calendar and Dashboard roamer Chromium at 320/390/1280, calendar WebKit at 320/390. Tests measure actual bounds of every weekly date and event block, exercise touch/mouse dismissal and day navigation, and retain monthly sticky-label checks. No data changes, merges, deployments, game access or assets.
