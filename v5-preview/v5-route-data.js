/* Attributed factual route records; no map artwork. */
const V5Routes=[
  {
    "schemaVersion": 1,
    "id": "unova:route-1",
    "region": "Unova",
    "name": "Route 1",
    "source": {
      "title": "Unova Route 1 — PokeMMO Wiki contributors",
      "url": "https://pokemmo.shoutwiki.com/wiki/Unova_Route_1",
      "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Unova_Route_1&oldid=65773",
      "pageLastEdited": "2026-07-30",
      "reviewed": "2026-11-28",
      "license": "CC BY 4.0 (text only, unless otherwise noted)",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "changes": "Selected factual information reorganized into structured fields; locations paraphrased. No original images copied.",
      "authority": "community wiki"
    },
    "map": {
      "status": "external-reference-only",
      "url": "https://pokemmo.shoutwiki.com/wiki/Unova_Route_1",
      "coordinates": null
    },
    "connections": [
      {
        "name": "Nuvema Town",
        "direction": "south",
        "requires": []
      },
      {
        "name": "Accumula Town",
        "direction": "north",
        "requires": []
      },
      {
        "name": "Route 17",
        "direction": "west",
        "requires": [
          "Surf"
        ]
      }
    ],
    "items": [
      {
        "id": "juniper-pokeball",
        "name": "Poké Ball",
        "quantity": 5,
        "kind": "gift",
        "location": "Professor Juniper",
        "requires": []
      },
      {
        "id": "npc-potion",
        "name": "Potion",
        "quantity": null,
        "kind": "gift",
        "location": "NPC in second grass patch",
        "requires": []
      },
      {
        "id": "west-max-ether",
        "name": "Max Ether",
        "quantity": null,
        "kind": "item",
        "location": "Western section",
        "requires": [
          "Surf"
        ]
      },
      {
        "id": "south-tinymushroom",
        "name": "TinyMushroom",
        "quantity": null,
        "kind": "hidden",
        "location": "Southern section",
        "requires": [
          "Surf"
        ]
      },
      {
        "id": "south-pearl",
        "name": "Pearl",
        "quantity": null,
        "kind": "item",
        "location": "Southern section",
        "requires": [
          "Surf"
        ]
      }
    ],
    "trainers": [
      {
        "id": "npc:unova:route-1:sean",
        "name": "Fisherman Sean",
        "listedReward": 1088,
        "rematchListed": true,
        "team": [
          {
            "species": null,
            "level": 34
          },
          {
            "species": null,
            "level": 34
          }
        ],
        "teamStatus": "species not verified",
        "rewardStatus": "community listing; battle stage unspecified"
      },
      {
        "id": "npc:unova:route-1:claude",
        "name": "Pokémon Ranger Claude",
        "listedReward": 1960,
        "rematchListed": true,
        "team": [
          {
            "species": null,
            "level": 35
          },
          {
            "species": null,
            "level": 35
          }
        ],
        "teamStatus": "species not verified",
        "rewardStatus": "community listing; battle stage unspecified"
      }
    ],
    "coverage": {
      "items": "listed entries only; completeness unverified",
      "trainers": "listed entries only; completeness unverified",
      "encounters": "use locally imported official Pokédex",
      "map": "exact geometry and marker coordinates not verified"
    }
  },
  {
    "schemaVersion": 1,
    "id": "unova:route-3",
    "region": "Unova",
    "name": "Route 3",
    "source": {
      "title": "Route 3 — PokeMMO Wiki contributors",
      "url": "https://pokemmo.shoutwiki.com/wiki/Unova_Route_3",
      "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Unova_Route_3&oldid=65771",
      "license": "CC BY 4.0 (text unless otherwise noted)",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "changes": "Factual tables reorganized; location wording paraphrased; no artwork copied."
    },
    "map": {
      "status": "external-reference-only",
      "url": "https://pokemmo.shoutwiki.com/wiki/Unova_Route_3",
      "coordinates": null
    },
    "items": [
      {
        "id": "great-ball",
        "name": "Great Ball",
        "location": "Sandbox beside daycare, west",
        "kind": "hidden",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "potion",
        "name": "Potion",
        "location": "Western grass",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "oran-berry",
        "name": "Oran Berry",
        "location": "Reward from Breeder Adelaide",
        "kind": "reward",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "repel",
        "name": "Repel",
        "location": "Grass close to Adelaide",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "heal-ball",
        "name": "Heal Ball",
        "location": "After Wellspring Cave Plasma encounter",
        "kind": "reward",
        "requires": [],
        "quantity": 3,
        "floor": ""
      },
      {
        "id": "antidote",
        "name": "Antidote",
        "location": "Grass on southern approach",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "pok-ball",
        "name": "Poké Ball",
        "location": "End of short southern trail",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "awakening",
        "name": "Awakening",
        "location": "Southern grass",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "full-heal",
        "name": "Full Heal",
        "location": "Above bridge",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "ether",
        "name": "Ether",
        "location": "Upper left of bridge",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": ""
      },
      {
        "id": "hp-up",
        "name": "HP Up",
        "location": "Upper left of bridge",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": ""
      }
    ],
    "trainers": [
      {
        "id": "npc:unova:nursery-aide-autumn",
        "name": "Nursery Aide Autumn",
        "team": [
          {
            "species": null,
            "level": 10
          },
          {
            "species": null,
            "level": 10
          }
        ],
        "listedReward": 400,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:preschooler-doyle",
        "name": "Preschooler Doyle",
        "team": [
          {
            "species": null,
            "level": 10
          }
        ],
        "listedReward": 40,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:preschooler-wendy",
        "name": "Preschooler Wendy",
        "team": [
          {
            "species": null,
            "level": 10
          }
        ],
        "listedReward": 40,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:preschooler-tully",
        "name": "Preschooler Tully",
        "team": [
          {
            "species": null,
            "level": 10
          }
        ],
        "listedReward": 40,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:preschooler-kumi-amy",
        "name": "Preschooler Kumi & Amy",
        "team": [
          {
            "species": null,
            "level": 10
          },
          {
            "species": null,
            "level": 10
          }
        ],
        "listedReward": 160,
        "rematchListed": false,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:pok-mon-breeder-adelaide",
        "name": "Pokémon Breeder Adelaide",
        "team": [
          {
            "species": null,
            "level": 9
          },
          {
            "species": null,
            "level": 9
          },
          {
            "species": null,
            "level": 9
          }
        ],
        "listedReward": 432,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:school-kid-al",
        "name": "School Kid Al",
        "team": [
          {
            "species": null,
            "level": 13
          }
        ],
        "listedReward": 260,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:school-kid-marsha",
        "name": "School Kid Marsha",
        "team": [
          {
            "species": null,
            "level": 13
          }
        ],
        "listedReward": 260,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:school-kid-gina",
        "name": "School Kid Gina",
        "team": [
          {
            "species": null,
            "level": 12
          },
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 240,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:school-kid-edgar",
        "name": "School Kid Edgar",
        "team": [
          {
            "species": null,
            "level": 12
          },
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 240,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:pok-mon-breeder-galen",
        "name": "Pokémon Breeder Galen",
        "team": [
          {
            "species": null,
            "level": 32
          },
          {
            "species": null,
            "level": 32
          },
          {
            "species": null,
            "level": 32
          }
        ],
        "listedReward": 1536,
        "rematchListed": true,
        "floor": "",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:rival-cheren",
        "name": "Rival Cheren",
        "team": [
          {
            "species": null,
            "level": 10
          },
          {
            "species": null,
            "level": 10
          },
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 912,
        "rematchListed": null,
        "floor": "",
        "teamStatus": "Starter-dependent team",
        "rewardStatus": "Listed reward; rematch payout not verified",
        "teamVariants": [
          {
            "starter": "Snivy",
            "species": [
              "Pidove",
              "Purrloin",
              "Tepig"
            ]
          },
          {
            "starter": "Tepig",
            "species": [
              "Pidove",
              "Purrloin",
              "Oshawott"
            ]
          },
          {
            "starter": "Oshawott",
            "species": [
              "Pidove",
              "Purrloin",
              "Snivy"
            ]
          }
        ]
      }
    ],
    "connections": [
      {
        "name": "Wellspring Cave",
        "direction": "northwest",
        "requires": []
      }
    ],
    "coverage": {
      "items": "Listed table, not verified complete",
      "trainers": "Selected listed battles, not verified complete",
      "map": "Source link only"
    }
  },
  {
    "schemaVersion": 1,
    "id": "unova:wellspring-cave",
    "region": "Unova",
    "name": "Wellspring Cave",
    "source": {
      "title": "Wellspring Cave — PokeMMO Wiki contributors",
      "url": "https://pokemmo.shoutwiki.com/wiki/Wellspring_Cave",
      "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Wellspring_Cave&oldid=65057",
      "license": "CC BY 4.0 (text unless otherwise noted)",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "changes": "Factual tables reorganized; location wording paraphrased; no artwork copied."
    },
    "map": {
      "status": "external-reference-only",
      "url": "https://pokemmo.shoutwiki.com/wiki/Wellspring_Cave",
      "coordinates": null
    },
    "items": [
      {
        "id": "tm-detect",
        "name": "TM - Detect",
        "location": "Below entrance",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": "1F"
      },
      {
        "id": "full-heal",
        "name": "Full Heal",
        "location": "Stairtop west of Detect",
        "kind": "hidden",
        "requires": [],
        "quantity": null,
        "floor": "1F"
      },
      {
        "id": "ether",
        "name": "Ether",
        "location": "Western area",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": "1F"
      },
      {
        "id": "escape-rope",
        "name": "Escape Rope",
        "location": "Southern area",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": "1F"
      },
      {
        "id": "hyper-potion",
        "name": "Hyper Potion",
        "location": "Right of entrance",
        "kind": "hidden",
        "requires": [],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "tm-low-sweep",
        "name": "TM - Low Sweep",
        "location": "East of Hyper Potion",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "super-potion",
        "name": "Super Potion",
        "location": "Upper left of Battle Girl Xiao",
        "kind": "hidden",
        "requires": [],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "dive-ball",
        "name": "Dive Ball",
        "location": "Below Hyper Potion",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "mystic-water",
        "name": "Mystic Water",
        "location": "Above Low Sweep in eastern area",
        "kind": "item",
        "requires": [],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "revive",
        "name": "Revive",
        "location": "Below Mystic Water",
        "kind": "hidden",
        "requires": [],
        "quantity": null,
        "floor": "B1F"
      },
      {
        "id": "tm-focus-blast",
        "name": "TM - Focus Blast",
        "location": "North end",
        "kind": "item",
        "requires": [
          "Surf"
        ],
        "quantity": null,
        "floor": "B1F"
      }
    ],
    "trainers": [
      {
        "id": "npc:unova:team-plasma-grunt-1",
        "name": "Team Plasma Grunt",
        "team": [
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 480,
        "rematchListed": false,
        "floor": "1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:team-plasma-grunt-2",
        "name": "Team Plasma Grunt",
        "team": [
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 480,
        "rematchListed": false,
        "floor": "1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:team-plasma-grunt-3",
        "name": "Team Plasma Grunt",
        "team": [
          {
            "species": null,
            "level": 12
          }
        ],
        "listedReward": 480,
        "rematchListed": false,
        "floor": "1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:black-belt-edward",
        "name": "Black Belt Edward",
        "team": [
          {
            "species": null,
            "level": 34
          },
          {
            "species": null,
            "level": 34
          },
          {
            "species": null,
            "level": 34
          }
        ],
        "listedReward": 1088,
        "rematchListed": false,
        "floor": "B1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:battle-girl-maggie",
        "name": "Battle Girl Maggie",
        "team": [
          {
            "species": null,
            "level": 35
          },
          {
            "species": null,
            "level": 35
          },
          {
            "species": null,
            "level": 35
          }
        ],
        "listedReward": 1120,
        "rematchListed": false,
        "floor": "B1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      },
      {
        "id": "npc:unova:battle-girl-xiao",
        "name": "Battle Girl Xiao",
        "team": [
          {
            "species": null,
            "level": 35
          },
          {
            "species": null,
            "level": 35
          }
        ],
        "listedReward": 1120,
        "rematchListed": false,
        "floor": "B1F",
        "teamStatus": "Species not verified",
        "rewardStatus": "Listed reward; rematch payout not verified"
      }
    ],
    "connections": [
      {
        "name": "Route 3",
        "direction": "entrance",
        "requires": []
      }
    ],
    "coverage": {
      "items": "Listed table, not verified complete",
      "trainers": "Selected listed battles, not verified complete",
      "map": "Source link only"
    }
  },
{
  "schemaVersion": 1,
  "id": "unova:accumula-town",
  "region": "Unova",
  "name": "Accumula Town",
  "source": {
    "title": "Accumula Town — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/Accumula_Town",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Accumula_Town&oldid=65406",
    "pageLastEdited": "2026-07-17",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts organized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/Accumula_Town",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 1",
      "direction": "south",
      "requires": []
    },
    {
      "name": "Route 2",
      "direction": "west",
      "requires": []
    }
  ],
  "items": [
    {
      "id": "gate-pokeball",
      "name": "Poké Ball",
      "kind": "gift",
      "location": "Upstairs NPC in building near gate",
      "requires": [],
      "quantity": null
    }
  ],
  "trainers": [
    {
      "id": "npc:unova:accumula-n",
      "name": "N",
      "listedReward": 380,
      "rematchListed": false,
      "team": [
        {
          "species": "Zorua",
          "level": 5
        },
        {
          "species": "Purrloin",
          "level": 5
        }
      ],
      "teamStatus": "Listed Zorua uses Illusion; story battle only",
      "rewardStatus": "Listed story battle reward, not a rematch payout"
    }
  ],
  "coverage": {
    "items": "Selected listed entries; completeness unverified",
    "trainers": "Selected story battles; not a complete trainer inventory",
    "encounters": "Use locally imported official Pokédex",
    "map": "External source only; no coordinates verified"
  }
},
{
  "schemaVersion": 1,
  "id": "unova:striaton-city",
  "region": "Unova",
  "name": "Striaton City",
  "source": {
    "title": "Striaton City — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/Striaton_City",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Striaton_City&oldid=61191",
    "pageLastEdited": "2026-05-05",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts organized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/Striaton_City",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 2",
      "direction": "south",
      "requires": []
    },
    {
      "name": "Route 3",
      "direction": "northwest",
      "requires": []
    },
    {
      "name": "Dreamyard",
      "direction": "east",
      "requires": []
    }
  ],
  "items": [
    {
      "id": "great-ball",
      "name": "Great Ball",
      "kind": "gift",
      "location": "NPC in southeastern building",
      "requires": [],
      "quantity": null
    },
    {
      "id": "garden-pokeball",
      "name": "Poké Ball",
      "kind": "item",
      "location": "Southwest garden",
      "requires": [],
      "quantity": null
    },
    {
      "id": "alley-dusk-ball",
      "name": "Dusk Ball",
      "kind": "gift",
      "location": "Roughneck in far eastern alley",
      "requires": [],
      "quantity": null
    },
    {
      "id": "school-full-heal",
      "name": "Full Heal",
      "kind": "gift",
      "location": "Schoolboy quiz, northeast area",
      "requires": [],
      "quantity": null
    },
    {
      "id": "cheren-oran",
      "name": "Oran Berry",
      "kind": "gift",
      "location": "Trainer school, after Cheren battle",
      "requires": [],
      "quantity": 3
    },
    {
      "id": "south-x-speed",
      "name": "X Speed",
      "kind": "item",
      "location": "Behind southern buildings",
      "requires": [],
      "quantity": null
    },
    {
      "id": "gym-water",
      "name": "Fresh Water",
      "kind": "gift",
      "location": "Gym guide",
      "requires": [],
      "quantity": null
    },
    {
      "id": "fennel-cut",
      "name": "HM - Cut",
      "kind": "gift",
      "location": "Fennel, after gym victory",
      "requires": [],
      "quantity": null
    },
    {
      "id": "fennel-cgear",
      "name": "C-Gear",
      "kind": "gift",
      "location": "Fennel, after Dreamyard rescue",
      "requires": [],
      "quantity": null
    },
    {
      "id": "amanita-pal-pad",
      "name": "Pal Pad",
      "kind": "gift",
      "location": "Amanita, after Dreamyard rescue",
      "requires": [],
      "quantity": null
    },
    {
      "id": "route3-zinc",
      "name": "Zinc",
      "kind": "hidden",
      "location": "East side of Route 3 exit",
      "requires": [
        "Surf"
      ],
      "quantity": null
    },
    {
      "id": "route3-pearl",
      "name": "Big Pearl",
      "kind": "gift",
      "location": "Fisherman west of Route 3 exit",
      "requires": [
        "Surf"
      ],
      "quantity": null
    }
  ],
  "trainers": [
    {
      "id": "npc:unova:striaton-cheren",
      "name": "Rival Cheren",
      "listedReward": 760,
      "rematchListed": false,
      "team": [
        {
          "species": null,
          "level": 10
        },
        {
          "species": "Purrloin",
          "level": 9
        }
      ],
      "teamStatus": "Community-listed story battle; confirm in game",
      "rewardStatus": "Listed story battle reward, not a rematch payout",
      "teamVariants": [
        {
          "starter": "Snivy",
          "species": [
            "Tepig",
            "Purrloin"
          ]
        },
        {
          "starter": "Tepig",
          "species": [
            "Oshawott",
            "Purrloin"
          ]
        },
        {
          "starter": "Oshawott",
          "species": [
            "Snivy",
            "Purrloin"
          ]
        }
      ]
    }
  ],
  "coverage": {
    "items": "Selected listed entries; completeness unverified",
    "trainers": "Selected story battles; not a complete trainer inventory",
    "encounters": "Use locally imported official Pokédex",
    "map": "External source only; no coordinates verified"
  }
},
{
  "schemaVersion": 1,
  "id": "kanto:pallet-town",
  "region": "Kanto",
  "name": "Pallet Town",
  "source": {
    "title": "Pallet Town — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/Pallet_Town",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Pallet_Town&oldid=65272",
    "pageLastEdited": "2026-07-09",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts reorganized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/Pallet_Town",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 1",
      "direction": "north",
      "requires": []
    },
    {
      "name": "Route 21",
      "direction": "south",
      "requires": [
        "Surf"
      ]
    }
  ],
  "items": [
    {
      "id": "oak-balls",
      "name": "Poké Ball",
      "location": "Oak's lab; return his parcel",
      "quantity": 5,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "oak-dex",
      "name": "Pokédex",
      "location": "Oak's lab; parcel delivery",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "daisy-map",
      "name": "Town Map",
      "location": "Daisy at rival's home; parcel delivered",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    }
  ],
  "trainers": [
    {
      "id": "npc:kanto:pallet-gary-first",
      "name": "Rival Gary",
      "listedReward": 960,
      "rematchListed": false,
      "team": [
        {
          "species": null,
          "level": 5
        }
      ],
      "teamVariants": [
        {
          "starter": "Squirtle",
          "species": [
            "Bulbasaur"
          ]
        },
        {
          "starter": "Bulbasaur",
          "species": [
            "Charmander"
          ]
        },
        {
          "starter": "Charmander",
          "species": [
            "Squirtle"
          ]
        }
      ],
      "teamStatus": "Source-listed first battle; starter-dependent",
      "rewardStatus": "Listed story reward; verify in game"
    }
  ],
  "coverage": {
    "items": "Selected source-listed entries; in-game completeness unverified",
    "trainers": "Selected source-listed battles only; absence is not proof of no trainers",
    "encounters": "Use locally imported official Pokédex",
    "map": "Source link only; no coordinates verified"
  }
},
{
  "schemaVersion": 1,
  "id": "johto:new-bark-town",
  "region": "Johto",
  "name": "New Bark Town",
  "source": {
    "title": "New Bark Town — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/New_Bark_Town",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=New_Bark_Town&oldid=60741",
    "pageLastEdited": "2026-05-03",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts reorganized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/New_Bark_Town",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 29",
      "direction": "west",
      "requires": []
    },
    {
      "name": "Route 27",
      "direction": "east",
      "requires": [
        "Surf"
      ]
    }
  ],
  "items": [
    {
      "id": "elm-potions",
      "name": "Potion",
      "location": "Elm's assistant; after starter selection",
      "quantity": 5,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "silver-potion",
      "name": "Potion",
      "location": "Previous position of Silver",
      "quantity": null,
      "kind": "hidden",
      "requires": []
    },
    {
      "id": "mom-pokegear",
      "name": "Pokégear",
      "location": "Mother; after receiving starter",
      "quantity": null,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "elm-everstone",
      "name": "Everstone",
      "location": "Show Elm the Togepi from Mystery Egg",
      "quantity": null,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "elm-master-ball",
      "name": "Master Ball",
      "location": "Elm; eight Johto badges",
      "quantity": null,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "elm-ticket",
      "name": "S.S. Ticket",
      "location": "Elm; after Hall of Fame",
      "quantity": null,
      "kind": "gift",
      "requires": []
    }
  ],
  "trainers": [],
  "coverage": {
    "items": "Selected source-listed entries; in-game completeness unverified",
    "trainers": "Selected source-listed battles only; absence is not proof of no trainers",
    "encounters": "Use locally imported official Pokédex",
    "map": "Source link only; no coordinates verified"
  }
},
{
  "schemaVersion": 1,
  "id": "hoenn:littleroot-town",
  "region": "Hoenn",
  "name": "Littleroot Town",
  "source": {
    "title": "Littleroot Town — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/Littleroot_Town",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Littleroot_Town&oldid=63389",
    "pageLastEdited": "2026-06-23",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts reorganized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/Littleroot_Town",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 101",
      "direction": "north",
      "requires": []
    }
  ],
  "items": [
    {
      "id": "mom-amulet",
      "name": "Amulet Coin",
      "location": "Mother at home; Balance Badge earned",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "rival-balls",
      "name": "Poké Ball",
      "location": "Rival at Birch's lab; after Pokédex",
      "quantity": 5,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "birch-dex",
      "name": "Pokédex",
      "location": "Birch's lab; after rival battle",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "mom-shoes",
      "name": "Running Shoes",
      "location": "Mother; after Pokédex",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "home-ticket",
      "name": "S.S. Ticket",
      "location": "Home; after Elite Four",
      "quantity": 1,
      "kind": "gift",
      "requires": []
    }
  ],
  "trainers": [],
  "coverage": {
    "items": "Selected source-listed entries; in-game completeness unverified",
    "trainers": "Selected source-listed battles only; absence is not proof of no trainers",
    "encounters": "Use locally imported official Pokédex",
    "map": "Source link only; no coordinates verified"
  }
},
{
  "schemaVersion": 1,
  "id": "sinnoh:sandgem-town",
  "region": "Sinnoh",
  "name": "Sandgem Town",
  "source": {
    "title": "Sandgem Town — PokeMMO Wiki contributors",
    "url": "https://pokemmo.shoutwiki.com/wiki/Sandgem_Town",
    "revision": "https://pokemmo.shoutwiki.com/w/index.php?title=Sandgem_Town&oldid=60838",
    "pageLastEdited": "2026-05-03",
    "reviewed": "2026-11-29",
    "license": "CC BY 4.0 (text only, unless otherwise noted)",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Selected facts reorganized into original structured records; no artwork copied.",
    "authority": "community wiki"
  },
  "map": {
    "status": "external-reference-only",
    "url": "https://pokemmo.shoutwiki.com/wiki/Sandgem_Town",
    "coordinates": null
  },
  "connections": [
    {
      "name": "Route 202",
      "direction": "north",
      "requires": []
    },
    {
      "name": "Route 201",
      "direction": "west",
      "requires": []
    },
    {
      "name": "Route 219",
      "direction": "south",
      "requires": []
    }
  ],
  "items": [
    {
      "id": "rowan-dex",
      "name": "Pokédex",
      "location": "Rowan's research lab",
      "quantity": null,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "rowan-return",
      "name": "TM - Return",
      "location": "Rowan; after leaving lab",
      "quantity": null,
      "kind": "gift",
      "requires": []
    },
    {
      "id": "oak-national",
      "name": "National Pokédex",
      "location": "Oak; completion of Sinnoh Pokédex",
      "quantity": null,
      "kind": "gift",
      "requires": []
    }
  ],
  "trainers": [],
  "coverage": {
    "items": "Selected source-listed entries; in-game completeness unverified",
    "trainers": "Selected source-listed battles only; absence is not proof of no trainers",
    "encounters": "Use locally imported official Pokédex",
    "map": "Source link only; no coordinates verified"
  }
}
];
