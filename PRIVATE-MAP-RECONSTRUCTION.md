# Private map reconstruction checkpoint — 2026-12-02

The 154-panel initial visual review was completed separately from GitHub. Original artwork and derived private review data are intentionally not bundled in this branch. The private archive contains the two source packs, review batches, index and overlays. Keep it outside the repository, along with the normalized private review JSON.

- Archive filename: private-map-reconstruction-complete.zip
- Archive SHA-256: aea46ec464fe2fb46eaa7e6da1a1fc14079a0fef22c80cd7dde08b55ba90ad30
- Local viewer input: private-map-review-import-v1.json (154 panels, 48 candidate grids, 17,477 cells including unknowns, 1,653 landmark candidates)
- Open Map atlas → Regional visual map source and import queue → Open private reconstruction review. Choose the normalized JSON locally on HTTPS or localhost.
- The viewer verifies PNG header dimensions and SHA-256 before accepting each panel, decodes the selected image, and displays candidate overlays. The viewer saves the validated original JSON in a separate IndexedDB store, scoped to the profile opening it (standalone entry has its own scope). Reopening revalidates the saved file. Export and explicit removal are available. Invalid imports and conflicting replacements do not overwrite the saved copy. It does not yet merge candidates into character atlas records, activate routing, or establish collision or interaction permissions.
- Retain the original archive; the normalized viewer file intentionally omits the full masks and pattern provenance, which remain in the archive.
- Next: exact source matching to atlas records, reviewed calibration and object promotion, then verified navigation. No main branch changes or Railway deployment.

Browser storage is device/origin-specific, not a cloud backup. Local profile scopes prevent accidental cross-profile mixing, not access by another person with the same browser. Keep the original private archive and JSON independently.

## Atlas integration
Open the private viewer from the intended trainer and save the JSON. In Map atlas → Private reconstruction integration, load the saved reconstruction. Exact regional/source file/page/object/dimension matches can be selected for an atomic local base-map import. Existing maps are never overwritten. On an existing map, use Private reconstruction candidates → Check image and show candidate overlay; checksum mismatch blocks association. The overlay is a separate display layer and does not create tile terrain, portals or verified markers. The review is reloaded explicitly after reopening the atlas; the original source maps remain in its local IndexedDB. Keep the independent backup because large atlas image collections can exceed the existing encrypted-atlas export limit.

## Candidate grid calibration
The private import contains 48 candidate grids: 33 full-image (10,964 cells) and 15 offset/cropped (6,513 cells). Another 106 panels have no candidate grid. Atlas overlays now draw true candidate grid boundaries, including unknown cells, with original pixel margins. A checksum-matched full-image grid can be previewed and explicitly confirmed using observed alignment evidence; the resulting atlas grid contains unknown terrain only. Offset/cropped panels remain source-space overlays because the existing navigation model uses full-image coordinates. After confirming matching calibration, select a visual label and rectangle to highlight only matching unknown cells; existing classified cells are excluded. The highlight does not classify collision or activate routes.
