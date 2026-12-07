#!/usr/bin/env bash
# Bounded retry for runner dependency/CDN stalls; never silently skip a browser.
set -euo pipefail
playwright="${RUNNER_TEMP:?RUNNER_TEMP required}/v5-browser/node_modules/.bin/playwright"
if [[ ! -x "$playwright" || "$#" -eq 0 ]]; then
  echo "Playwright installation or browser list missing" >&2
  exit 2
fi
for browser in "$@"; do
  case "$browser" in chromium|webkit) ;; *) echo "Unsupported browser: $browser" >&2; exit 2;; esac
done
retry() {
  local attempt
  for attempt in 1 2; do
    echo "Install attempt $attempt/2: $*"
    if timeout --signal=TERM --kill-after=15s 150s "$@"; then return 0; fi
    if [[ "$attempt" == 1 ]]; then sleep 5; fi
  done
  echo "Dependency installation failed twice; failing CI, not bypassing it." >&2
  return 1
}
export PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT=60000
# System package transactions can have privileged children that survive a
# user-level timeout. Install once, with apt network/lock limits; do not retry
# or remove dpkg locks. The surrounding CI step supplies the hard deadline.
printf '%s\n' 'Acquire::Retries "2";' 'Acquire::http::Timeout "20";' 'Acquire::https::Timeout "20";' 'DPkg::Lock::Timeout "60";' | sudo tee /etc/apt/apt.conf.d/99-v5-ci-timeouts >/dev/null
"$playwright" install-deps "$@"
# Browser archive downloads do not mutate the system package database.
retry "$playwright" install "$@"
