# Routes recovery for saved gym/champion roster notes

Root cause on [fe5e1ef](https://github.com/Aalund21/pokemmo-companion/commit/fe5e1ef428fef9cbc980787a67a05577b3375cb4): the input accepted punctuation-only text, saved it, and only then called the roster matcher from the next render. After reload, that draft made Routes fail before its reset controls could open.

This draft isolates the recovery helper and an apply-ready patch so the owner can integrate without inheriting the combined candidate's changes. Browser regression uses local synthetic character observations. No data, deployment or app release.

## Integrating with the combined candidate

1. Bring over `v5-preview/v5-gym-roster-draft.js` and the two test files.
2. From the candidate checkout, run `git apply --check /path/to/docs/patches/v5-gym-roster-recovery.patch`, then apply it if clean. The patch deliberately changes only `v5-rematch-ui.js`; it is against exact fe5e1ef. If that source moved, do not force it.
3. In `v5-preview/index.html`, add `<script src="v5-gym-roster-draft.js"></script>` after the gym roster reference script and before the page can call its renderer. Rebuild bundles normally.
4. With Playwright available, run `node v5-preview/tests/gym-roster-recovery-browser.cjs /path/to/local/hosted/bundle`.

Recovery sanitizes for render without immediately rewriting storage. Valid observations, the selected gym, and gym/champion separation remain intact. The next explicit edit saves only the cleaned note list for that stage. An invalid new note is refused before a write; a plausible but unfamiliar name still shows “No matching reference row” and can be removed on its own. Match logic and game progress are unchanged.
