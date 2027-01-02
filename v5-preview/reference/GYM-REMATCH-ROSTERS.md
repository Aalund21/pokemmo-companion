# Adaptive gym rematch team identification

Keep Story, Gym rematch, and other encounter stages separate. The [PokeMMO support article](https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches) documents rematch eligibility, not a common roster clock. A [player's gym rerun guide](https://forums.pokemmo.com/index.php?/topic/106650-in-depth-money-making-guide-multiple-methods-2nd-edition/) reports doubles and variable opening Pokémon across fights. This is not proof every fixed roster shuffles its slots or that the choice is uniformly random. Do not infer leads from an ordered source row. A [firsthand Flannery observation](https://forums.pokemmo.com/index.php?/topic/74768-gym-leader-rematches-guide/&do=findComment&comment=1488652) is leader- and observation-specific, not a general fixed-order rule.

## First integration slice

- The module is pure. Pass observations of the opposing team in **one battle** (one opening Pokémon, the pair, or later reveals). Match by exact species membership with light normalization, never by presumed position. Never count a repeated switch-in as independent evidence. Reset at the next fight and let the player remove a misread observation.
- Show all sourced rows under Known rematch teams. If several match, keep them all and expose useful distinguishing species. If one matches, highlight it; only an explicitly sourced complete inventory may auto-select it. For partial coverage, say “Only documented match,” not “confirmed.” If none match, show “Unknown roster or mismatched observation,” allow corrections, and keep the reference list available. Do not change team, timer, or battle history.
- Catalog keys are exact region, area, stable rival/leader ID, and gym-rematch stage. The seed Brock ID is an internal catalog key, not a claimed canonical trainer link; the route record at the base does not specify a Brock trainer ID. Bind it to the reviewed leader in the UI, not by arbitrary matching names. Keep player observations local to their character/session, no game inputs, game client access or live logs. All roster arrays are unordered membership.
- The five Brock rows contain species-only facts from [Brock's pinned community revision](https://pokemmo.shoutwiki.com/w/index.php?title=Brock&oldid=64220#Rematch), not a current, exhaustive game export. Steelix is in all five; Aerodactyl appears in two; seeing Aerodactyl and Slowbro together identifies just one documented row. Do not infer moves/items/stats or guaranteed opening pairs from this seed.

## Remaining coverage

Use each region's own PokeMMO evidence. The [forum rematch reference index](https://forums.pokemmo.com/index.php?/topic/123532-beginner-guide-npc-rematch-tips-profits-wip/&do=findComment&comment=1725438) links community documentation for Kanto, Hoenn, Sinnoh and Unova; use [player-reported Sinnoh revisions](https://forums.pokemmo.com/index.php?/topic/105588-sinnoh-gym-leader-rematches/page/2/) as a reminder to record date/revision and review conflicting rows. The next species-only seeds are [Misty](https://pokemmo.shoutwiki.com/w/index.php?title=Misty&oldid=64226#Rematch) and [Brycen](https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543#Rematch), five rows each. Misty's Starmie and Brycen's Beartic cannot narrow their teams at all; adding a distinguishing species can. Brycen uses the exact existing Icirrus leader ID; Misty's ID is catalog-local pending a reviewed trainer handoff. Frost Rotom is form-specific; a generic Rotom sighting is not confirmation. Johto and changed or missing rows require a separate source pass. Capture all reliably documented variants, separate individually attested lead observations from roster membership, and leave unreviewed coverage explicit. No weekday deduction, copied guide images or private data in the catalog.

No shared UI, runner, or host changes in this batch. Integrate the module into the trainer/rematch cards with quick manual species chips, separate story/rematch lists and reversible choices. Verify mobile and desktop before release.

## Browser mirror maintenance

Edit the reviewed `reference/gym-rematch-roster-seed.json`, then run
`node v5-preview/tools/sync-gym-roster-seed.cjs` from the repository root.
Use the same command with `--check` to verify synchronization. The mirror
keeps each variant on its own line, with exact source order and scope.
