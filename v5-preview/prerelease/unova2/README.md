# Unova 2 original-game reference catalog (not live)

This offline-only directory is intentionally outside shipped web assets. It defines a region-qualified mainline reference spine from Aspertia to Iris, major and adjacent areas, and directed high-level connections. These are not a complete item, NPC, encounter, map or navigation inventory. The catalog is not a gameplay checklist for current PokeMMO. Each row retains a source link, and structural validation rejects unrecognized data, non-BW2 IDs, premature PTS/production claims and invented tile fields. No private original-game metadata, ROM, artwork, scripts or map coordinates are included.

PTS evidence is separate: September 19 staff release notes confirmed starting-region availability and play through Gym 4 plus regenerating Hidden Grottos; October 27 PTS notes confirmed Driftveil Gym and PWT test availability. Neither proves individual mainline objectives, original encounter rates, gift rewards, map geography or exact access. Subsequent implementation must establish those independently before activation. Story-specific locks, version differences, reversibility and precise walking endpoints remain unverified. No automatic promotion of a candidate is implemented.

Run from v5-preview: `node --test tests/unova2-story-catalog.test.cjs tests/beta-region-identity.test.cjs tests/beta-unova-hosted.test.cjs`.
