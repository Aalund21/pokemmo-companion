# Pokédex tracker: mobile WebKit coverage

Exact target: hosted candidate [#396](https://github.com/Aalund21/pokemmo-companion/pull/396) `4e51044c1d3c8812f1716c561c86e61fbb7182a9`. Apply only after #396's tracker changes. This handoff adds test coverage, not app changes.

```sh
git apply --check docs/reference/v5-hosted-tracker-webkit-coverage.patch
git apply docs/reference/v5-hosted-tracker-webkit-coverage.patch
```

The candidate's [existing hosted checks](https://github.com/Aalund21/pokemmo-companion/actions/runs/47931115349) passed, but their WebKit test exercised lookup, not the new combined Tracker filters. This runs the same full synthetic tracker case with Playwright WebKit 26 at 320 and 390px, uses touch to open the detail card, and reuses the existing WebKit install in CI. Chromium still exercises 320, 390 and 1280px. Verified locally: no horizontal overflow, no replaced select or forced focus, Egg Group combines with Type 1/2 and Shiny tier, and synthetic import overrides the labeled National defaults. Both engines passed; this is browser emulation, not a hardware iPhone test. Workflow YAML parsed and JS syntax passed. No workflow was triggered by Dot and no deployment was made.
