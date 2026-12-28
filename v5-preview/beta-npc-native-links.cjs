'use strict';
// Native White actor script -> existing PokeMMO reference ID. Exact area + unique class/name match only; not confirmation of current MMO sprite, stage or roster.
// Derived locally from original trainer text bank 190, class bank 191, trainer data archive and v122 native actor script records. No ROM artwork, raw text banks, or original game rosters included.
module.exports={
 // Exact distinct original room; its collectible references live in the Mistralton Cave entry.
 "Guidance Chamber":{"routeId":"unova:mistralton-cave","trainers":{}},
 // The two source-listed theater gifts belong to Nimbasa; the separate original map contains no reviewed giver actor.
 "Musical Theater":{"routeId":"unova:nimbasa-city","trainers":{}},
 "Castelia Gate":{"routeId":"unova:castelia-city","trainers":{}},
 "Castelia City": {
  "routeId": "unova:castelia-city",
  "trainers": {
   "3093": "npc:unova:castelia-city:clerk-ingrid",
   "3094": "npc:unova:castelia-city:clerk-alberta",
   "3113": "npc:unova:castelia-city:scientist-randall",
   "3114": "npc:unova:castelia-city:scientist-steve",
   "3116": "npc:unova:castelia-city:scientist-samantha",
   "3165": "npc:unova:castelia-city:clerk-clemens",
   "3166": "npc:unova:castelia-city:clerk-warren",
   "3167": "npc:unova:castelia-city:clerk-ivan",
   "3170": "npc:unova:castelia-city:clerk-wade"
  }
 },
 "Dreamyard": {
  "routeId": "unova:dreamyard",
  "trainers": {
   "3007": "npc:unova:dreamyard:joey",
   "3008": "npc:unova:dreamyard:eri",
   "3417": "npc:unova:dreamyard:kathrine",
   "3418": "npc:unova:dreamyard:chan",
   "3419": "npc:unova:dreamyard:markus",
   "3420": "npc:unova:dreamyard:luke",
   "3422": "npc:unova:dreamyard:future",
   "3423": "npc:unova:dreamyard:rudolf",
   "3424": "npc:unova:dreamyard:tommy"
  }
 },
 "Pinwheel Forest": {
  "routeId": "unova:pinwheel-forest",
  "trainers": {
   "3026": "npc:unova:pinwheel-forest:forrest",
   "3027": "npc:unova:pinwheel-forest:irene",
   "3028": "npc:unova:pinwheel-forest:miguel",
   "3029": "npc:unova:pinwheel-forest:audra",
   "3030": "npc:unova:pinwheel-forest:sammy",
   "3031": "npc:unova:pinwheel-forest:millie",
   "3032": "npc:unova:pinwheel-forest:twins",
   "3033": "npc:unova:pinwheel-forest:nicholas",
   "3034": "npc:unova:pinwheel-forest:eva",
   "3144": "npc:unova:pinwheel-forest:zachary",
   "3145": "npc:unova:pinwheel-forest:keita",
   "3160": "npc:unova:pinwheel-forest:lee",
   "3501": "npc:unova:pinwheel-forest:juliet",
   "3502": "npc:unova:pinwheel-forest:homer",
   "3546": "npc:unova:pinwheel-forest:shery"
  }
 },
 "Desert Resort": {
  "routeId": "unova:desert-resort",
  "trainers": {
   "3233": "npc:unova:desert-resort:psychic-low",
   "3234": "npc:unova:desert-resort:psychic-gaven",
   "3235": "npc:unova:desert-resort:psychic-cybil",
   "3236": "npc:unova:desert-resort:backpacker-kelsey",
   "3237": "npc:unova:desert-resort:backpacker-nate",
   "3238": "npc:unova:desert-resort:backpacker-liz",
   "3239": "npc:unova:desert-resort:backpacker-elaine",
   "3549": "npc:unova:desert-resort:pokemon-ranger-mylene",
   "3550": "npc:unova:desert-resort:pokemon-ranger-jaden",
   "3613": "npc:unova:desert-resort:doctor-jerry"
  }
 },
 "Relic Castle": {
  "routeId": "unova:relic-castle",
  "trainers": {
   "3051": "npc:unova:relic-castle:psychic-perry-1",
   "3052": "npc:unova:relic-castle:psychic-dua-2"
  }
 },
 "Cold Storage": {
  "routeId": "unova:cold-storage",
  "trainers": {
   "3072": "npc:unova:cold-storage:worker-victor",
   "3073": "npc:unova:cold-storage:worker-filipe",
   "3074": "npc:unova:cold-storage:worker-glenn",
   "3075": "npc:unova:cold-storage:worker-ryan",
   "3076": "npc:unova:cold-storage:worker-patton",
   "3077": "npc:unova:cold-storage:worker-eddie",
   "3140": "npc:unova:cold-storage:youngster-albert",
   "3141": "npc:unova:cold-storage:youngster-kenneth"
  }
 },
 "Chargestone Cave": {
  "routeId": "unova:chargestone-cave",
  "trainers": {
   "3100": "npc:unova:chargestone-cave:ace-trainer-stella",
   "3101": "npc:unova:chargestone-cave:ace-trainer-allison",
   "3104": "npc:unova:chargestone-cave:ace-trainer-corky",
   "3105": "npc:unova:chargestone-cave:ace-trainer-jared",
   "3115": "npc:unova:chargestone-cave:scientist-orville",
   "3117": "npc:unova:chargestone-cave:scientist-naoko",
   "3150": "npc:unova:chargestone-cave:doctor-wayne",
   "3194": "npc:unova:chargestone-cave:hiker-hardy",
   "3240": "npc:unova:chargestone-cave:scientist-ronald"
  }
 },
 "Twist Mountain": {
  "routeId": "unova:twist-mountain",
  "trainers": {
   "3038": "npc:unova:twist-mountain:worker-cairn",
   "3110": "npc:unova:twist-mountain:black-belt-teppei",
   "3122": "npc:unova:twist-mountain:worker-rob",
   "3123": "npc:unova:twist-mountain:worker-rich",
   "3124": "npc:unova:twist-mountain:worker-heath",
   "3151": "npc:unova:twist-mountain:doctor-hank",
   "3159": "npc:unova:twist-mountain:battle-girl-sharon",
   "3195": "npc:unova:twist-mountain:hiker-neil",
   "3241": "npc:unova:twist-mountain:worker-brand",
   "3242": "npc:unova:twist-mountain:hiker-darrell",
   "3243": "npc:unova:twist-mountain:hiker-terrell",
   "3518": "npc:unova:twist-mountain:ace-trainer-caroll",
   "3519": "npc:unova:twist-mountain:ace-trainer-jordan"
  }
 },
 "Dragonspiral Tower": {
  "routeId": "unova:dragonspiral-tower",
  "trainers": {
   "3102": "npc:unova:dragonspiral-tower:ace-trainer-jamie",
   "3106": "npc:unova:dragonspiral-tower:ace-trainer-jesse"
  }
 },
 "Victory Road": {
  "routeId": "unova:victory-road",
  "trainers": {
   "3244": "npc:unova:victory-road:ace-trainer-shanta",
   "3245": "npc:unova:victory-road:ace-trainer-cathy",
   "3246": "npc:unova:victory-road:ace-trainer-dwayne",
   "3247": "npc:unova:victory-road:ace-trainer-david",
   "3248": "npc:unova:victory-road:black-belt-tyrone",
   "3249": "npc:unova:victory-road:doctor-logan",
   "3250": "npc:unova:victory-road:veteran-martell",
   "3251": "npc:unova:victory-road:veteran-tiffany"
  }
 },
 "P2 Laboratory": {
  "routeId": "unova:p2-laboratory",
  "trainers": {
   "3421": "npc:unova:p2-laboratory:scientist-nathan-area"
  }
 },
 "Undella Bay": {
  "routeId": "unova:undella-bay",
  "trainers": {
   "3568": "npc:unova:undella-bay:swimmer-matt",
   "3569": "npc:unova:undella-bay:swimmer-bart",
   "3570": "npc:unova:undella-bay:swimmer-tim",
   "3571": "npc:unova:undella-bay:swimmer-rebecca",
   "3572": "npc:unova:undella-bay:swimmer-tyra",
   "3573": "npc:unova:undella-bay:swimmer-larissa"
  }
 },
 "Village Bridge": {
  "routeId": "unova:village-bridge",
  "trainers": {
   "3579": "npc:unova:village-bridge:school-kid-serena",
   "3580": "npc:unova:village-bridge:scientist-shannon"
  }
 },
 "Route 1": {
  "routeId": "unova:route-1",
  "trainers": {
   "3532": "npc:unova:route-1:claude",
   "3533": "npc:unova:route-1:sean"
  }
 },
 "Route 2": {
  "routeId": "unova:route-2",
  "trainers": {
   "3001": "npc:unova:route-2:jimmy",
   "3002": "npc:unova:route-2:mali",
   "3085": "npc:unova:route-2:roland"
  }
 },
 "Route 3": {
  "routeId": "unova:route-3",
  "trainers": {
   "3003": "npc:unova:school-kid-al",
   "3004": "npc:unova:school-kid-marsha",
   "3014": "npc:unova:nursery-aide-autumn",
   "3015": "npc:unova:preschooler-wendy",
   "3016": "npc:unova:preschooler-doyle",
   "3017": "npc:unova:preschooler-tully",
   "3019": "npc:unova:pok-mon-breeder-galen",
   "3020": "npc:unova:pok-mon-breeder-adelaide",
   "3084": "npc:unova:school-kid-edgar",
   "3292": "npc:unova:school-kid-gina"
  }
 },
 "Wellspring Cave": {
  "routeId": "unova:wellspring-cave",
  "trainers": {
   "3252": "npc:unova:black-belt-edward",
   "3253": "npc:unova:battle-girl-maggie",
   "3254": "npc:unova:battle-girl-xiao"
  }
 },
 "Route 4": {
  "routeId": "unova:route-4",
  "trainers": {
   "3035": "npc:unova:route-4:worker-scott",
   "3036": "npc:unova:route-4:worker-shelby",
   "3037": "npc:unova:route-4:worker-zack",
   "3039": "npc:unova:route-4:backpacker-waylon",
   "3040": "npc:unova:route-4:backpacker-jill",
   "3041": "npc:unova:route-4:fisherman-hubert",
   "3042": "npc:unova:route-4:fisherman-andrew",
   "3153": "npc:unova:route-4:backpacker-jerome",
   "3156": "npc:unova:route-4:backpacker-anna",
   "3290": "npc:unova:route-4:backpacker-keane",
   "3291": "npc:unova:route-4:worker-gus",
   "3505": "npc:unova:route-4:parasol-lady-april"
  }
 },
 "Route 5": {
  "routeId": "unova:route-5",
  "trainers": {
   "3045": "npc:unova:route-5:backpacker-lois",
   "3047": "npc:unova:route-5:dancer-brian",
   "3048": "npc:unova:route-5:harlequin-paul",
   "3049": "npc:unova:route-5:artist-horton",
   "3050": "npc:unova:route-5:baker-jenn"
  }
 },
 "Route 6": {
  "routeId": "unova:route-6",
  "trainers": {
   "3112": "npc:unova:route-6:scientist-william",
   "3161": "npc:unova:route-6:parasol-lady-nicole",
   "3162": "npc:unova:route-6:parasol-lady-tihana",
   "3182": "npc:unova:route-6:pok-mon-ranger-richard",
   "3186": "npc:unova:route-6:pok-mon-ranger-shanti",
   "3257": "npc:unova:route-6:scientist-ron",
   "3258": "npc:unova:route-6:scientist-maria"
  }
 },
 "Mistralton Cave": {
  "routeId": "unova:mistralton-cave",
  "trainers": {
   "3255": "npc:unova:mistralton-cave:hiker-hugh",
   "3256": "npc:unova:mistralton-cave:hiker-clarke"
  }
 },
 "Route 7": {
  "routeId": "unova:route-7",
  "trainers": {
   "3142": "npc:unova:route-7:youngster-mikey",
   "3143": "npc:unova:route-7:youngster-parker",
   "3154": "npc:unova:route-7:backpacker-terrance",
   "3155": "npc:unova:route-7:backpacker-ruth",
   "3183": "npc:unova:route-7:pok-mon-ranger-pedro",
   "3187": "npc:unova:route-7:pok-mon-ranger-mary",
   "3503": "npc:unova:route-7:harlequin-pat",
   "3504": "npc:unova:route-7:harlequin-ian"
  }
 },
 "Celestial Tower": {
  "routeId": "unova:celestial-tower",
  "trainers": {
   "3119": "npc:unova:celestial-tower:bryce",
   "3120": "npc:unova:celestial-tower:doreen",
   "3190": "npc:unova:celestial-tower:kara",
   "3264": "npc:unova:celestial-tower:kassandra",
   "3269": "npc:unova:celestial-tower:beckett"
  }
 },
 "Route 8": {
  "routeId": "unova:route-8",
  "trainers": {
   "3148": "npc:unova:route-8:fisherman-bruce",
   "3163": "npc:unova:route-8:parasol-lady-melita",
   "3164": "npc:unova:route-8:parasol-lady-lumi",
   "3184": "npc:unova:route-8:pok-mon-ranger-lewis",
   "3188": "npc:unova:route-8:pok-mon-ranger-annie"
  }
 },
 "Moor of Icirrus": {
  "routeId": "unova:moor-of-icirrus",
  "trainers": {
   "3582": "npc:unova:moor-of-icirrus:pokemon-ranger-chloris",
   "3583": "npc:unova:moor-of-icirrus:pokemon-ranger-harry",
   "3584": "npc:unova:moor-of-icirrus:fisherman-damon",
   "3585": "npc:unova:moor-of-icirrus:parasol-lady-mariah"
  }
 },
 "Route 9": {
  "routeId": "unova:route-9",
  "trainers": {
   "3134": "npc:unova:route-9:roughneck-chance",
   "3135": "npc:unova:route-9:roughneck-reese",
   "3157": "npc:unova:route-9:hooligans-jim-cas",
   "3180": "npc:unova:route-9:biker-phillip",
   "3181": "npc:unova:route-9:biker-zeke"
  }
 },
 "Shopping Mall": {
  "routeId": "unova:shopping-mall-nine",
  "trainers": {
   "3097": "npc:unova:shopping-mall-nine:waiter-bert",
   "3098": "npc:unova:shopping-mall-nine:waitress-flo",
   "3107": "npc:unova:shopping-mall-nine:lady-isabel",
   "3108": "npc:unova:shopping-mall-nine:rich-boy-manuel"
  }
 },
 "Challenger's Cave": {
  "routeId": "unova:challenger-s-cave",
  "trainers": {
   "3259": "npc:unova:challenger-s-cave:veteran-shaun",
   "3260": "npc:unova:challenger-s-cave:veteran-julia",
   "3261": "npc:unova:challenger-s-cave:ace-trainer-beverly",
   "3262": "npc:unova:challenger-s-cave:ace-trainer-terry",
   "3578": "npc:unova:challenger-s-cave:backpacker-toru"
  }
 },
 "Route 10": {
  "routeId": "unova:route-10",
  "trainers": {
   "3099": "npc:unova:route-10:cheyenne",
   "3103": "npc:unova:route-10:johan",
   "3109": "npc:unova:route-10:corey",
   "3158": "npc:unova:route-10:amy",
   "3178": "npc:unova:route-10:chester",
   "3179": "npc:unova:route-10:karla",
   "3193": "npc:unova:route-10:bret"
  }
 },
 "Route 11": {
  "routeId": "unova:route-11",
  "trainers": {
   "3437": "npc:unova:route-11:corin",
   "3440": "npc:unova:route-11:talon",
   "3453": "npc:unova:route-11:thalia",
   "3455": "npc:unova:route-11:crofton"
  }
 },
 "Route 12": {
  "routeId": "unova:route-12",
  "trainers": {
   "3427": "npc:unova:route-12:school-kid-jem",
   "3428": "npc:unova:route-12:school-kid-ann",
   "3448": "npc:unova:route-12:backers-fey-sue",
   "3451": "npc:unova:route-12:pok-mon-breeder-eustace",
   "3452": "npc:unova:route-12:pok-mon-breeder-ethel"
  }
 },
 "Route 13": {
  "routeId": "unova:route-13",
  "trainers": {
   "3414": "npc:unova:route-13:black-belt-benjamin",
   "3416": "npc:unova:route-13:artist-zach",
   "3425": "npc:unova:route-13:gentleman-yan",
   "3426": "npc:unova:route-13:socialite-marian",
   "3430": "npc:unova:route-13:youngster-astor",
   "3433": "npc:unova:route-13:fisherman-jones",
   "3434": "npc:unova:route-13:fisherman-mick",
   "3435": "npc:unova:route-13:fisherman-pete",
   "3436": "npc:unova:route-13:fisherman-vince",
   "3446": "npc:unova:route-13:parasol-lady-laura",
   "3449": "npc:unova:route-13:twins-emy-lin",
   "3457": "npc:unova:route-13:lass-fey"
  }
 },
 "Route 14": {
  "routeId": "unova:route-14",
  "trainers": {
   "3410": "npc:unova:route-14:ace-trainer-junko",
   "3411": "npc:unova:route-14:ace-trainer-kipp",
   "3415": "npc:unova:route-14:black-belt-jay",
   "3431": "npc:unova:route-14:fisherman-sid",
   "3458": "npc:unova:route-14:hiker-jebediah",
   "3577": "npc:unova:route-14:backpacker-vicki"
  }
 },
 "Abundant Shrine": {
  "routeId": "unova:abundant-shrine",
  "trainers": {
   "3574": "npc:unova:abundant-shrine:lass-maki-3",
   "3575": "npc:unova:abundant-shrine:youngster-wes-1",
   "3576": "npc:unova:abundant-shrine:youngster-lester-4",
   "3581": "npc:unova:abundant-shrine:lass-lurleen-2"
  }
 },
 "Route 15": {
  "routeId": "unova:route-15",
  "trainers": {
   "3429": "npc:unova:route-15:pok-fan-elliot",
   "3444": "npc:unova:route-15:battle-girl-susie",
   "3454": "npc:unova:route-15:pok-mon-ranger-shelly",
   "3456": "npc:unova:route-15:pok-mon-ranger-keith",
   "3459": "npc:unova:route-15:hiker-kit"
  }
 },
 "Route 16": {
  "routeId": "unova:route-16",
  "trainers": {
   "3408": "npc:unova:route-16:cyclist-hector",
   "3409": "npc:unova:route-16:cyclist-krissa",
   "3412": "npc:unova:route-16:policeman-daniel",
   "3438": "npc:unova:route-16:backpacker-lora",
   "3442": "npc:unova:route-16:backpacker-peter",
   "3443": "npc:unova:route-16:backpacker-stephen"
  }
 },
 "Route 18": {
  "routeId": "unova:route-18",
  "trainers": {
   "3439": "npc:unova:route-18:backpacker-kumiko",
   "3441": "npc:unova:route-18:backpacker-sam",
   "3445": "npc:unova:route-18:battle-girl-hillary",
   "3450": "npc:unova:route-18:veteran-ray",
   "3460": "npc:unova:route-18:hiker-jeremiah"
  }
 },
 "Route 17": {
  "routeId": "unova:route-17",
  "trainers": {
   "3389": "npc:unova:route-17:swimmer-wright",
   "3390": "npc:unova:route-17:swimmer-joyce",
   "3413": "npc:unova:route-17:swimmer-berke",
   "3432": "npc:unova:route-17:fisherman-lydon",
   "3447": "npc:unova:route-17:swimmer-caroline"
  }
 }
};
