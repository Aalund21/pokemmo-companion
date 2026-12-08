# Unified horizontal calendar

Dot handoff, Dec 8 UTC. Prepared on #427 `f4636ab`; cleanly applied and tested on hosted #429 `d439b324085ebe529cf71aacbd4e806e41eacddf`.

```sh
git apply --check docs/reference/v5-calendar-timeline.patch
git apply docs/reference/v5-calendar-timeline.patch
cd v5-preview
node --test tests/calendar-timeline.test.cjs
node tests/calendar-timeline-browser.cjs
V5_CALENDAR_TEST_ENGINE=webkit node tests/calendar-timeline-browser.cjs
```

Dashboard → Calendar uses one left-to-right timeline, with Daily / Weekly / Monthly views, Today, period arrows, and date drill-down. The timeline packs color-coded rails for the bundled 14 dated seasonal events, claim-only windows with known dates, expected monthly roamers, existing active encounter report windows, personal raid/reset estimates, farming, breeding and saved events. More than one reset at the same time shares a block; open it to see the individual resets. Dates and event names stay available while swiping. Official source links are inside the corresponding event detail, never in Add event. Seasonal dates is a small archive jump control; unknown future editions are not placed on the timeline.

Add event is a short, local-character dialog; repeat options are optional and existing event/task data and ICS export are unchanged. Expected roamers are date-only; no exact server rollover, no implied future event, no report without freshness and estimated bounds, no guessed raid window. This reuses the approved same-origin feed and honors its existing opt-out, with no game access or new third-party connection.

Ran 1787 Node tests; synthetic timeline and existing Dashboard roamer browser fixtures passed Chromium at 320/390/1280 and timeline passed WebKit at 320/390. Test covers DST and month boundaries, sources inside events, separate claim window, source freshness, repeat-compatible add, and labels on horizontally clipped spans. No hardware phone test, merge or deployment.
