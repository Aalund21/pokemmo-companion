# Private map reconstruction checkpoint — 2026-12-02

The 154-panel initial visual review was completed separately from GitHub. Original artwork and derived private review data are intentionally not bundled in this branch. The private archive contains the two source packs, review batches, index and overlays. Keep it outside the repository, along with the normalized private review JSON.

- Archive filename: private-map-reconstruction-complete.zip
- Archive SHA-256: aea46ec464fe2fb46eaa7e6da1a1fc14079a0fef22c80cd7dde08b55ba90ad30
- Local viewer input: private-map-review-import-v1.json (154 panels, 48 candidate grids, 17,477 cells including unknowns, 1,653 landmark candidates)
- Open Map atlas → Regional visual map source and import queue → Open private reconstruction review. Choose the normalized JSON locally on HTTPS or localhost.
- The viewer verifies PNG header dimensions and SHA-256 before accepting each panel, decodes the selected image, and displays candidate overlays. It does not persist or merge them into the character atlas, activate routing, or establish collision or interaction permissions.
- Retain the original archive; the normalized viewer file intentionally omits the full masks and pattern provenance, which remain in the archive.
- Next: exact source matching to atlas records, reviewed calibration and object promotion, then verified navigation. No main branch changes or Railway deployment.
