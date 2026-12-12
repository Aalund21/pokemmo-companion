/* Page help is local documentation; no navigation or game access. */
const V5PageHelp=(function(){
'use strict';
const pages={
  "Overview": [
    "Check your regional progress, upcoming timers and shortcuts.",
    "Open a specific tool from its shortcut or the bottom navigation.",
    "Progress is based on your selected character's saved records, not live game state."
  ],
  "Timers": [
    "Find activities that are ready or waiting.",
    "Confirm actual wins or completed activities to update their clocks.",
    "Unverified cooldowns and unlocks require in-game confirmation."
  ],
  "To-do": [
    "Create personal tasks and check them off when finished.",
    "Use tasks for goals that aren't already tracked in another tool.",
    "Checking a task does not alter the game."
  ],
  "Calendar": [
    "Review activities and planned dates.",
    "Select the relevant day or event to inspect the schedule.",
    "Check whether a deadline is observed, manually entered or estimated."
  ],
  "Guide": [
    "Choose a region, section and walkthrough filter.",
    "Check off steps after completing them; use Route library for separate item and trainer objectives.",
    "The legacy guide can group several objectives. Do not assume a grouped checkbox proves every pickup."
  ],
  "Regions": [
    "Select a region to review badges, story milestones and locations.",
    "Record actual completion rather than planned progress.",
    "Region progress is not an exhaustive map or Pokédex completion measure."
  ],
  "Pokédex": [
    "Search or filter species and track seen, OT caught, shiny and Alpha flags.",
    "Use official imported references for encounters and availability.",
    "Seen is not the same as original-trainer caught."
  ],
  "Collections": [
    "Review collection goals and recorded progress.",
    "Update only what you have actually obtained.",
    "Use the area checklist for location-specific objectives."
  ],
  "Farming": [
    "Select berry plots and enter planting, watering and harvest observations.",
    "Use the care schedule and calculator for timing and costs.",
    "Projected yield and profit are estimates; check actual plot and market conditions."
  ],
  "Breeding": [
    "Choose parent Pokémon, target IVs and desired traits.",
    "Review required items, parent consumption and estimated costs before breeding.",
    "A plan does not consume Pokémon or purchase items."
  ],
  "Pokémon": [
    "Review owned Pokémon or enter build details.",
    "Use imported data where available and confirm the current level, moves and stats.",
    "Planning changes do not alter your in-game Pokémon."
  ],
  "Teams": [
    "Build or review a planned party.",
    "Check coverage and regional level restrictions before using the team.",
    "Recommendations are not guaranteed battle results."
  ],
  "Sightings": [
    "Review recorded Alpha, swarm or other temporary encounter reports.",
    "Check time, location and reported availability before traveling.",
    "Reports do not establish live availability."
  ],
  "Reference": [
    "Search available reference material and open linked details.",
    "Check the source and any uncertainty notes.",
    "Reference facts may change with patches."
  ],
  "Market": [
    "Record or review price and transaction observations.",
    "Separate gross sales, costs and realized profit.",
    "No GTL scraping or live price guarantee."
  ],
  "Backup": [
    "Export a backup before changing devices or clearing browser storage.",
    "Review the restore instructions; private atlas maps have separate backup controls.",
    "Keep your backup private."
  ],
  "Preferences": [
    "Adjust the display and other available preferences.",
    "Settings are stored for your selected profile where supported.",
    "Changing display settings does not change the game."
  ],
  "Sources": [
    "Review attribution and source links.",
    "Check reference dates and uncertainty notes before relying on a fact.",
    "Report outdated or conflicting reference information."
  ],
  "Route library": [
    "Start with the area map, then review remaining objectives. Tap a marker to inspect it or confirm actual completion.",
    "Switch between Play along, Collect & catch, Area exits and Full reference. Save unfinished objectives for revisit instead of checking them off.",
    "Only linked reviewed markers are plotted. Completed markers keep their original symbol and turn green. Blue dot is the last manually confirmed position. Live log ingestion is disabled pending permission."
  ],
  "Map atlas": [
    "Select a private map and floor. Use focused map view for fewer controls.",
    "Calibrate a grid before setting player position or planning tile routes. Link item and trainer markers to their exact checklist objectives.",
    "Unknown terrain, unreviewed paths and stale grid references must not be treated as confirmed travel."
  ],
  "Playthrough": [
    "Choose the playthrough or challenge you intend to follow.",
    "Review the applicable rules, required objectives and encounter restrictions.",
    "Planning and recorded progress are separate; uncertain requirements need verification."
  ],
  "Regional travel": [
    "Choose the origin and destination regions and review travel rules.",
    "Check actual badge progress and travel access before switching.",
    "Unverified access requirements are not permissions."
  ],
  "Team coverage": [
    "Build a planned team and compare its attacks against opponent types.",
    "Review missing coverage and available imported Pokémon.",
    "Type matchups are not a guaranteed battle outcome."
  ],
  "Advanced Dex": [
    "Search species and inspect detailed reference information.",
    "Review encounter, move and ability details when available.",
    "Unknown or unavailable data must remain unresolved."
  ],
  "Linked reference": [
    "Open a linked species, item, move or other reference.",
    "Review its details and source before returning to the area.",
    "Opening a reference never completes an objective."
  ],
  "Offline log review": [
    "Use only authorized redacted samples and reviewed personal events.",
    "Confirm exact species, opponent or item collection source before applying an event.",
    "No live log reading, game input or private chat upload."
  ],
  "Video review": [
    "Choose a local recording and review frames or timestamps.",
    "Confirm observations before linking them to maps or checkpoints.",
    "Video stays local; recording evidence is not live position."
  ],
  "Import center": [
    "Select the relevant supported export and review its import requirements.",
    "Keep character-specific records separate and inspect import results.",
    "Do not import private data from another character without authorization."
  ],
  "Game exports": [
    "Import documented game exports for supported reference or owned data.",
    "Check the import status, selected character and data freshness.",
    "Importing a snapshot does not grant live game access."
  ],
  "Beta testing": [
    "Review test targets and record reproducible issues.",
    "Include the page, action, expected result and actual result; remove private information.",
    "A planned test is not a passed test."
  ]
};
function guide(page,headings=[]){
 const title=typeof page==='string'&&page.trim()?page.trim():'Current page';
 const exact=Object.hasOwn(pages,title),sections=[...new Set((Array.isArray(headings)?headings:[]).filter(x=>typeof x==='string').map(x=>x.trim().slice(0,120)).filter(Boolean))].slice(0,8);
 return {title,exact,steps:exact?pages[title].slice():['Review the visible sections and their field labels.','Open the relevant expandable section; read any requirements before confirming an action.','Use the current character profile and confirm only actual in-game actions.'],sections};
}
return {guide};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5PageHelp;
