# Keyboard and narrow navigation review

Tested in Chromium 141 from local disposable checkouts of base
`6fe63180f20afa078d087b19f94ee04b82179db6` and primary PR #48
`f6f253564665153675308f6e44555d8a57568ea5`. Test widths: 320×740,
390×844, and 1280×900. Use Playwright 1.56.1 with its Chromium installed,
then run `node scripts/check-v5-keyboard-navigation.cjs [checkout-root]`.
This reports the known defects without setting a failing CI gate. No game
client, saved data, deploy preview, or physical iPhone was used.

| Check | Both heads, all widths |
| --- | --- |
| Activate Adventure by Enter | Opens Guide, then focus falls to BODY |
| Activate Playthrough by Enter | Opens Playthrough, then focus falls to BODY |
| Active-page semantics | Active CSS classes present; no module/section aria-current or section aria-selected |
| Refresh | Adventure → Playthrough selection restored |
| Whole-document horizontal overflow | 0 px on the checked Guide and Playthrough screens |
| Unhandled page errors | None on the checked interaction |

Reproduce by focusing the Adventure navigation button and pressing Enter;
then focus the Playthrough section button and press Enter. Focus no longer
lands on the active control or an appropriate destination heading. Both
navigation groups are rebuilt with innerHTML. Visual active styles alone
do not identify the current location to assistive technology.

Primary integration recommendation: set aria-current on the actual active
navigation buttons, and explicitly restore focus or focus the destination
heading for keyboard-triggered navigation. Do not move focus when a timer
or data update rerenders the page, and do not fight existing scroll restore.
After the fix, add assertions for a meaningful focus target and active state
at all three widths. This test does not assess VoiceOver, touch, or overflow
on every screen; it is a focused browser reproduction.
