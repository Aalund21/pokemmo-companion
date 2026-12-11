# Hosted v5 built-in map and artwork coverage

Audit of hosted-source commit \`99959c52866272e2cf5f838b62ee1a87e9420729\`, Dec 4 Central, with the same reviewed coverage on development baseline \`6fe63180f20afa078d087b19f94ee04b82179db6\`. No live service or player data was accessed.

| Region | Structured areas and external map references | Areas with unpublished source-panel metadata | Areas with map coordinates recorded |
|---|---:|---:|---:|
| Kanto | 60 | 9 | 0 |
| Johto | 67 | 10 | 0 |
| Hoenn | 78 | 13 | 0 |
| Sinnoh | 83 | 12 | 0 |
| Unova | 60 | 8 | 0 |
| **Total** | **348** | **52** | **0** |

The counts are areas, not floors, encounter completeness, or numbers of images. One Unova area has local grid evidence separate from the canonical map coordinates. That evidence is not a shipped interactive map. Every canonical map record uses external-reference-only status; the browser mirror agrees. The Dockerfile's only copied image assets are the two companion site icon sizes. They are not Pokémon sprites, item artwork, or terrain. No approved built-in map or sprite package appears in this snapshot. Original inline interface marks are a different asset class. This explains the clean-profile gap without implying an import or a reinstall would fulfill the release requirement.

## Release decisions and review gate

- Keep structured area and route references useful on first open. If a built-in schematic is added before tile art, label it a schematic, limit it to reviewed connections, and don't present inferred tiles as walkable.
- Treat approved area imagery, reviewed geometry, and supported overlays as separate gates. A clean browser should open a real, explicitly supported area without any private assets. For each distributable asset, keep an approved provenance record keyed to region, area, floor and asset revision; don't infer permission from access to a source or package private imports.
- Keep ordinary UI icons independent from Pokémon art. Size and cache imagery deliberately; require an explicit hosted allowlist, no wildcard publication of private material, and cold-browser testing on physical phone and desktop.
- After the first approved area ships, verify its same-area links and independent layer toggles, then test an adjacent area that is not covered. That area must give an honest unavailable state and not borrow its neighbor's geometry or art. Repeat after reload in a new browser profile.

Run \`node scripts/audit-v5-hosted-map-assets.cjs [path-to-v5-preview]\` and \`node --test tests/hosted-map-asset-audit.test.cjs\`. This flat-copy snapshot inventory is not a general Docker parser, media-content scanner, provenance validator or deployment check. A packaging format it does not recognize fails for manual review rather than reporting zero images.

## December 11 candidate checkpoint

Read-only connector inspection of `b694180691ddf0d54308468e1aa681afa31ca524`: 358 canonical JSON filenames and 358 parsed browser area rows; all browser rows are external-reference-only, none has canonical coordinates, and 52 have explicitly unpublished panel metadata. The reviewed Dockerfile still copies only the two site icon image files. This is not a full canonical-content parity run, final bundle scan, live deployment inspection, or permission review. The table above remains the December 4 historical baseline. The recovered test now expects 358 areas; run the full audit on the candidate checkout to verify canonical/browser coverage parity, and update the release baseline deliberately when new areas are added.
