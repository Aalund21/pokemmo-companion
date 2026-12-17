# Private incremental map publisher

Source code only. No ROM, map artwork, credentials, or player data included.

## Requirements
Python 3.10+ and `python -m pip install boto3==1.43.18` in an authorized execution environment with access to the private source preview and Railway S3 endpoint. The current ChatGPT Railway connector does not provide this execution/upload channel. Do not paste bucket secrets into chat, source code, GitHub, or shell history. Inject MAP_UPLOAD_BUCKET, MAP_UPLOAD_ACCESS_KEY_ID and MAP_UPLOAD_SECRET_ACCESS_KEY from a trusted secret store in that environment. These must be writer credentials; the beta stays read-only. No additional long-running server is required for this CLI.

## Offline check (default; no network)

```
python incremental_map_publish.py /private/path/four_region_preview.html --source-sha256 SOURCE_SHA256
```

Replace SOURCE_SHA256 with the independently recorded digest of the exact approved private preview. For the recovered v30 candidate, the digest is `aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48`. This older candidate is not the newest v69/v70 checkpoint. Do not accidentally downgrade a newer release.

## First authorized publish

```
python incremental_map_publish.py /private/path/four_region_preview.html --source-sha256 SOURCE_SHA256 --publish --initial
```

Requires explicit authorization and a configured private writer environment. The program fails if an active release exists. Checks conditional create, conditional replace, and stale-write rejection against a tiny isolated capability-check object before staging any map objects. Does not delete files. Each invocation leaves one tiny probe object. All reachable objects are verified; already-identical objects are never rewritten. Only after verifying the staged descriptor is the active pointer updated using a conditional request.

## Future update or rollback

```
python incremental_map_publish.py /private/path/approved_preview.html --source-sha256 SOURCE_SHA256 --publish --expected-release CURRENT_RELEASE_SHA256
```

Use the exact current release digest reported by the prior successful publication; a concurrent release change must be reconciled before retrying. For rollback supply the approved prior preview and its exact source digest. This does not delete newer or older objects. Existing objects are reread for integrity, so no-upload does not mean zero network requests.

## Beta integration

PR #1157 must be integrated and the beta must be deployed with the read-only incremental reader and `BETA_INCREMENTAL_MAP_AUTO_ACTIVATE=1` before live automatic activation can work. Initial source release remains subject to owner approval. Verify actual Railway conditional write support, authenticated browser delivery, fallback, and rollback before using this for live updates. No live upload or configuration was performed in the local tests.

## Local tests

```
python -m unittest -v incremental_map_publish_test incremental_map_activate_test
```

## Rollback without a source package

After the provider conditional-write checks have passed, use the already staged release ID:

```
python incremental_map_rollback.py --target OLD_RELEASE_SHA256 --expected-release CURRENT_RELEASE_SHA256
```

Default is read-only verification. Add `--apply` to change the active pointer after verifying every reachable object. No map object is uploaded, and no previous release is deleted. Run `python -m unittest -v incremental_map_rollback_test` for the six additional regression checks.

## Direct marker correction without rebuilding or downloading the complete map

Once an independently verified release is active in the private bucket, inspect and correct an existing marker using the exact active release and marker-list object digests, region code, section ID, zero-based marker ordinal, and reviewed coordinates:

```
python incremental_map_patch.py --expected-release CURRENT_RELEASE_SHA256 --region IPKE --section 33 --ordinal 0 --expected-leaf MARKER_LIST_SHA256 --x X --z Z
```

The default is a read-only remote plan. Add `--apply` only after reviewing the intended marker correction and confirming the expected release. The writer verifies the active descriptor and the changed index path, uploads only the changed marker object and its changed ancestor indexes, and conditionally updates the active pointer. It trusts unchanged branches of the previously fully verified release; it does not independently verify unrelated map objects or certify coordinates as accurate in PokeMMO. If the release or marker-list hash changes, stop and reconcile rather than blindly retry. Previous versions are retained. Provider conditional-write checks still run on a non-map probe before a changed release is activated.

Run `python -m unittest -v incremental_map_patch_test incremental_map_publish_test incremental_map_activate_test incremental_map_rollback_test`. Set `MAP_TEST_PREVIEW` privately to a known approved preview to include the real-data simulation. No production credentials are used by these tests.

## Automatic approved-candidate queue (source-only, not provisioned)

The queue separates submitting a reviewed source from the scheduled worker that
activates it. It uses two private inbox locations in the same bucket:

- `maps/v1/inbox/source/<source-sha256>.html`: immutable source bytes,
  verified by length and SHA-256.
- `maps/v1/inbox/approved.json`: one approval manifest containing the source
  digest/length, independently built target release digest and expected active
  release digest (null for the first release).

Run the following on an authorized writer environment, never inside the beta:

```
# Local review only (no network, no credentials)
python incremental_map_queue.py submit /private/path/approved_preview.html --source-sha256 SOURCE_SHA256 --expected-release CURRENT_RELEASE_SHA256

# With explicit approval and private writer credentials; stage, but do not activate.
python incremental_map_queue.py submit /private/path/approved_preview.html --source-sha256 SOURCE_SHA256 --expected-release CURRENT_RELEASE_SHA256 --apply

# One scheduled execution: verify and activate approved candidate.
python incremental_map_queue.py run --apply
```

Use `--initial` instead of `--expected-release` only for the first release.
The worker command without `--apply` reads and verifies the pending private
candidate without staging or activating any map objects. Schedule the apply
command only in a trusted isolated job (e.g. every five minutes), after provider
conditional-write compatibility is proven in the actual bucket. Do not add a
public socket or public upload endpoint. The beta service remains read-only;
its serving code does not expose inbox objects. Never upload artwork to GitHub
or place bucket credentials in chat.

If the manifest is absent, already activated, missing its source, corrupt,
or conflicts with a changed active pointer, the worker makes no map changes.
Repeat runs against an already activated release download only the approval
and read the active pointer, not the source or immutable map objects. An
unprocessed candidate cannot be overwritten with a competing candidate on the
same expected release. A changed approval during a worker's download stops
that invocation. Do not use the queue as a cancellation mechanism once map
publication has started; the approved release may already have been committed.
Concurrent publication remains protected by the active pointer's CAS. A
revocation or rollback after activation is a separate approved operation.
Submitted sources and historical immutable objects are retained; nothing is
deleted. Only one candidate is processed per invocation.

The uploader and queue are still external to the beta. A secure authorized
source-transfer channel, private writer credentials, and permission to schedule
the writer are required before automatic remote updates actually happen. This queue serves Kanto, Johto, Hoenn and Sinnoh. The separate Unova queue below handles that region’s ZIP format. No new Railway service, live credential,
provider write, or public asset upload occurred in this development step.

```
python -m unittest -v incremental_map_queue_test
```

15 dependency-free queue tests cover submission, idempotence, initial and
subsequent updates, read-only review, stale/competing approvals, invalid
manifests, missing or corrupt candidates, failed CAS, permission failures,
changed approval during download and unconfirmed activation. These use
synthetic storage and publisher functions. The existing map tree / publisher
integration suite separately requires boto3 and an authorized test environment.

## Unova approval queue and single scheduled five-region tick

Unova uses an independently reviewed complete ZIP, not the other four regions'
section-object tree. The writer uses the exact checked-out beta Node reader
(`beta-unova-map-active.cjs` and dependencies) to validate ZIP structure, digest,
and bounded player catalog without executing archived HTML. Install Node 22+
and the Python boto3 dependency in the trusted writer environment. Use a
trusted checkout of the deployed beta code; do not point --reader-dir at
untrusted or user-editable scripts.

```
# Source review only, with independent SHA-256 of the exact approved ZIP
python unova_map_queue.py --reader-dir /trusted/repo/v5-preview submit /private/unova.zip --source-sha256 SOURCE_SHA256 --initial

# Stage the approved immutable ZIP and pending manifest, no live activation
python unova_map_queue.py --reader-dir /trusted/repo/v5-preview submit /private/unova.zip --source-sha256 SOURCE_SHA256 --initial --apply

# Process both independent approved queues once (read-only unless --apply)
python map_publish_tick.py --reader-dir /trusted/repo/v5-preview --apply
```

Use --initial only when the Unova active pointer is absent, even when the
existing hard-pinned v122 fallback is served. Subsequent submissions use
--expected-release CURRENT_UNOVA_ARCHIVE_SHA256. The writer uses
`maps/v1/unova/archives/<sha256>.zip` (immutable full archive),
`maps/v1/unova/inbox/approved.json` (pending approval), and
`maps/v1/unova/active.json` (canonical reader pointer). Unova updates upload a
full changed archive, unlike the four-region incremental tree. Already active
releases skip large downloads; only changed approved releases trigger writes.
Conditional activation must succeed against the exact expected release and
pointer ETag. The pending manifest cannot overwrite another unresolved
candidate against the same active release. Historical archives are retained.
The combined tick checks both queues independently so one queue failure does
not prevent the other from being checked.

The reader and viewer code for all five regions are merged into beta. Enabling
`BETA_INCREMENTAL_MAP_AUTO_ACTIVATE=1` and
`BETA_UNOVA_MAP_AUTO_ACTIVATE=1` is a separate authorized live setup step, after
initial approved source transfer and provider CAS preflight. A single trusted
private scheduled job can then invoke the combined tick; do not expose a
public upload endpoint or give the beta writer credentials. No actual
Railway job, upload channel, pointer or environment variable was provisioned.

```
UNOVA_TEST_READER_DIR=/trusted/repo/v5-preview python -m unittest -v incremental_map_queue_test unova_map_queue_test map_publish_tick_test
```

25 queue/tick tests cover the two independent pipelines, including one actual
Node-reader validation using a synthetic ZIP and no real artwork. No production
storage or credentials were used for these tests.

## Bootstrap from the two already stored fallback objects

The existing private bucket contains the beta's exact pinned v30 four-region
HTML and v122 Unova ZIP. The initial release can be reviewed without moving
the files from Library again. The bootstrap tool independently checks the
actual length and SHA-256 and refuses to queue over any existing active or
pending release. It does not choose a newer map automatically.

```
python map_publish_bootstrap.py --region fourRegions
python map_publish_bootstrap.py --region unova --reader-dir /trusted/repo/v5-preview
```

Those commands read the private bucket but never write. Add `--apply` only
for a separately approved initial candidate; this queues verified data, not
an active pointer. Do not include bootstrap in the recurring worker command.
The hourly job processes only the exact approved manifests, and empty queues
are cheap idempotent reads. Existing fallback files are never deleted.
