'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

// Preserve both viewports for local/default runs; the map gate may distribute
// the independent viewport suites across its two existing jobs.
const requestedWidth=process.env.MAP_MARKER_WIDTH||'';
const widths=requestedWidth?[320,390].filter(w=>String(w)===requestedWidth):[320,390];
if(!widths.length)throw Error('MAP_MARKER_WIDTH must be 320 or 390');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.MAP_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  for(const width of widths){
   const page=await browser.newPage({viewport:{width,height:844}});
   try{
    const refs={region:'Unova',area:'Anville Town',requestedArea:'Anville Town',
     trainers:[{id:'selected',name:'Selected Trainer',team:[{species:'Lillipup',level:10}]}],
     npcs:[{id:'unrelated',name:'Unrelated town NPC',role:'Other town activity'}],
     gifts:[{id:'rare',name:'Rare Candy',location:'From the linked character'},{id:'unrelated',name:'Unrelated gift'}],
     shops:[{name:'Linked shop',floor:'3F',items:['Potion']},{name:'Unrelated shop',floor:'3F',items:['Town-wide stock']}],
     trades:[{id:'unrelated',name:'Unrelated trade'}],randomRewards:[{name:'Unrelated random reward'}],
     scriptLinks:{3097:'selected'},roleLinks:{
      'gift-marker':{kind:'gift',id:'rare',script:9,name:'Linked gift NPC'},
      'floor-only':{kind:'shop',floor:'3F',script:10,name:'Named floor only'},
      'shop-marker':{kind:'shop',floor:'3F',shopName:'Linked shop',script:10,name:'Linked shop'}
     }};
    const regional={...refs,region:'Kanto',area:'Route 3',requestedArea:'Route 3',collectibles:[
     {id:'max-ether',name:'Max Ether',kind:'item',location:'East clearing',requires:['Surf']},
     {id:'max-ether-west',name:'Max Ether',kind:'item',location:'West clearing'},
     {id:'tinymushroom',name:'TinyMushroom',kind:'hidden',location:'Tree stump'},
     {id:'other',name:'Unrelated collectible',kind:'hidden',location:'Other town activity'}
    ]};
    // Use the actual canonical reference bundle for every real case; Route 3 and Anville remain isolated synthetic tests.
    const readFirst=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
    await page.route('http://fixture.local/**',route=>{
     const url=new URL(route.request().url());
     if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
     if(url.pathname.includes('npc-references'))return route.fulfill({json:url.pathname.includes('/v122/')?(url.searchParams.get('area')==='Anville Town'?refs:readFirst(url.searchParams.get('area'))):(url.searchParams.get('region')==='Kanto'&&url.searchParams.get('area')==='Route 3'?regional:readFirst(url.searchParams.get('area'),url.searchParams.get('region')))});
     return route.abort();
    });
    await page.goto('http://fixture.local/');
    await page.addScriptTag({path:path.join(__dirname,'../v5-native-map-landmark-data.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-wiki-reference-data.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-wiki-resolver.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-story-reference-data.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-crossing-reference-data.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-npc-card.js')});
    await page.evaluate(()=>{globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json())});
    const card=page.getByRole('dialog',{name:'NPC card'});
    const open=(type,key,script)=>page.evaluate(marker=>testCard.open('Anville Town',marker),{type,key,script,label:'Native interactable · script 7'});
    const read=async pattern=>{
     await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
     const value=await card.innerText();
     assert.match(value,pattern);
     assert.doesNotMatch(value,/Other area references|Unrelated|Town-wide stock|Native record|script 7|Talk \/ show \/ receive|Trades \/ exchanges|Random rewards/i);
     const s=await card.boundingBox(); assert.ok(s.x>=0&&s.x+s.width<=width);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    };
    await open('interactable','418:interactable:1',7);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','trainer-marker',3097);
    await read(/Selected Trainer[\s\S]+Lillipup/);
    await open('actor','gift-marker',9);
    await read(/Linked gift NPC[\s\S]+Rare Candy/);
    // Original-coordinate item references use the PokeMMO name and exact canonical card.
    const pickupRegistry=require('../beta-map-content-links.cjs');
    const pickupRows=pickupRegistry.records.filter(r=>["385:actor:2","385:actor:3","335:actor:3","335:actor:4","335:actor:5","335:interactable:0","335:interactable:1","191:actor:6","355:actor:10","355:actor:16","113:interactable:7","154:actor:7","370:interactable:5","113:interactable:4","113:interactable:5"].includes(r.key));
    assert.equal(pickupRows.length,15);
    for(const r of pickupRows){
     const marker={type:r.type,key:r.key,script:r.script,...pickupRegistry.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await card.getByText('PokeMMO item reference matches the original map marker. Current tile placement is unverified.',{exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     assert.match(await card.innerText(),r.kind==='hidden'?/Hidden item/:/Visible pickup/);
     if(r.area==='Icirrus City')assert.match(await card.innerText(),r.id==='max'?/Winter source listing/:/winter/i);
     if(r.key==='370:interactable:5')assert.match(await card.innerText(),/western original hidden marker/);
     if(r.area==='Guidance Chamber')assert.match(await card.innerText(),/Guidance Chamber/);
     const box=await card.boundingBox();assert(box.x>=0&&box.x+box.width<=width);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    for(const [code,section,key,region] of [['IPKE','201','o0','Johto'],['IPKE','202','o2','Johto'],['IPKE','248','o3','Johto'],['CPUE','72','o2','Sinnoh'],['CPUE','216','o13','Sinnoh'],['CPUE','307','o7','Sinnoh'],['CPUE','310','o4','Sinnoh'],['BPEE','14_9','object5','Hoenn'],['BPEE','32_0','object0','Hoenn'],['BPEE','32_1','object7','Hoenn'],['BPEE','24_12','object28','Hoenn']]){
     const r=pickupRegistry.regionalActorRecords.find(q=>q.code===code&&q.section===section&&q.key===key);
     const marker={...pickupRegistry.regionalMarkerAnnotation(code,section,{...r,trainerId:r.originalTrainerId}),type:'regional',sectionId:section};
     await page.evaluate(region=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,region)},region);
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await card.getByText('Interaction reference matched to this native marker. Current placement and behavior are unverified.',{exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     const body=await card.innerText();assert.match(body,/individual PokeMMO trainer card, roster and exact current location have not been matched/);assert.doesNotMatch(body,/Listed reward|Other area references/);
     const box=await card.boundingBox();assert(box.x>=0&&box.x+box.width<=width);await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json())});
    // Newly linked source roles reuse existing original gift markers, not invented coordinates.
    for(const [id,region,item] of [['interaction:kanto:viridian-city:viridian-mart-clerk','Kanto',"Oak's Parcel"],['interaction:sinnoh:route-209:good-rod-fisherman','Sinnoh','Good Rod'],['interaction:kanto:water-labyrinth:togepi-egg-giver','Kanto','Togepi Egg']]){
     const r=pickupRegistry.regionalActorRecords.find(x=>x.giftNpcAliasId===id);assert.ok(r);
     const marker={...pickupRegistry.regionalMarkerAnnotation(r.code,r.section,r),type:'regional',sectionId:r.section};
     await page.evaluate(region=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,region)},region);
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await card.getByText('Interaction reference matched to this native marker. Current placement and behavior are unverified.',{exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     const ref=readFirst(r.area,region),g=ref.gifts.find(x=>x.name===item&&r.giftIds.includes(x.id));assert.ok(g);
     assert.equal(await card.getByRole('heading',{name:item+(g.quantity!=null?' × '+g.quantity:''),exact:true}).count(),1);
     assert.doesNotMatch(await card.innerText(),/Other area references|Town-wide stock/);
     const box=await card.boundingBox();assert(box.x>=0&&box.x+box.width<=width);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json())});
    // Actual source-linked Unova desk markers use their exact native metadata.
    const {records:unovaDeskRecords,markerAnnotation:unovaDeskAnnotation}=require('../beta-map-content-links.cjs');
    for(const [key,pattern] of [
     ['398:actor:1',/Pokémon Center nurse[\s\S]+Talk to the nurse to restore your party/],
     ['398:actor:5',/Poké Mart clerk[\s\S]+Source-listed shop reference[\s\S]+Poké Ball[\s\S]+Potion[\s\S]+Badges required: 3[\s\S]+Great Ball/],
     ['398:actor:0',/Poké Mart clerk \(original lower counter\)[\s\S]+Check the current PokeMMO inventory/],
     ['146:actor:1',/Poké Mart clerk[\s\S]+Source-listed shop reference[\s\S]+Poké Ball/]
    ]){
     const r=unovaDeskRecords.find(x=>x.key===key);
     const marker={type:'actor',key,script:r.script,...unovaDeskAnnotation(r.area,key,'actor',{kind:'actor',script:r.script,sprite:r.sprite,anchor:r.anchor})};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});await read(pattern);
    }
    for(const [key,pattern] of [
     ['391:actor:1',/Rival Bianca[\s\S]+Battle[\s\S]+Listed reward/],
     ['391:actor:0',/Rival Cheren[\s\S]+Battle[\s\S]+Listed reward/],
     ['278:actor:0',/N[\s\S]+Battle[\s\S]+story capture of Zekrom[\s\S]+Interaction/],
     ['140:actor:0',/Elite Four Shauntal[\s\S]+Battle[\s\S]+Listed reward/],
     ['18:actor:1',/Nacrene Gym guide[\s\S]+Fresh Water/],
     ['19:actor:0',/Gym Leader Lenora[\s\S]+Battle[\s\S]+Retaliate/],
     ['7:actor:1',/Gym Leader Cilan[\s\S]+Battle[\s\S]+Work Up/],
     ['16:actor:7',/Cheren \(Chesto Berry\)[\s\S]+Chesto Berry/],
     ['17:actor:10',/Museum fossil restorer[\s\S]+revive it/],
     ['267:actor:0',/Anthea \(party healer\)[\s\S]+heal your party/],
     ['267:actor:1',/Concordia[\s\S]+N’s childhood/],
     ['154:actor:12',/Nurse Shery[\s\S]+Battle[\s\S]+Return to Nurse Shery for healing/],
     ['196:actor:8',/Doctor Wayne[\s\S]+Battle[\s\S]+check his dialogue for party healing/],
     ['340:actor:4',/Nurse Sachiko[\s\S]+Check her dialogue after winning/],
     ['329:actor:14',/Elesa \(drawbridge scene\)[\s\S]+bridge-opening scene/],
     ['194:actor:1',/Clay \(entrance web\)[\s\S]+clears the web/],
     ['193:actor:3',/Cheren \(container scene\)[\s\S]+Defeat the required Plasma Grunts/],
     ['193:actor:0',/Team Plasma \(Cold Storage container\)[\s\S]+first story visit/],
     ['210:actor:9',/Team Plasma \(4F story encounter\)[\s\S]+first group/],
     ['212:actor:0',/Team Plasma \(6F story encounter\)[\s\S]+upper group/],
     ['161:actor:0',/Team Plasma \(B1F story encounter\)[\s\S]+story return/],
     ['162:actor:1',/Team Plasma \(B2F story encounter\)[\s\S]+southern quicksand/],
     ['163:actor:2',/Team Plasma \(B3F story encounter\)[\s\S]+B4F/],
     ['164:actor:1',/Team Plasma \(B4F story encounter\)[\s\S]+Ghetsis scene/],
     ['165:actor:0',/Ghetsis \(Relic Castle story scene\)[\s\S]+not the later Ryoku quest/],
     ['317:actor:0',/Potion giver \(girl in grass\)[\s\S]+Potion[\s\S]+second grass patch/],
     ['345:actor:12',/Parasol Lady \(weather rocks\)[\s\S]+weather-boosting rocks/],
     ['106:actor:0',/Move lover \(daily Heart Scale\)[\s\S]+Heart Scale[\s\S]+requested TM move/],
     ['343:actor:0',/Hiker \(Emolga trade\)[\s\S]+Offer Boldore to the Hiker for Emolga/],
     ['21:actor:0',/Dye[\s\S]+walkthroughs disagree/],
     ['382:actor:0',/Trailer trader[\s\S]+Klang for Ditto[\s\S]+Rotom/],
     ['388:actor:0',/Ranger \(Larvesta Egg\)[\s\S]+speak to the Ranger inside for the Larvesta Egg/],
     ['388:actor:2',/Ace Trainer \(party healing\)[\s\S]+party healer/],
     ['109:actor:2',/Hidden Power checker[\s\S]+Show your Pokémon to check its Hidden Power type/],
     ['330:actor:0',/Maid \(gourmet buyer\)[\s\S]+She buys items/],
     ['336:actor:1',/Child in the healing house[\s\S]+Shiny Stone/],
     ['392:actor:0',/Bianca's father[\s\S]+Early journey discussion/],
     ['396:actor:3',/Cedric Juniper[\s\S]+National Pokédex/],
     ['107:actor:7',/Cedric Juniper[\s\S]+Skyla[\s\S]+Celestial Tower/],
     ['195:actor:1',/Professor Juniper[\s\S]+small Lucky Egg/],
     ['155:actor:4',/Lenora[\s\S]+Return the Dragon Skull[\s\S]+Moon Stone/],
     ['90:actor:2',/Professor Juniper[\s\S]+Ultra Balls/],
     ['404:actor:1',/Upstairs NPC[\s\S]+Poké Ball/],
     ['327:actor:0',/Route 4 house healer[\s\S]+heal your Pokémon/],
     ['336:actor:2',/Healer in the Route 6 house[\s\S]+heal your party/],
     ['326:actor:8',/Worker \(Insect Badge gate\)[\s\S]+Insect Badge from Burgh/],
     ['198:actor:3',/Worker \(entry gate\)[\s\S]+Jet Badge required/],
     ['202:actor:9',/Worker \(fossil gift\)[\s\S]+daily reset/],
     ['200:actor:4',/Clay \(mountain entrance dialogue\)[\s\S]+brief conversation with Clay/],
     ['413:actor:7',/Prism Scale giver[\s\S]+Prism Scale/],
     ['414:actor:0',/Relic item buyer[\s\S]+listed as a buyer/],
     ['124:actor:1',/Linebacker[\s\S]+Float Stone/],
     ['124:actor:2',/Woman in Drayden’s house[\s\S]+Ring Target/],
     ['228:actor:0',/Cheren \(post-story battle\)[\s\S]+Current cooldown/],
     ['92:actor:2',/East gate Macho Brace giver[\s\S]+Macho Brace/],
     ['62:actor:10',/Day-Care Man \(Bicycle\)[\s\S]+arrival reward/],
     ['101:actor:0',/NPC \(Shell Bell\)[\s\S]+more than 50 Pokémon/],
     ['101:actor:1',/Basculin trader[\s\S]+Minccino[\s\S]+red-striped Basculin/],
     ['102:actor:0',/Move Tutor[\s\S]+later Move Master guide/],
     ['118:actor:0',/Former Team Rocket member’s wife[\s\S]+winter/],
     ['377:actor:0',/Harvesting Tool seller[\s\S]+extract seeds from berries/],
     ['110:actor:1',/Youngster \(Aerial Ace hint\)[\s\S]+south end of the runway/],
     ['258:actor:0',/Fisherman \(Dive Balls\)[\s\S]+two Dive Balls/],
     ['56:actor:7',/Iris[\s\S]+Yache Berry/],
     ['43:actor:2',/Studio NPC \(berry choice\)[\s\S]+requested Pokémon type/],
     ['412:actor:0',/Draco[\s\S]+Buizel[\s\S]+repeat chain/],
     ['414:actor:1',/Draco[\s\S]+Buizel[\s\S]+repeat chain/],
     ['30:actor:0',/Dancer Mickey[\s\S]+Pansage[\s\S]+Amulet Coin/],
     ['35:actor:3',/Dancer Edmond[\s\S]+Panpour/],
     ['37:actor:1',/Dancer Raymond[\s\S]+Pansear/],
     ['11:actor:1',/NPC in southeastern building[\s\S]+Great Ball/],
     ['105:actor:2',/Market NPC \(Expert Belt\)[\s\S]+level 30[\s\S]+Expert Belt/],
     ['105:actor:1',/Moomoo Milk vendor[\s\S]+Buy Moomoo Milk/],
     ['254:actor:6',/Ghetsis and the Shadow Triad[\s\S]+dialogue scene, not a fight/],
     ['254:actor:7',/Ghetsis and the Shadow Triad[\s\S]+dialogue scene, not a fight/],
     ['264:actor:0',/Six Sages \(entrance scene\)[\s\S]+The Gym Leaders confront the Six Sages[\s\S]+do not need to battle the Sages/],
     ['270:actor:0',/Team Plasma scientist \(PC room\)[\s\S]+third-floor PC to change your party/],
     ['270:actor:1',/Team Plasma scientist \(PC room\)[\s\S]+third-floor PC to change your party/],
     ['321:actor:4',/Child \(Heal Ball gift\)[\s\S]+Finish the Wellspring Cave rescue/],
     ['263:actor:0',/Shadow Triad \(three Orbs\)[\s\S]+Adamant Orb[\s\S]+Lustrous Orb[\s\S]+Griseous Orb/],
     ['263:actor:1',/Shadow Triad \(three Orbs\)[\s\S]+Adamant Orb[\s\S]+Lustrous Orb[\s\S]+Griseous Orb/],
     ['263:actor:2',/Shadow Triad \(three Orbs\)[\s\S]+Adamant Orb[\s\S]+Lustrous Orb[\s\S]+Griseous Orb/],
     ['144:actor:0',/N \(first-clear castle handoff\)[\s\S]+first story clear leads to N’s Castle, not an Alder battle/],
     ['146:actor:0',/Team Plasma Grunt \(return to N’s Castle\)[\s\S]+lost the Zekrom battle/],
     ['61:actor:4',/Schoolgirl[\s\S]+Attract/],
     ['38:actor:4',/Burgh[\s\S]+Munna rescue/],
     ['329:actor:10',/Cheren[\s\S]+Route 5[\s\S]+battle/],
     ['329:actor:17',/Cheren[\s\S]+Victory Road/],
     ['96:actor:12',/Clay[\s\S]+Cold Storage/],
     ['46:actor:0',/(?=[\s\S]*Janitor Geoff)(?=[\s\S]*Trubbish)(?=[\s\S]*Exp\. Share)/],
     ['191:actor:7',/Worker[\s\S]+Rocky Helmet/],
     ['321:actor:22',/Cheren[\s\S]+Wellspring Cave entrance[\s\S]+not another rival battle/],
     ['62:actor:11',/Bianca[\s\S]+Musical Theater[\s\S]+not a new battle or gift/],
     ['62:actor:12',/Bianca’s father[\s\S]+Elesa intervenes/],
     ['38:actor:3',/Bianca[\s\S]+Prime Pier[\s\S]+Munna rescue/],
     ['417:actor:0',/Champion Cynthia[\s\S]+initial versus rematch stage is unverified[\s\S]+Garchomp[\s\S]+18-hour cooldown/],
     ['411:actor:6',/Sunday night berry giver[\s\S]+random berry/],
     ['107:actor:8',/TM - Aerial Ace[\s\S]+Visible pickup[\s\S]+after defeating Skyla/],
     ['407:actor:7',/Gracidea giver[\s\S]+does not by itself unlock Sky Forme/],
     ['322:actor:0',/Nursery healer[\s\S]+heal your Pokémon/],
     ['332:actor:2',/Season Research Lab scientist[\s\S]+Leaf Stone or a Moon Stone/],
     ['344:actor:3',/Healer in the Route 7 house[\s\S]+heal your Pokémon/],
     ['35:actor:2',/Narrow Street Flash giver[\s\S]+man near the dumpster/],
     ['53:actor:1',/Café Sonata manager[\s\S]+Lemonade/],
     ['41:actor:9',/Man in black[\s\S]+50 Master Ball/],
     ['20:actor:7',/original lower counter[\s\S]+Heal Balls and Net Balls[\s\S]+not independently confirmed as the current clerk/],
     ['122:actor:5',/original lower counter[\s\S]+Dusk Balls, Quick Balls and Timer Balls/],
     ['413:actor:5',/original lower counter[\s\S]+Dive Balls, Quick Balls and Timer Balls/],
     ['109:actor:7',/original lower counter[\s\S]+Sunny Day and Rain Dance/],
     ['146:actor:3',/original lower counter[\s\S]+Luxury Balls and Repeat Balls/]



    ]){
     const r=unovaDeskRecords.find(x=>x.key===key);
     const marker={type:'actor',key,script:r.script,...unovaDeskAnnotation(r.area,key,'actor',{kind:'actor',script:r.script,sprite:r.sprite,anchor:r.anchor})};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});await read(pattern);
    }
    for(const [key,pattern] of [
     ['125:actor:2',/Ace Trainer Lou[\s\S]+Battle House 1F/],
     ['126:actor:1',/Ace Trainer Eileen[\s\S]+Battle House 2F/],
     ['96:actor:28',/Motorcyclist Charles[\s\S]+Original patrol reference/],
     ['337:actor:14',/Ace Trainer Elmer[\s\S]+One physical marker/],
     ['337:actor:15',/Ace Trainer Elmer[\s\S]+One physical marker/],
     ['321:actor:1',/Preschooler Kumi & Amy[\s\S]+Twins Kumi & Amy/],
     ['321:actor:2',/Preschooler Kumi & Amy[\s\S]+Twins Kumi & Amy/],
     ['62:actor:8',/Team Plasma \(Day-Care rescue\)[\s\S]+one story rescue/],
     ['62:actor:9',/Team Plasma \(Day-Care rescue\)[\s\S]+one story rescue/],
     ['198:actor:2',/Rival Cheren[\s\S]+Twist Mountain/],
     ['134:actor:1',/Destiny Knot giver[\s\S]+Destiny Knot/],
     ['99:actor:3',/Pokémon Center Repeat Ball giver[\s\S]+Repeat Ball/],
     ['16:actor:13',/Lenora \(story stone\)[\s\S]+Dark Stone/]
    ]){
     const r=unovaDeskRecords.find(x=>x.key===key);
     const marker={type:r.type,key,script:r.script,sprite:r.sprite,...unovaDeskAnnotation(r.area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});await read(pattern);
    }
    for(const r of unovaDeskRecords.filter(r=>r.referenceObjectGroup)){
     const marker={type:r.type,key:r.key,script:r.script,...unovaDeskAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,anchor:r.anchor})};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await read(r.kind==='gift'?/Challenge Rock[\s\S]+Hard Stone[\s\S]+Fighting-type/:/Moss Rock[\s\S]+Leafeon/);
     await page.evaluate(({area,marker})=>testCard.open(area,{...marker,referenceCandidate:false}),{area:r.area,marker});
     await read(/What happens here hasn’t been verified yet/);
    }
    await open('actor','gift-marker',8);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','floor-only',10);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','shop-marker',10);
    await read(/Linked shop[\s\S]+Potion/);
    await page.evaluate(()=>testCard.open('Nuvema Town',{type:'actor',key:'390:actor:0',referenceCandidate:true,referenceKind:'gift',script:2}));
    let value=await card.innerText();assert.match(value,/Mom[\s\S]+Xtransceiver/);assert.doesNotMatch(value,/Town Map|Professor Juniper|Super Rod/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Nuvema Town',{type:'actor',key:'389:actor:5',referenceCandidate:true,referenceKind:'gift',referenceMapOnly:true,script:2000}));
    value=await card.innerText();assert.match(value,/Mom \(Town Map scene\)[\s\S]+Town Map/);assert.doesNotMatch(value,/Xtransceiver|Super Rod/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Nuvema Town',{type:'actor',key:'396:actor:0',referenceCandidate:true,referenceKind:'interaction',script:2}));
    value=await card.innerText();assert.match(value,/Professor Juniper[\s\S]+Pokédex[\s\S]+False Swipe/);assert.doesNotMatch(value,/Town Map|Super Rod|National Pokédex/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Route 1',{type:'actor',key:'317:actor:2',referenceCandidate:true,referenceKind:'gift',script:1}));
    value=await card.innerText();assert.match(value,/Professor Juniper[\s\S]+Poké Ball/);assert.doesNotMatch(value,/Potion|Max Ether|TinyMushroom/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Route 1',{type:'interactable',key:'317:interactable:4',script:8123,nativeItemName:'TinyMushroom',role:'Hidden item interaction',referenceCandidate:true,referenceKind:'hidden',itemRefId:'south-tinymushroom'}));
    value=await card.innerText();assert.match(value,/TinyMushroom[\s\S]+Hidden item[\s\S]+Surf/);assert.doesNotMatch(value,/Max Ether|Pearl|Potion/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Route 1',{type:'actor',key:'317:actor:8',script:7273,nativeItemName:'Max Ether',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'west-max-ether'}));
    value=await card.innerText();assert.match(value,/Max Ether[\s\S]+Visible pickup[\s\S]+Surf/);assert.doesNotMatch(value,/TinyMushroom|Pearl|Potion/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>testCard.open('Accumula Town',{type:'actor',key:'398:actor:2',referenceCandidate:true,referenceKind:'interaction',script:9}));
    value=await card.innerText();assert.match(value,/Professor Juniper/);assert.doesNotMatch(value,/Poké Ball|Upstairs/);await card.getByRole('button',{name:'Close NPC card'}).click();
    // Explicit native identity disambiguates two same-name items in the same area,
    // and a generic gate name cannot link to the Hiker on a different bridge.
    await page.evaluate(()=>testCard.open('Route 2',{type:'actor',key:'319:actor:9',script:7268,nativeItemName:'Potion',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'west-potion'}));
    await read(/Potion[\s\S]+West grass path/);
    await page.evaluate(()=>testCard.open('Wellspring Cave',{type:'actor',key:'325:actor:0',script:7147,nativeItemName:'TM - Focus Blast',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'tm-focus-blast',referenceFloor:'B1F'}));
    await read(/Focus Blast[\s\S]+B1F[\s\S]+Surf/);
    await page.evaluate(()=>testCard.open('Bridge Gate',{type:'actor',key:'251:actor:1',script:3,referenceCandidate:true,referenceKind:'interaction',referenceArea:'Skyarrow Bridge'}));
    await read(/Hiker[\s\S]+Quick Claw/);
    await page.evaluate(()=>testCard.open('Bridge Gate',{type:'actor',key:'252:actor:1',script:3,referenceCandidate:true,referenceKind:'interaction',referenceArea:'Skyarrow Bridge'}));
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>testCard.open('Castelia City',{type:'actor',key:'45:actor:7',script:7108,nativeItemName:'Revive',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'revive',referenceFloor:'47F'}));
    await read(/Revive[\s\S]+47F/);
    await page.evaluate(()=>testCard.open('Castelia City',{type:'actor',key:'45:actor:7',script:7108,nativeItemName:'Revive',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'revive',referenceFloor:'47F',section:'55F'}));
    await read(/No exact PokeMMO item reference/);
    await page.evaluate(()=>testCard.open('Castelia City',{type:'actor',key:'40:actor:1',script:5,referenceCandidate:true,referenceKind:'interaction'}));
    await read(/Evolution stone scientist[\s\S]+Choose one[\s\S]+Leaf Stone[\s\S]+Fire Stone[\s\S]+Water Stone/);
    await page.evaluate(()=>testCard.open('Cold Storage',{type:'interactable',key:'191:interactable:1',script:8169,nativeItemName:'Super Potion',role:'Hidden item interaction',referenceCandidate:true,referenceKind:'hidden',itemRefId:'super-out'}));
    await read(/Super Potion[\s\S]+Hidden item[\s\S]+Exterior/);
    await page.evaluate(()=>testCard.open('Cold Storage',{type:'actor',key:'192:actor:4',script:7004,nativeItemName:'Super Potion',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'super-in'}));
    await read(/Super Potion[\s\S]+Visible pickup[\s\S]+Storage Building/);
    await page.evaluate(()=>testCard.open('Driftveil City',{type:'actor',key:'96:actor:27',script:7083,nativeItemName:'Water Stone',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'water'}));
    await read(/Water Stone[\s\S]+Surf/);
    await page.evaluate(()=>testCard.open('Icirrus City',{type:'actor',key:'113:actor:15',script:7158,nativeItemName:'Rare Candy',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'rare'}));
    await read(/Rare Candy[\s\S]+Winter source listing/);
    await page.evaluate(()=>testCard.open("N's Castle",{type:'actor',key:'268:actor:2',script:7232,nativeItemName:'Hyper Potion',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'hyper-potion-2f',referenceFloor:'2F'}));
    await read(/Hyper Potion[\s\S]+2F/);
    await page.evaluate(()=>testCard.open("N's Castle",{type:'actor',key:'268:actor:2',script:7232,nativeItemName:'Hyper Potion',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'hyper-potion-2f',referenceFloor:'2F',section:'4F'}));
    await read(/No exact PokeMMO item reference/);
    await page.evaluate(()=>testCard.open("N's Castle",{type:'actor',key:'272:actor:3',script:4,referenceCandidate:true,referenceKind:'interaction'}));
    await read(/Team Plasma Grunt[\s\S]+Ultra Ball/);
    await page.evaluate(()=>testCard.open("N's Castle",{type:'actor',key:'272:actor:2',script:3,referenceCandidate:true,referenceKind:'interaction'}));
    await read(/Team Plasma Grunt[\s\S]+return you to the Pokémon League/);
    await page.evaluate(()=>testCard.open('Giant Chasm',{type:'actor',key:'232:actor:0',script:7162,nativeItemName:'Revive',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'forest-revive-3'}));
    await read(/Revive[\s\S]+North wall/);
    await page.evaluate(()=>testCard.open('Giant Chasm',{type:'actor',key:'232:actor:7',script:7169,nativeItemName:'Revive',role:'Item pickup',referenceCandidate:true,referenceKind:'item',itemRefId:'forest-revive-7'}));
    await read(/Revive[\s\S]+SE corner/);
    await page.evaluate(()=>testCard.open("Challenger's Cave",{type:'interactable',key:'354:interactable:3',script:8131,nativeItemName:'Max Ether',role:'Hidden item interaction',referenceCandidate:true,referenceKind:'hidden',itemRefId:'max-ether',referenceFloor:'B2F'}));
    await read(/Max Ether[\s\S]+B2F/);
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,'Kanto')});
    const forestPickups=pickupRegistry.regionalRecords.filter(r=>r.code==='BPRE'&&r.area==='Viridian Forest'&&r.originalItemSource?.startsWith('https://theroutepedia.com/'));
    assert.equal(forestPickups.length,2);
    for(const r of forestPickups){
     const marker=pickupRegistry.regionalMarkerAnnotation(r.code,r.section,{...r,nativeItemName:r.originalName});
     await page.evaluate(m=>testCard.open('Viridian Forest',m),marker);
     const popup=page.getByRole('dialog',{name:'NPC card'}).filter({hasText:r.name});
     await popup.getByText('PokeMMO item reference matches the original map marker. Current tile placement is unverified.',{exact:true}).waitFor();
     assert.equal(await popup.getByRole('heading',{name:r.name,exact:true}).count(),1);
     await popup.getByRole('button',{name:'Close NPC card'}).click();
    }

    for(const [region,code,area,section,key,id] of [
     ['Kanto','BPRE','Safari Zone','1_66','object2','super-potion-9'],
     ['Kanto','BPRE','Mt. Ember','1_102','object0','ruby-6'],
     ['Hoenn','BPEE','Mirage Tower','24_97','object0','4f-root-fossil'],
     ['Hoenn','BPEE','Mirage Tower','24_97','object1','4f-claw-fossil'],
     ['Hoenn','BPEE','New Mauville','24_53','object0','repel-switch-puzzle-room-north-of-entrance'],
     ['Johto','IPKE','Goldenrod Tunnel','202','o4','tm-earth-power-warehouse']
    ]){
     await page.evaluate(region=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,region)},region);
     const r=pickupRegistry.regionalRecords.find(x=>x.code===code&&x.section===section&&x.key===key&&x.id===id);
     const marker=pickupRegistry.regionalMarkerAnnotation(code,section,{...r,nativeItemName:r.originalName});
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area,marker});
     await card.getByText('PokeMMO item reference matches the original map marker. Current tile placement is unverified.',{exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     if(area==='Mirage Tower')assert.match(await card.innerText(),/Choosing this pickup excludes the other alternatives/);
     if(area==='Mt. Ember')assert.match(await card.innerText(),/Strength/);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,'Kanto')});
    const digActor=pickupRegistry.regionalActorRecords.find(r=>r.trainerId==='npc:kanto:cerulean-city:team-rocket-grunt');
    await page.evaluate(m=>testCard.open('Cerulean City',m),{...pickupRegistry.regionalMarkerAnnotation('BPRE','3_3',digActor),type:'regional',sectionId:'3_3'});
    await read(/Team Rocket Grunt[\s\S]+TM - Dig as the post-battle reward[\s\S]+Battle[\s\S]+TM - Dig[\s\S]+Reward after defeating the Team Rocket Grunt/);
    await page.evaluate(()=>testCard.open('Route 3',{type:'regional',label:'Native object',section:'Route 3'}));
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>testCard.open('Route 3',{type:'regional',nativeTrainerName:'Selected Trainer',section:'Route 3'}));
    await read(/Selected Trainer[\s\S]+Lillipup/);
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,'Johto')});
    for(const id of [
     'npc:johto:route-30:joey','npc:johto:route-45:hiker-parry',
     'npc:johto:route-45:black-belt-kenji','npc:johto:route-46:picnicker-erin'
    ]){
     const r=pickupRegistry.regionalActorRecords.find(x=>x.trainerId===id);assert(r);
     const marker={...pickupRegistry.regionalMarkerAnnotation('IPKE',r.section,r),type:'regional',sectionId:r.section};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await card.getByRole('heading',{name:'Battle',exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     assert.equal(await card.getByRole('heading',{name:'Reported rematch reward',exact:true}).count(),0);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    const hiddenUltra=pickupRegistry.regionalRecords.find(x=>x.code==='IPKE'&&x.section==='250'&&x.key==='b3');assert(hiddenUltra);
    const hiddenMarker=pickupRegistry.regionalMarkerAnnotation('IPKE','250',hiddenUltra);
    await page.evaluate(marker=>testCard.open('Mt. Mortar',marker),hiddenMarker);
    await card.getByRole('heading',{name:'Ultra Ball',exact:true}).waitFor();
    assert.match(await card.innerText(),/Hidden[\s\S]+Rock Climb/);
    await card.getByRole('button',{name:'Close NPC card'}).click();
    for(const [section,key,area,expected] of [
     ['101','o0','Route 35',/Spearow holding Grass Mail[\s\S]+not a separate direct gift[\s\S]+HP Up/],
     ['35','o2','Route 31',/delivered Pokémon may be surrendered[\s\S]+do not use a valued party member/]
    ]){
     const r=pickupRegistry.regionalActorRecords.find(x=>x.code==='IPKE'&&x.section===section&&x.key===key);assert(r);
     const marker={...pickupRegistry.regionalMarkerAnnotation('IPKE',section,r),type:'regional',sectionId:section};
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area,marker});
     await card.getByText('Interaction reference matched to this native marker. Current placement and behavior are unverified.',{exact:true}).waitFor();
     assert.match(await card.innerText(),expected);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,'Sinnoh')});
    const defogR=pickupRegistry.regionalRecords.find(x=>x.code==='CPUE'&&x.section==='240'&&x.id==='hm-defog');
    const defogM=pickupRegistry.regionalMarkerAnnotation('CPUE','240',defogR);
    await page.evaluate(m=>testCard.open('Solaceon Ruins',m),defogM);
    await card.getByRole('heading',{name:'HM - Defog',exact:true}).waitFor();
    assert.equal(await card.getByRole('link',{name:'Gameplay reference',exact:true}).getAttribute('href'),'https://www.youtube.com/watch?v=vIynwLNIUoo&t=212s');
    await card.getByRole('button',{name:'Close NPC card'}).click();
    const shardR=pickupRegistry.regionalActorRecords.find(x=>x.code==='CPUE'&&x.section==='229'&&x.key==='o0');
    const shardM={...pickupRegistry.regionalMarkerAnnotation('CPUE','229',shardR),type:'regional',sectionId:'229'};
    await page.evaluate(m=>testCard.open('Solaceon Ruins',m),shardM);
    await card.getByRole('heading',{name:'Green Shard × 1',exact:true}).waitFor();
    assert.equal(await card.getByRole('link',{name:'Gameplay reference',exact:true}).getAttribute('href'),'https://www.youtube.com/watch?v=vIynwLNIUoo&t=304s');
    await card.getByRole('button',{name:'Close NPC card'}).click();
    const recheckedSinnoh=[["345","o7","sea-incense"],["345","o9","parlyz"],["353","b0","candy"],["353","b2","ne-ball"],["367","o12","rose-incense"],["253","o2","tm-round"],["253","o3","tm-tail-slap"],["373","b4","pearl-south"],["373","o26","roar"],["336","o3","dream-eater"],["284","o0","tm-dragonbreath"],["212","b2","4f-1-max-revive-7"],["212","b5","4f-1-stardust-3"],["307","o9","protein"],["307","o8","max-elixir"],["307","o1","tm-quash"],["310","o2","tm-muddy-water"],["310","o5","galactic-key"]];
    for(const [section,key,id] of recheckedSinnoh){
     const r=pickupRegistry.regionalRecords.find(x=>x.code==='CPUE'&&x.section===section&&x.key===key&&x.id===id);assert(r);
     const marker=pickupRegistry.regionalMarkerAnnotation(r.code,r.section,{type:r.type,key,role:r.role,script:r.script,x:r.x,z:r.z,graphics:r.graphics});
     await page.evaluate(({area,marker})=>testCard.open(area,marker),{area:r.area,marker});
     await card.getByText('PokeMMO item reference matches the original map marker. Current tile placement is unverified.',{exact:true}).waitFor();
     assert.equal(await card.getByRole('heading',{name:r.name,exact:true}).count(),1);
     assert.match(await card.innerText(),r.kind==='hidden'?/Hidden item/:/Visible pickup/);
     const item=readFirst(r.area,'Sinnoh').collectibles.find(x=>x.id===id);
     if(item.requires?.length)for(const req of item.requires)assert.match(await card.innerText(),new RegExp(req));
     await card.getByRole('button',{name:'Close NPC card'}).click();
    }
    await page.evaluate(()=>testCard.open('Route 205',{type:'regional',key:'o14',sectionId:'347',role:'Berry interaction',script:2800,section:'Route 205'}));
    await read(/Berry interaction[\s\S]+Exact current plot, crop and accessibility are unverified[\s\S]+plant in empty soil[\s\S]+Farming tracker/);
    await page.evaluate(()=>testCard.open('Route 205',{type:'regional',key:'o14',sectionId:'347',role:'Berry interaction',script:2801,section:'Route 205'}));
    await read(/What happens here hasn’t been verified yet/);
    // Exercise actual map-marker rendering and click entry points, not a card-only shortcut.
    await page.evaluate(()=>document.querySelector('main').replaceChildren());
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-request.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-guide-arrival-references.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-incremental-map-viewer.js')});
    await page.evaluate(()=>{
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'1':'Route 3'},groups:{'Route 3':['1']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'BPRE',sectionId:'1',payload:{sectionId:'1',region:'BPRE',section:{bounds:[0,0,10,10],cells:[],markers:[
       {type:'object',key:'visible',x:2,z:2,role:'Item pickup',nativeItemName:'Max Ether',referenceCandidate:true,referenceKind:'item',itemRefId:'max-ether',referenceArea:'Route 3',referenceSource:'https://example.com/reference',referenceEvidence:'Exact marker review'},
       {type:'background',key:'hidden',x:4,z:4,role:'Hidden item interaction',nativeItemName:'Tiny Mushroom'},
       {type:'background',key:'unknown',x:6,z:6,role:'Hidden item interaction'}
      ]},images:{}}});
     });
     window.itemView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return itemView.open('1');
    });
    await page.getByRole('heading',{name:'Route 3 · 1'}).waitFor();
    assert.equal(await page.locator('[data-map-item-kind=item]').count(),1);
    assert.equal(await page.locator('[data-map-item-kind=hidden]').count(),2);
    await page.getByRole('button',{name:'Inspect Max Ether',exact:true}).click();
    await read(/Max Ether[\s\S]+Visible pickup[\s\S]+East clearing[\s\S]+Surf[\s\S]+Exact marker review/);
    await page.getByRole('button',{name:'Inspect Tiny Mushroom',exact:true}).click();
    await read(/TinyMushroom[\s\S]+Hidden item[\s\S]+Tree stump/);
    await page.getByRole('button',{name:'Inspect Hidden item interaction',exact:true}).click();
    await read(/Hidden item[\s\S]+No exact PokeMMO item reference/);
    await page.evaluate(()=>itemView.dispose());
    // Named room labels may differ from the canonical city. The server's
    // exact section+script identity preserves the NPC's own gift only.
    const {regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
    const bike=regionalMarkerAnnotation('IPKE','182',{type:'object',key:'o0',x:8,z:6,script:1,graphics:328,role:'Native object — role unverified'});
    await page.evaluate(bike=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'182':'Bike Shop'},groups:{'Goldenrod City':[182]},unit:32};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'IPKE',sectionId:'182',payload:{sectionId:'182',region:'IPKE',section:{bounds:[0,0,1,1],cells:[],markers:[bike,{...bike,key:'o1',x:10,referenceCandidate:false,referenceLabel:'Other NPC'}]},images:{}}});
     });
     window.bikeView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return bikeView.open('182');
    },bike);
    await page.getByRole('heading',{name:'Bike Shop · 182'}).waitFor();
    assert.equal(await page.getByRole('button',{name:/PokeMMO area references/}).count(),0);
    await page.getByRole('button',{name:'Inspect Bike Shop owner',exact:true}).click();
    await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
    value=await card.innerText();assert.match(value,/Bike Shop owner[\s\S]+Bicycle/);assert.doesNotMatch(value,/Coin Case|Fashion Case|SquirtBottle|Gracidea|Radio Card/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.getByRole('button',{name:'Inspect Other NPC',exact:true}).click();
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>bikeView.dispose());
    // Move services belong to the actual center area, not a bike shop room.
    await page.evaluate(()=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'76':'Goldenrod City'},groups:{'Goldenrod City':[76]},unit:32};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'IPKE',sectionId:'76',payload:{sectionId:'76',region:'IPKE',section:{bounds:[0,0,1,1],cells:[],markers:[]},images:{}}});
     });
     window.goldenView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return goldenView.open('76');
    });
    await page.getByRole('heading',{name:'Goldenrod City · 76'}).waitFor();
    await page.locator('summary').filter({hasText:'PokeMMO references'}).click();
    await page.getByRole('button',{name:/PokeMMO area references/}).click();
    const johtoServices=page.getByRole('dialog',{name:'PokeMMO area references'});
    await johtoServices.waitFor();
    assert.match(await johtoServices.innerText(),/Move Maniac[\s\S]+separate Johto shard master is not established/);
    assert.doesNotMatch(await johtoServices.innerText(),/Regional Move Master:/);
    await johtoServices.getByRole('button',{name:'Close',exact:true}).click();
    await page.evaluate(()=>goldenView.dispose());
    // A reviewed replacement must identify the original marker exactly.
    // A second ball with the same original-game name remains unlinked.
    const original={type:'object',key:'object5',x:19,z:2,script:'unresolved',graphics:59,role:'Item ball appearance',nativeItemName:'Max Revive'};
    const corrected=regionalMarkerAnnotation('BPEE','0_0',original),wrong=regionalMarkerAnnotation('BPEE','0_0',{...original,key:'object99',x:17});
    await page.evaluate(({corrected,wrong})=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'0_0':'Petalburg City'},groups:{'Petalburg City':['0_0']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'BPEE',sectionId:'0_0',payload:{sectionId:'0_0',region:'BPEE',section:{bounds:[0,0,30,30],cells:[],markers:[corrected,wrong]},images:{}}});
     });
     window.petalView=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return petalView.open('0_0');
    },{corrected,wrong});
    await page.getByRole('heading',{name:'Petalburg City · 0_0'}).waitFor();
    await page.locator('summary').filter({hasText:'PokeMMO references'}).click();
    await page.getByRole('button',{name:/PokeMMO area references/}).click();
    const hoennServices=page.getByRole('dialog',{name:'PokeMMO area references'});
    await hoennServices.waitFor();
    assert.match(await hoennServices.innerText(),/Move Maniac[\s\S]+Regional Move Master[\s\S]+Exact NPC position is not verified/);
    await hoennServices.getByRole('button',{name:'Close',exact:true}).click();
    await page.getByRole('button',{name:'Inspect Revive',exact:true}).click();
    await read(/Revive[\s\S]+Visible pickup[\s\S]+North side of northeastern pond/);
    await page.getByRole('button',{name:'Inspect Max Revive',exact:true}).click();
    await read(/Max Revive[\s\S]+No exact PokeMMO item reference/);
    await page.evaluate(()=>petalView.dispose());
    // Real source-listed Route 40 visible and hidden pickups occupy the
    // same native tile. A map tap must let the player choose either card.
    const shared=[regionalMarkerAnnotation('IPKE','94',{key:'b1',type:'background',x:252,z:300,script:8024,role:'Hidden item interaction'}),regionalMarkerAnnotation('IPKE','94',{key:'o6',type:'object',x:252,z:300,script:7091,graphics:87,role:'Visible item interaction'})];
    await page.evaluate(shared=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'94':'Route 40'},groups:{'Route 40':[94]},unit:32};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'IPKE',sectionId:'94',payload:{sectionId:'94',region:'IPKE',section:{bounds:[7,9,9,10],cells:[],markers:shared},images:{}}});
     });
     window.sharedView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return sharedView.open('94');
    },shared);
    await page.getByRole('heading',{name:'Route 40 · 94'}).waitFor();
    const sharedTile=page.getByRole('button',{name:'Inspect TM - Razor Shell',exact:true});
    await sharedTile.click();
    await card.getByRole('heading',{name:'Items at this tile'}).waitFor();
    await card.getByRole('button',{name:'Hidden item · Hyper Potion',exact:true}).click();
    await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
    value=await card.innerText();assert.match(value,/Hyper Potion[\s\S]+Hidden item/);assert.doesNotMatch(value,/Visible pickup/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await sharedTile.click();
    await card.getByRole('button',{name:'Visible pickup · TM - Razor Shell',exact:true}).click();
    await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
    value=await card.innerText();assert.match(value,/Razor Shell[\s\S]+Visible pickup/);assert.doesNotMatch(value,/Hyper Potion/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.evaluate(()=>sharedView.dispose());
    // Kanto native leader scripts are unresolved; a reviewed exact
    // section, sprite, key and coordinates can still link a provisional
    // canonical battle card, never the neighboring gym guide.
    const brock=regionalMarkerAnnotation('BPRE','6_2',{type:'object',key:'object0',x:6,z:5,script:'unresolved',graphics:80,role:'Native object — role unverified'});
    await page.evaluate(brock=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'6_2':'Pewter City · Gym'},groups:{'Pewter City':['6_2']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'BPRE',sectionId:'6_2',payload:{sectionId:'6_2',region:'BPRE',section:{bounds:[0,0,16,16],cells:[],markers:[brock,{type:'object',key:'object2',x:7,z:12,script:'unresolved',graphics:91,role:'Native object — role unverified'}]},images:{}}});
     });
     window.gymView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return gymView.open('6_2');
    },brock);
    await page.getByRole('heading',{name:'Pewter City · Gym · 6_2'}).waitFor();
    await page.getByRole('button',{name:'Inspect Gym Leader Brock',exact:true}).click();
    await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
    value=await card.innerText();assert.match(value,/Gym Leader Brock[\s\S]+Geodude[\s\S]+Onix[\s\S]+TM - Rock Tomb/);assert.doesNotMatch(value,/Old Amber|Running Shoes|Seismic Toss/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true}).click();
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>gymView.dispose());
    // Use the real Silph Co. fourth-floor TM marker and the same original
    // marker in the wrong floor. Punctuation in canonical area names and
    // the native TM number must not break or broaden the reference.
    const silphRec=require('../beta-map-content-links.cjs').regionalRecords.find(r=>r.code==='BPRE'&&r.section==='1_50'&&r.key==='object7');
    assert.equal(silphRec.id,'4f-tm-torment');
    const silphNative={key:silphRec.key,type:silphRec.type,script:silphRec.script,x:silphRec.x,z:silphRec.z,graphics:silphRec.graphics,role:silphRec.role,nativeItemName:silphRec.originalName};
    const silph=regionalMarkerAnnotation('BPRE','1_50',silphNative),wrongFloor=regionalMarkerAnnotation('BPRE','1_51',silphNative);
    assert.equal(wrongFloor,silphNative);
    await page.evaluate(({silph,wrongFloor})=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'1_50':'Silph Co. · 4F','1_51':'Silph Co. · 5F'},groups:{'Silph Co.':['1_50','1_51']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      const sid=url.includes('1_51')?'1_51':'1_50';
      return json({schema:1,release,region:'BPRE',sectionId:sid,payload:{sectionId:sid,region:'BPRE',section:{bounds:[0,0,40,30],cells:[],markers:[sid==='1_50'?silph:wrongFloor]},images:{}}});
     });
     window.silphView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return silphView.open('1_50');
    },{silph,wrongFloor});
    await page.getByRole('heading',{name:'Silph Co. · 4F · 1_50'}).waitFor();
    await page.getByRole('button',{name:'Inspect TM - Torment',exact:true}).click();
    await read(/Torment[\s\S]+Visible pickup[\s\S]+4F/);
    await page.evaluate(()=>silphView.open('1_51'));
    await page.getByRole('heading',{name:'Silph Co. · 5F · 1_51'}).waitFor();
    await page.getByRole('button',{name:'Inspect TM41',exact:true}).click();
    await read(/TM41[\s\S]+No exact PokeMMO item reference/);
    await page.evaluate(()=>silphView.dispose());
    // Native GBA gift scripts can be unresolved. An exact reviewed
    // room/key/sprite/coordinate match must show only the scoped gift.
    const captainRec=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_11'&&r.key==='object0');
    assert.deepEqual(captainRec.giftIds,['hm-cut-12']);
    const captainNative={key:captainRec.key,type:captainRec.type,script:captainRec.script,x:captainRec.x,z:captainRec.z,graphics:captainRec.graphics,role:captainRec.role};
    const captain=regionalMarkerAnnotation('BPRE','1_11',captainNative),wrongCaptain=regionalMarkerAnnotation('BPRE','1_11',{...captainNative,key:'object99',x:9,z:7});
    assert.equal(captain.referenceGift,true);assert.equal(wrongCaptain.referenceGift,undefined);
    await page.evaluate(({captain,wrongCaptain})=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'1_11':'S.S. Anne · Captain’s office'},groups:{'S.S. Anne':['1_11']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'BPRE',sectionId:'1_11',payload:{sectionId:'1_11',region:'BPRE',section:{bounds:[0,0,12,10],cells:[],markers:[captain,wrongCaptain]},images:{}}});
     });
     window.captainView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return captainView.open('1_11');
    },{captain,wrongCaptain});
    await page.getByRole('heading',{name:'S.S. Anne · Captain’s office · 1_11'}).waitFor();
    await page.getByRole('button',{name:'Inspect Captain',exact:true}).click();
    await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
    value=await card.innerText();assert.match(value,/Captain[\s\S]+HM - Cut[\s\S]+Help captain feel better/);assert.doesNotMatch(value,/Pay Day|Submission|Stardust/);await card.getByRole('button',{name:'Close NPC card'}).click();
    await page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true}).click();
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>captainView.dispose());
    // Non-collectible role cards show the exact source-listed service, not a fabricated gift.
    const healerRec=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.npcId==='interaction:sinnoh:route-227:rest-house-healer');
    const nativeHealer={key:healerRec.key,type:healerRec.type,script:healerRec.script,x:healerRec.x,z:healerRec.z,graphics:healerRec.graphics,role:healerRec.role};
    const healer=regionalMarkerAnnotation('CPUE','500',nativeHealer),wrongHealer=regionalMarkerAnnotation('CPUE','500',{...nativeHealer,key:'o99',x:6,z:6});
    assert.equal(healer.referenceNpc,true);assert.equal(wrongHealer.referenceNpc,undefined);
    await page.evaluate(({healer,wrongHealer})=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'500':'Route 227 · Rest house'},groups:{'Route 227':[500]},unit:32};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'CPUE',sectionId:'500',payload:{sectionId:'500',region:'CPUE',section:{bounds:[0,0,1,1],cells:[{x:0,z:0}],markers:[healer,wrongHealer]},images:{}}});
     });
     window.healerView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return healerView.open('500');
    },{healer,wrongHealer});
    await page.getByRole('heading',{name:'Route 227 · Rest house · 500'}).waitFor();
    await page.getByRole('button',{name:'Inspect Rest house healer',exact:true}).click();
    await read(/Rest house healer[\s\S]+heal your Pokémon/);
    await page.getByRole('button',{name:'Inspect Native object — role unverified',exact:true}).click();
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>healerView.dispose());
    // Story role identity is matched to the original actor, not every resident.
    const storyActors=require('../beta-map-content-links.cjs').regionalActorRecords;
    for(const [code,region,section,name,group,markerKey,bounds,pattern] of [
     ['BPEE','Hoenn','0_26','Route 111','Route 111','object0',[0,0,64,160],/Winstrate Victor[\s\S]+Four consecutive[\s\S]+1\. Winstrate Victor[\s\S]+2\. Winstrate Victoria[\s\S]+3\. Winstrate Vivi[\s\S]+4\. Winstrate Vicky[\s\S]+Meditite/],
     ['BPRE','Kanto','8_2','Lavender Town · Volunteer Pokémon house','Lavender Town','object0',[0,0,12,9],/(?=[\s\S]*Mr\. Fuji)(?=[\s\S]*Poké Flute)/],
     ['CPUE','Sinnoh','200','Valley Windworks','Valley Windworks','o0',[7,20,8,21],/(?=[\s\S]*Galactic Grunt)(?=[\s\S]*Exterior)/],
     ['IPKE','Johto','340','Bell Tower · Roof','Bell Tower','o5',[0,0,1,1],/(?=[\s\S]*Ho-Oh boss encounter)(?=[\s\S]*Ho-Oh)/],
     ['CPUE','Sinnoh','433','Solaceon Town','Solaceon Town','o8',[17, 20, 19, 21],/(?=[\s\S]*Ruin Maniac)(?=[\s\S]*Pokémon History)/],
     ['BPEE','Hoenn','6_0','Verdanturf Town · Battle Tent','Verdanturf Town','object1',[0,0,13,10],/Battle Tent girl \(Charm\)[\s\S]+TM - Charm[\s\S]+Talk to girl/],
     ['CPUE','Sinnoh','379','Grand Lake · Northeast bungalow','Grand Lake','o0',[0,0,1,1],/Bungalow Rich Boy \(Coin Toss\)[\s\S]+Coin Toss[\s\S]+Northeast bungalow[\s\S]+Rock Climb/],
     ['BPRE','Kanto','3_6','Celadon City','Celadon City','object6',[0,0,60,40],/Man across pond \(Softboiled\)[\s\S]+TM - Softboiled[\s\S]+north side of the pond[\s\S]+Surf/],
     ['IPKE','Johto','248','Team Rocket HQ','Team Rocket HQ','o8',[0,0,2,1],/Executive Ariana[\s\S]+B1F; original map room is B2F[\s\S]+Murkrow[\s\S]+Paired opponent[\s\S]+Grimer[\s\S]+Drowzee/],
     ['IPKE','Johto','248','Team Rocket HQ','Team Rocket HQ','o7',[0,0,2,1],/Rocket partner \(Ariana battle\)[\s\S]+B1F; original map room is B2F[\s\S]+Murkrow[\s\S]+Paired opponent[\s\S]+Grimer[\s\S]+Drowzee/],
     ['BPEE','Hoenn','24_13','Jagged Pass','Jagged Pass','object4',[0,0,30,46],/Team Magma Grunt[\s\S]+Numel[\s\S]+Poochyena/],
     ['BPEE','Hoenn','0_3','Rustboro City','Rustboro City','object13',[0,0,40,60],/Rival Brendan \/ May[\s\S]+Starter: Treecko/],
     ['BPEE','Hoenn','0_2','Mauville City','Mauville City','object5',[0,0,40,20],/Wally[\s\S]+Story interaction[\s\S]+Wattson/],
     ['IPKE','Johto','189','Goldenrod Radio Tower · 5F','Goldenrod Radio Tower','o2',[0,0,16,18],/Executive Petrel[\s\S]+Story interaction[\s\S]+Basement Key/],
     ['IPKE','Johto','141','Blackthorn City · Gym','Blackthorn City','o0',[0,0,22,22],/Gym Leader Clair[\s\S]+Story interaction[\s\S]+Shrine Master/],
     ['IPKE','Johto','38','Route 34','Route 34','o5',[11,12,12,15],/Ace Trainer Irene[\s\S]+Goldeen[\s\S]+Seaking/],
     ['IPKE','Johto','38','Route 34','Route 34','o6',[11,12,12,15],/Ace Trainer Jenn[\s\S]+Staryu[\s\S]+Starmie/],
     ['IPKE','Johto','75','Cianwood City','Cianwood City','o6',[5,10,6,12],/Eusine[\s\S]+(Unknown|unverified)/],
     ['IPKE','Johto','226','Olivine City · Pokémon Center 1F','Olivine City','o7',[0,0,1,1],/Beauty Charlotte[\s\S]+16/],
     ['CPUE','Sinnoh','110','Route 209 · Hearthome gate','Route 209','o1',[0,0,1,1],/Rival Barry[\s\S]+Piplup/],
     ['CPUE','Sinnoh','175','Pokémon League · North Pokémon Center 1F','Pokémon League','o5',[0,0,1,1],/Rival Barry[\s\S]+Piplup/],
     ['BPRE','Kanto','3_41','Route 22','Route 22','object0',[0,0,48,24],/Rival Gary \(Route 22\)[\s\S]+Two separate visits[\s\S]+Rival Gary \(optional\)[\s\S]+Rival Gary \(required\)/],
     ['BPRE','Kanto','1_89','Pokémon Tower · 2F','Pokémon Tower','object0',[0,0,24,18],/Rival Gary[\s\S]+(Bulbasaur|Charmander|Squirtle)/],
     ['BPRE','Kanto','35_0','Four Island · Pokémon Day Care','Four Island','object0',[0,0,12,9],/Day Care attendant[\s\S]+separate from breeding/],
     ['BPRE','Kanto','3_15','Four Island','Four Island','object0',[0,0,48,40],/Pokémon breeder[\s\S]+consumes the parents/],
     ['BPRE','Kanto','4_3','Pallet Town · Professor Oak’s lab','Pallet Town','object3',[0,0,13,14],/Professor Oak[\s\S]+Poké Ball[\s\S]+Pokédex/],
     ['CPUE','Sinnoh','414','Twinleaf Town · Player’s house 1F','Twinleaf Town','o1',[0,0,12,14],/Barry’s mother[\s\S]+Parcel[\s\S]+returning from Sandgem/],
     ['BPEE','Hoenn','17_0','Route 104 · Mr. Briney’s house','Route 104','object0',[0,0,12,9],/Mr. Briney[\s\S]+Dewford/],
     ['BPRE','Kanto','3_57','Memorial Pillar','Memorial Pillar','background0',[0,0,25,60],/Tectonix memorial[\s\S]+TM - Baton Pass[\s\S]+Lemonade/]
    ]){
      const rec=storyActors.find(r=>r.code===code&&r.section===section&&r.key===markerKey);
      const m={key:rec.key,type:rec.type,script:rec.script,x:rec.x,z:rec.z,graphics:rec.graphics,role:rec.role};
      const actor=regionalMarkerAnnotation(code,section,m);
      // These DS fixtures use actual recovered chunk bounds, not tile bounds.
      const unit=(code==='IPKE'&&['38','75','226','248','340'].includes(section)||code==='CPUE'&&['110','175','379','200','433'].includes(section))?32:1;
      const other=regionalMarkerAnnotation(code,section,{...m,key:'object99',x:bounds[2]*unit-2,z:bounds[3]*unit-2});
      await page.evaluate(({code,region,section,name,group,bounds,unit,actor,other})=>{
       document.querySelector('main').replaceChildren();
       const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:name},groups:{[group]:[section]},unit};
       const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>{
        if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
        return json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,cells:section==='248'&&unit===32?[{x:0,z:0},{x:1,z:0}]:section==='379'&&unit===32?[{x:0,z:0}]:[{x:bounds[0],z:bounds[1],w:bounds[2]-bounds[0],h:bounds[3]-bounds[1]}],markers:[actor,other]},images:{}}});
       });
       window.storyNPCView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});
       return storyNPCView.open(section);
      },{code,region,section,name,group,bounds,unit,actor,other});
      await page.getByRole('heading',{name:name+' · '+section}).waitFor();
      await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();
      await read(pattern);
      await page.getByRole('button',{name:'Inspect '+rec.role,exact:true}).click();
      if(rec.type==='background'){
       // Unlinked background signs keep the original unobtrusive map info,
       // while the reviewed memorial opens its selected interaction card.
       await page.getByText(/Background interaction — role unverified · Tile/).waitFor();
       assert.equal(await card.count(),0);
      }else await read(/What happens here hasn’t been verified yet/);
      await page.evaluate(()=>storyNPCView.dispose());
    }
    // Repeated original interviewer phases stay on two tiles and open the same card.
    {
     const section='0_26',rows=storyActors.filter(r=>r.actorAliasGroup==='hoenn-route-111-interviewers');
     const actors=rows.map(r=>regionalMarkerAnnotation('BPEE',section,{...r,trainerId:r.originalTrainerId}));
     assert.equal(actors.length,6);
     await page.evaluate(({section,actors})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Route 111'},groups:{'Route 111':[section]},unit:1};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'BPEE',sectionId:section,payload:{sectionId:section,region:'BPEE',section:{bounds:[0,0,40,140],cells:[{x:0,z:0,w:40,h:140}],markers:actors},images:{}}}));
      window.interviewerView=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
      return interviewerView.open(section);
     },{section,actors});
     await page.getByRole('heading',{name:'Route 111 · 0_26'}).waitFor();
     const buttons=page.getByRole('button',{name:'Inspect Interviewer Gabby and Ty',exact:true});
     assert.equal(await buttons.count(),2);
     // Adjacent actors can have overlapping SVG group bounds. Click the actual
     // distinct native-tile hit rectangles, rather than the group's bounding box.
     const positions=await buttons.locator('rect[pointer-events="fill"][stroke-width="0"]').evaluateAll(nodes=>nodes.map(n=>[Number(n.getAttribute('x')),Number(n.getAttribute('y')),Number(n.getAttribute('width')),Number(n.getAttribute('height'))]).sort((a,b)=>a[0]-b[0]));
     assert.deepEqual(positions,[[13,86,1,1],[14,86,1,1]]);
     // A tall route is initially fitted at only a few CSS pixels per tile.
     // Use the actual map zoom before testing adjacent, one-tile touch targets.
     const viewport=page.getByRole('group',{name:'Map viewport, drag to pan or pinch to zoom'});
     await viewport.scrollIntoViewIfNeeded();
     for(let n=0;n<2;n++){
      const before=await viewport.getAttribute('viewBox');
      await page.getByRole('button',{name:'Zoom in',exact:true}).click();
      await page.waitForFunction(old=>document.querySelector('svg[aria-label="Map viewport, drag to pan or pinch to zoom"]').getAttribute('viewBox')!==old,before);
     }
     for(let n=0;n<2;n++){
      const tile=buttons.nth(n).locator('rect[pointer-events="fill"][stroke-width="0"]');
      // Zoom controls can scroll the top of a tall page back into view.
      // Scroll the target into the actual browser viewport before hit-testing.
      await tile.scrollIntoViewIfNeeded();
      const point=await tile.evaluate(el=>{
       const box=el.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
       const hit=document.elementFromPoint(x,y);
       const svg=el.ownerSVGElement,view=svg.getBoundingClientRect();
       return {x,y,correct:hit===el,expected:el.outerHTML,hit:hit?.outerHTML.slice(0,350),box:box.toJSON(),view:view.toJSON(),viewBox:svg.getAttribute('viewBox'),screen:[innerWidth,innerHeight]};
      });
      assert.ok(point.correct,'Zoomed tile center must hit the exact adjacent actor: '+JSON.stringify(point));
      await page.mouse.click(point.x,point.y);
      await read(/Interviewer Gabby and Ty[\s\S]+Magnemite[\s\S]+Whismur/);
     }
     await page.evaluate(()=>interviewerView.dispose());
    }
    // A separately named Sinnoh Day Care room still resolves only its
    // Solaceon Town service card, never an unrelated town interaction.
    {
     const section='437',rec=storyActors.find(r=>r.code==='CPUE'&&r.section===section&&r.key==='o0');
     const actor=regionalMarkerAnnotation('CPUE',section,rec);
     await page.evaluate(({section,actor})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Pokémon Day Care · section 437'},groups:{'Pokémon Day Care':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[actor]},images:{}}}));
      window.dayCareView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return dayCareView.open(section);
     },{section,actor});
     await page.getByRole('button',{name:'Inspect Day Care attendant',exact:true}).click();
     await read(/Day Care attendant[\s\S]+separate from breeding/);
     await page.evaluate(()=>dayCareView.dispose());
    }
    // The outdoor Route 34 breeder's PC/Ocarina shortcut is specific to
    // this actor, not the indoor leveling attendant or a full-party healer.
    for(const [section,key,name,bounds,isOutdoor] of [
     ['38','o10','Route 34',[11,12,12,15],true],
     ['331','o0','Route 34 · Pokémon Day Care',[0,0,1,1],false]
    ]){
     const rec=storyActors.find(r=>r.code==='IPKE'&&r.section===section&&r.key===key),actor=regionalMarkerAnnotation('IPKE',section,rec);
     await page.evaluate(({section,actor,name,bounds})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:name},groups:{'Route 34':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:{bounds,complete_terrain:true,cells:[{x:bounds[0],z:bounds[1]}],markers:[actor]},images:{}}}));
      window.johtoDayCareView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return johtoDayCareView.open(section);
     },{section,actor,name,bounds});
     await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();
     await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
     if(isOutdoor){
      await card.getByText(/PC access: the Day Care Man can open the PC/).waitFor();
      assert.match(await card.innerText(),/not a full-party healing service/);
      assert.equal(await card.locator('a[href*="189893-changelog-shiny-wars-2025"]').count(),1);
      assert.equal(await card.locator('a[href*="192933-changelog-halloween-2025"]').count(),1);
      assert.equal(await card.locator('a[href*="200049-ditto-daycare-fix-at-rt-34"]').count(),1);
      await read(/Pokémon breeder[\s\S]+consumes the parents[\s\S]+Sweet Scent Ocarina/);
     }else{
      await card.getByText(/separate from breeding/).waitFor();
      assert.equal(await card.getByText(/Sweet Scent Ocarina/).count(),0);
      await read(/Day Care attendant[\s\S]+separate from breeding/);
     }
     await page.evaluate(()=>johtoDayCareView.dispose());
    }
    // Exact trade and shop cards use actual scoped actor records, with no
    // unrelated area inventory; nested held items are shown as trade terms.
    for(const [code,region,section,name,group,key,bounds,unit,pattern] of [
     ['IPKE','Johto','162','Violet City · Trade house','Violet City','o1',[0,0,1,1],32,/Onix trader[\s\S]+Give: Bellsprout[\s\S]+Receive: Onix[\s\S]+Held item: Persim Berry/],
     ['IPKE','Johto','530','Frontier Access · Mart','Frontier Access','o0',[0,0,1,1],32,/Pokémon Mart clerk[\s\S]+Poké Ball[\s\S]+Badges required: 8[\s\S]+Full Restore/],
     ['CPUE','Sinnoh','205','Fuego Ironworks · Interior','Fuego Ironworks','o4',[0,0,1,1],32,/Mr. Fuego[\s\S]+Star Piece[\s\S]+Four colored shards[\s\S]+Give: 1 Star Piece[\s\S]+Red Shard[\s\S]+Green Shard/],
     ['BPEE','Hoenn','26_60','Trainer Hill · Lobby','Trainer Hill','object2',[0,0,25,20],1,/Pokémon Mart clerk[\s\S]+Lobby[\s\S]+Potion[\s\S]+X Accuracy/]
    ]){
     const rec=storyActors.find(r=>r.code===code&&r.section===section&&r.key===key);
     const marker=regionalMarkerAnnotation(code,section,{key,type:rec.type,script:rec.script,role:rec.role,x:rec.x,z:rec.z,graphics:rec.graphics});
     await page.evaluate(({code,region,section,name,group,bounds,unit,marker})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:name},groups:{[group]:[section]},unit};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       return json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[marker]},images:{}}});
      });
      window.exchangeView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});
      return exchangeView.open(section);
     },{code,region,section,name,group,bounds,unit,marker});
     await page.getByRole('heading',{name:name+' · '+section}).waitFor();
     await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();await read(pattern);
     await page.evaluate(()=>exchangeView.dispose());
    }
    // Newly sourced gym trainer and tunnel alias use an exact marker's own card.
    for(const [code,region,section,name,group,key,bounds,unit,pattern] of [
     ['BPEE','Hoenn','14_0','Mossdeep City · Gym','Mossdeep City','object1',[0,0,26,36],1,/Psychic Preston[\s\S]+¥960/],
     ['IPKE','Johto','201','Goldenrod City · section 201','Goldenrod City','o4',[0,0,1,1],32,/Burglar Orson[\s\S]+¥1,960/],
     ['BPRE','Kanto','4_3','Pallet Town · Oak’s lab','Pallet Town','object7',[0,0,13,14],1,/Rival Gary[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','16_0','Ever Grande City · Sidney','Ever Grande City','object0',[0,0,13,14],1,/Elite Four Sidney[\s\S]+Battle[\s\S]+Listed reward/],
     ['IPKE','Johto','86','Ecruteak City · Dance Theater','Ecruteak City','o10',[0,0,1,1],32,/Kimono Girl Zuki[\s\S]+Battle[\s\S]+Clear Bell/],
     ['CPUE','Sinnoh','201','Valley Windworks · Interior','Valley Windworks','o1',[0,0,1,1],32,/Commander Mars[\s\S]+Battle[\s\S]+Listed reward/],
     ['CPUE','Sinnoh','201','Valley Windworks · Building','Valley Windworks','o3',[0,0,1,1],32,/Galactic Grunt[\s\S]+Battle[\s\S]+¥520/],
     ['CPUE','Sinnoh','201','Valley Windworks · Building','Valley Windworks','o4',[0,0,1,1],32,/Galactic Grunt[\s\S]+Battle[\s\S]+¥440/],
     ['BPRE','Kanto','10_14','Celadon City · Game Corner','Celadon City','object10',[0,0,18,15],1,/Team Rocket Grunt[\s\S]+Battle[\s\S]+¥640/],

     ['BPRE','Kanto','5_4','Viridian City · Pokémon Center','Viridian City','object0',[0,0,15,10],1,/Pokémon Center nurse[\s\S]+Talk to the nurse to restore your party/],
     ['BPEE','Hoenn','2_4','Oldale Town · Mart','Oldale Town','object0',[0,0,11,8],1,/Poké Mart clerk[\s\S]+Speak to the clerk to buy or sell items[\s\S]+Source-listed shop reference[\s\S]+Poké Ball[\s\S]+Potion/],
     ['IPKE','Johto','68','Cherrygrove City · Mart','Cherrygrove City','o3',[0,0,1,1],32,/Poké Mart clerk \(original specialty counter\)[\s\S]+Check the current PokeMMO inventory[\s\S]+Second vendor listed: Vanity/],
     ['CPUE','Sinnoh','6','Jubilife City · Pokémon Center','Jubilife City','o3',[0,0,1,1],32,/Pokémon Center nurse[\s\S]+Talk to the nurse to restore your party/],
     ['BPRE','Kanto','5_3','Viridian City · Mart','Viridian City','object0',[0,0,11,9],1,/Viridian Mart clerk[\s\S]+Parcel[\s\S]+Source-listed shop reference[\s\S]+Poké Ball[\s\S]+Potion/],
     ['IPKE','Johto','186','Radio Tower · 2F','Radio Tower','o4',[0,0,1,1],32,/Team Rocket Grunt 2[\s\S]+Battle[\s\S]+¥920/],
     ['CPUE','Sinnoh','212','Mt. Coronet · 4F rooms 1 and 2','Mt. Coronet','o6',[0,0,2,1],32,/Galactic Grunt 4F B[\s\S]+Battle[\s\S]+¥1,600/],
     ['BPRE','Kanto','1_48','Silph Co. · 2F','Silph Co.','object0',[0,0,36,22],1,/Team Rocket Grunt A[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPRE','Kanto','1_49','Silph Co. · 3F','Silph Co.','object0',[0,0,36,22],1,/Team Rocket Grunt A[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPRE','Kanto','1_81','Rock Tunnel · 1F','Rock Tunnel','object9',[0,0,48,36],1,/Hard Stone[\s\S]+Visible pickup[\s\S]+SE corner of NW section/],
     ['BPEE','Hoenn','0_23','Route 108','Route 108','object4',[0,0,60,20],1,/Swimmer Carolina[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','0_44','Route 129','Route 129','object2',[0,0,80,40],1,/Triathlete Tisha[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','0_48','Route 133','Route 133','object0',[0,0,80,40],1,/Cooltrainer Franklin[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','0_42','Route 127','Route 127','object9',[0,0,80,80],1,/Cooltrainer Athena[\s\S]+Battle[\s\S]+Linoone[\s\S]+Manectric/],
     ['BPEE','Hoenn','0_42','Route 127','Route 127','object5',[0,0,80,80],1,/Fisherman Roger[\s\S]+Battle[\s\S]+Gyarados[\s\S]+Magikarp/],
     ['BPEE','Hoenn','0_29','Route 114','Route 114','object21',[0,0,80,80],1,/Sr and Jr Tyra & Ivy[\s\S]+Battle[\s\S]+Graveler[\s\S]+Roselia/],
     ['BPEE','Hoenn','0_39','Route 124','Route 124','object8',[0,0,80,80],1,/Sis and Bro Lila & Roy[\s\S]+Battle[\s\S]+Carvanha[\s\S]+Chinchou/],
     ['BPEE','Hoenn','0_25','Route 110','Route 110','object31',[0,0,80,100],1,/Pokéfan Caleb[\s\S]+Battle[\s\S]+Plusle[\s\S]+Minun/],
     ['BPEE','Hoenn','0_47','Route 132','Route 132','object8',[0,0,80,40],1,/Expert Jonathan[\s\S]+Battle[\s\S]+Kecleon[\s\S]+Loudred/],
     ['IPKE','Johto','247','Team Rocket HQ · B1F','Team Rocket HQ','o7',[0,0,2,1],32,/Scientist Greg[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','24_12','Mt. Chimney','Mt. Chimney','object26',[0,0,40,47],1,/Beauty Shelia[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPRE','Kanto','1_50','Silph Co. · 4F','Silph Co.','object6',[0,0,36,22],1,/Full Heal[\s\S]+Visible pickup[\s\S]+West room[\s\S]+4F/],
     ['BPRE','Kanto','1_42','Rocket Hideout · B1F','Rocket Hideout','background0',[0,0,28,34],1,/PP Up[\s\S]+Hidden item[\s\S]+SE plant below entry[\s\S]+B1F/],
     ['BPEE','Hoenn','24_9','Granite Cave · B2F','Granite Cave','background0',[0,0,32,26],1,/Everstone[\s\S]+Hidden item[\s\S]+Rock near Rare Candy[\s\S]+B2F/],
     ['BPEE','Hoenn','24_9','Granite Cave · B2F','Granite Cave','background1',[0,0,32,26],1,/Everstone[\s\S]+Hidden item[\s\S]+Rock on central raised platform[\s\S]+B2F/],
     ['BPRE','Kanto','1_64','Safari Zone · East','Safari Zone','object0',[0,0,54,35],1,/Max Potion[\s\S]+Visible pickup[\s\S]+East sector, left side/],
     ['CPUE','Sinnoh','240','Solaceon Ruins · section 240','Solaceon Ruins','o1',[0,0,1,1],32,/Potion[\s\S]+Visible pickup[\s\S]+Deep chamber floor/],
     ['CPUE','Sinnoh','334','Verity Lakefront','Verity Lakefront','b0',[2,26,3,27],32,/TinyMushroom[\s\S]+Hidden item[\s\S]+Gameplay screenshot shows/],
     ['CPUE','Sinnoh','29','Trainers’ School','Trainers’ School','o8',[0,0,1,1],32,/X Attack[\s\S]+PokeMMO item reference/],
     ['CPUE','Sinnoh','29','Trainers’ School','Trainers’ School','o6',[0,0,1,1],32,/School Kid Harrison[\s\S]+Battle[\s\S]+Listed reward/],
     ['CPUE','Sinnoh','29','Trainers’ School','Trainers’ School','o7',[0,0,1,1],32,/School Kid Christine[\s\S]+Battle[\s\S]+Listed reward/],
     ["IPKE","Johto","177","Slowpoke Well · B1F","Slowpoke Well","o1",[0,0,2,1],32,/Team Rocket Grunt \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["BPEE","Hoenn","24_28","Seafloor Cavern · Room 1","Seafloor Cavern","object3",[0,0,20,21],1,/Team Aqua Grunt \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["BPEE","Hoenn","24_87","Magma Hideout · 2F room 1","Magma Hideout","object0",[0,0,33,39],1,/Team Magma Grunt \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["BPEE","Hoenn","24_23","Aqua Hideout · 1F","Aqua Hideout","object2",[0,0,28,30],1,/Team Aqua Grunt \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["BPRE","Kanto","1_114","Rocket Warehouse · Rocket Warehouse","Rocket Warehouse","object2",[0,0,29,27],1,/Team Rocket Admin \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["BPRE","Kanto","5_1","Viridian City · Gym","Viridian City","object0",[0,0,20,24],1,/Gym trainer \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["CPUE","Sinnoh","305","Galactic HQ · 1F","Galactic HQ","o4",[0,0,2,1],32,/Scientist \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ["CPUE","Sinnoh","306","Galactic HQ · 2F","Galactic HQ","o4",[0,0,2,1],32,/Scientist \(original battle reference\)[\s\S]+individual PokeMMO trainer card, roster and exact current location have not been matched/],
     ['BPRE','Kanto','1_9','S.S. Anne · Deck','S.S. Anne','object0',[0,0,32,20],1,/Sailor Trevor[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','0_22','Route 107','Route 107','object4',[0,0,50,24],1,/Sis and Bro Lisa and Ray[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPEE','Hoenn','0_22','Route 107','Route 107','object5',[0,0,50,24],1,/Sis and Bro Lisa and Ray[\s\S]+Battle[\s\S]+Listed reward/]
    ]){
     const rec=storyActors.find(r=>r.code===code&&r.section===section&&r.key===key)||require('../beta-map-content-links.cjs').regionalRecords.find(r=>r.code===code&&r.section===section&&r.key===key);
     const marker=regionalMarkerAnnotation(code,section,{key,type:rec.type,script:rec.script,role:rec.role,x:rec.x,z:rec.z,graphics:rec.graphics,nativeTrainerName:rec.nativeTrainerName,nativeTrainerClass:rec.nativeTrainerClass,...(rec.originalTrainerId!==undefined?{trainerId:rec.originalTrainerId}:{}),...(rec.originalName?{nativeItemName:rec.originalName}:{})});
     await page.evaluate(({code,region,section,name,group,bounds,unit,marker})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:name},groups:{[group]:[section]},unit};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       return json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[marker]},images:{}}});
      });
      window.gymNPCView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});
      return gymNPCView.open(section);
     },{code,region,section,name,group,bounds,unit,marker});
     const displayedName=code==='CPUE'&&section==='240'?'Solaceon Ruins · Deep chamber':code==='IPKE'&&section==='201'&&name==='Goldenrod City · section 201'?'Goldenrod City · Tunnel B2F':name;
     await page.getByRole('heading',{name:displayedName+' · '+section}).waitFor();
     await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();
     await read(pattern);
     await page.evaluate(()=>gymNPCView.dispose());
    }
    // Five original Sinnoh scene actors: Guide pins remain location-only,
    // and the selected card explains what to do (not every town objective).
    for(const [area,section,key,label,group,bounds,pattern] of [
     ['Twinleaf Town','413','o0','Twinleaf Town · Rival’s house 2F','Twinleaf Town',[0,0,1,1],/Barry \(home visit\)[\s\S]+Visit Barry upstairs/],
     ['Jubilife City','29','o1','Trainers’ School','Trainers’ School',[0,0,1,1],/Barry \(school Parcel delivery\)[\s\S]+Deliver the Parcel to Barry/],
     ['Oreburgh Mine','199','o0','Oreburgh Mine · B2F','Oreburgh Mine',[0,0,1,1],/Roark \(mine dialogue\)[\s\S]+Speak with Roark/],
     ['Route 205','347','o18','Route 205','Route 205',[6,18,7,21],/Little girl \(Valley Windworks\)[\s\S]+Speak to the girl/],
     ['Eterna City','65','o33','Eterna City','Eterna City',[9,16,11,18],/Barry \(statue scene\)[\s\S]+Approach Barry/]
    ]){
     const rec=storyActors.find(r=>r.code==='CPUE'&&r.section===section&&r.key===key&&r.mapOnly===true);
     assert(rec);const marker=regionalMarkerAnnotation('CPUE',section,rec);
     const ref=readFirst(area,'Sinnoh'),goal=require('../v5-map-npc-card.js').guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',rec.npcId]));
     assert(goal&&goal.section===section);assert(marker.referenceMapOnly);
     await page.evaluate(({section,label,group,bounds,marker,goal})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[group]:[section]},unit:32};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const cells=[];for(let z=bounds[1];z<bounds[3];z++)for(let x=bounds[0];x<bounds[2];x++)cells.push({x,z});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       return json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds,complete_terrain:true,cells,markers:[marker]},images:{}}});
      });
      window.sinnohSceneView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});
      return sinnohSceneView.open(section);
     },{section,label,group,bounds,marker,goal});
     await page.getByRole('heading',{name:label+' · '+section}).waitFor();
     await page.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();
     await read(pattern);
     await page.evaluate(()=>sinnohSceneView.dispose());
    }
    // Before/after state differs on the same tile: Snorlax is an encounter,
    // Leftovers is a separate hidden pickup. Neither can overwrite the other.
    for(const [area,section,key,bounds] of [['Route 12','3_30','object4',[0,0,24,120]],['Route 16','3_34','object9',[0,0,48,20]]]){
     const rec=storyActors.find(r=>r.code==='BPRE'&&r.section===section&&r.key===key);
     const R=require('../beta-map-content-links.cjs'),item=R.regionalRecords.find(r=>r.code==='BPRE'&&r.section===section&&r.id==='leftovers'),marker=regionalMarkerAnnotation('BPRE',section,rec);
     const pickup=regionalMarkerAnnotation('BPRE',section,{...item,nativeItemName:item.originalName});
     const ref=readFirst(area,'Kanto'),goal=require('../v5-map-npc-card.js').guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',rec.npcId]));
     assert(goal&&marker.referenceSharedTilePhase&&pickup.itemRefId==='leftovers');
     await page.evaluate(({area,section,bounds,marker,pickup,goal})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:1};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       return json({schema:1,release,region:'BPRE',sectionId:section,payload:{sectionId:section,region:'BPRE',section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[marker,pickup]},images:{}}});
      });
      window.phaseView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});
      return phaseView.open(section);
     },{area,section,bounds,marker,pickup,goal});
     await page.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.getByRole('button',{name:'Inspect Leftovers',exact:true}).click();
     await card.getByRole('heading',{name:'Interactions at this tile'}).waitFor();
     await card.getByRole('button',{name:'Story encounter · '+rec.name,exact:true}).click();
     await read(/Snorlax[\s\S]+Poké Flute/);
     await page.getByRole('button',{name:'Inspect Leftovers',exact:true}).click();
     await card.getByRole('button',{name:'Hidden item · Leftovers',exact:true}).click();await read(/Leftovers[\s\S]+Hidden item/);
     await page.evaluate(()=>phaseView.dispose());
    }
    // Distinct encounters in the same original staging tile must retain both
    // cards, without offsetting the characters or pretending they coexist.
    for(const [region,code,section,area,label,keys,bounds,unit] of [
     ['Hoenn','BPEE','9_8','Slateport City','Slateport City · Oceanic Museum 2F',['object3','object2'],[0,0,20,9],1],
     ['Johto','IPKE','86','Ecruteak City','Ecruteak City · section 86',['o9','o10'],[0,0,1,1],32]
    ]){
     const rows=keys.map(key=>storyActors.find(r=>r.code===code&&r.section===section&&r.key===key)),markers=rows.map(r=>regionalMarkerAnnotation(code,section,r));
     assert.equal(markers.length,2);assert(markers.every(r=>r.referenceSharedTilePhase&&r.referenceMapOnly&&r.referenceTrainer));
     await page.evaluate(({region,code,section,area,label,markers,bounds,unit})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[area]:[section]},unit};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers},images:{}}}));
      window.trainerPhaseView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});return trainerPhaseView.open(section);
     },{region,code,section,area,label,markers,bounds,unit});
     for(let i=0;i<2;i++){
      const m=page.getByRole('button',{name:'Inspect '+rows[i].name,exact:true});await m.waitFor();await m.focus();await m.press('Enter');
      await card.getByRole('heading',{name:'Interactions at this tile'}).waitFor();
      for(const r of rows)assert.equal(await card.getByRole('button',{name:'Story encounter · '+r.name,exact:true}).count(),1);
      await card.getByRole('button',{name:'Story encounter · '+rows[i].name,exact:true}).click();
      let pattern=new RegExp(rows[i].name+'[\\s\\S]+Battle');
      await read(pattern);
     }
     await page.evaluate(()=>trainerPhaseView.dispose());
    }
    // Route 119 has a publicly documented original trigger strip, with no
    // actual native coordinate record in the approved catalog. Require the
    // two exact original staged actor identities before showing the strip.
    {
     const Q=require('../v5-map-npc-card.js'),ref=readFirst('Route 119','Hoenn'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms','route119-rival-scene']));
     const markerRows=[{key:'object15',type:'object',role:'Dynamic native object',script:'unresolved',graphics:240,x:25,z:32},{key:'object24',type:'object',role:'Dynamic native object',script:'unresolved',graphics:243,x:17,z:33}];
     for(const stale of [false,true]){
      await page.evaluate(({goal,markerRows,stale})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'0_34':'Route 119'},groups:{'Route 119':['0_34']},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'BPEE',sectionId:'0_34',payload:{sectionId:'0_34',region:'BPEE',section:{bounds:[0,0,40,140],complete_terrain:true,cells:[{x:0,z:0,w:40,h:140}],markers:stale?markerRows.slice(1):markerRows},images:{}}}));
       window.rivalSceneView=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return rivalSceneView.open('0_34');
      },{goal,markerRows,stale});
      await page.locator('[data-guide-room-reference]').waitFor();
      assert.equal(await page.locator('[data-guide-scene-trigger]').count(),stale?0:1);
      assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
      await page.evaluate(()=>rivalSceneView.dispose());
     }
    }
    // Actual embedded scene presentation: Devon rewards and alternate home.
    {
     const Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),R=require('../beta-map-content-links.cjs'),ref=readFirst('Rustboro City','Hoenn'),route=require('../routes/hoenn-rustboro-city.json'),key=JSON.stringify([route.id,'items','stone-letter']);
     const loc=C.guideMapStepLocation(route,{keys:[key],action:{kind:'items',key}}),goal=Q.guideObjectiveDescriptor(ref,loc.goal),section='11_2';
     const rows=['object0','object2'].map(key=>R.regionalActorRecords.find(r=>r.code==='BPEE'&&r.section===section&&r.key===key)),markers=rows.map(r=>regionalMarkerAnnotation('BPEE',section,r));
     await page.evaluate(({section,goal,markers})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:goal.label},groups:{'Rustboro City':[section]},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'BPEE',sectionId:section,payload:{sectionId:section,region:'BPEE',section:{bounds:[0,0,19,9],complete_terrain:true,cells:[{x:0,z:0,w:19,h:9}],markers},images:{}}}));
      window.stoneScene=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return stoneScene.open(section);
     },{section,goal,markers});
     await page.getByText(/speak to Mr. Stone on the third floor/).waitFor();
     assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);
     await page.evaluate(()=>stoneScene.dispose());
     const home=readFirst('Littleroot Town','Hoenn'),homeGoal=Q.guideObjectiveDescriptor(home,JSON.stringify([home.routeId,'items','mom-shoes']));
     const mothers=Object.fromEntries(['1_0','1_2'].map(id=>[id,R.regionalActorRecords.filter(r=>r.code==='BPEE'&&r.section===id&&r.key==='object0').map(r=>regionalMarkerAnnotation('BPEE',id,r))]));
     await page.evaluate(({homeGoal,mothers})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),names={'1_0':'Littleroot Town · Brendan’s house 1F','1_2':'Littleroot Town · May’s house 1F'},directory={names,groups:{'Littleroot Town':['1_0','1_2']},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('?')[0].split('/').at(-1);return json({schema:1,release,region:'BPEE',sectionId:id,payload:{sectionId:id,region:'BPEE',section:{bounds:[0,0,12,10],complete_terrain:true,cells:[{x:0,z:0,w:12,h:10}],markers:mothers[id]},images:{}}});});
      window.homeVariant=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,guideTargets:{goal:homeGoal},onBack:()=>{},onLegacy:()=>{}});return homeVariant.open('1_0');
     },{homeGoal,mothers});
     for(const id of ['1_0','1_2']){
      await page.getByLabel('Browse sections in this area').selectOption(id);
      await page.getByRole('heading',{name:(id==='1_0'?'Littleroot Town · Brendan’s house 1F':'Littleroot Town · May’s house 1F')+' · '+id}).waitFor();
      await page.locator('[data-guide-objective-pin]').waitFor();
      assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     }
     await page.evaluate(()=>homeVariant.dispose());
    }
    // A real native field obstacle needs no town-reference network search.
    {
     const section='7',marker={key:'o8',type:'object',script:10001,graphics:85,x:5,z:22,role:'Rock Smash interaction'};
     await page.evaluate(({section,marker})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Burned Tower · 1F'},groups:{'Burned Tower':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[marker]},images:{}}}));
      window.fieldObstacleView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return fieldObstacleView.open(section);
     },{section,marker});
     await page.getByRole('button',{name:'Inspect Rock Smash rock',exact:true}).click();
     const modal=page.locator('dialog[open]');await modal.getByText('Use Rock Smash to break the cracked rock if the obstacle is active.',{exact:true}).waitFor();
     assert.equal(await modal.getByText(/current PokeMMO tile, local unlock/).count(),1);
     assert.equal(await modal.getByText(/What happens here|Loading interaction reference|Reference data unavailable/).count(),0);
     await page.keyboard.press('Escape');await page.evaluate(()=>fieldObstacleView.dispose());
    }
    // Source-matched sign labels appear on inspection, not as giant map
    // labels or inferred walking exits. No unrelated town request is needed.
    {
     const section='342',marker={key:'o4',type:'object',script:7,graphics:94,x:151,z:843,role:'Directional signpost · native object'};
     await page.evaluate(({section,marker})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Route 201'},groups:{'Route 201':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds:[4,26,5,27],complete_terrain:true,cells:[{x:4,z:26}],markers:[marker]},images:{}}}));
      window.nativeSignView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return nativeSignView.open(section);
     },{section,marker});
     await page.getByRole('button',{name:'Inspect Sign to Sandgem Town',exact:true}).click();
     const modal=page.locator('dialog[open]');await modal.getByText('Original sign points toward Sandgem Town. This is not a verified exit or walking path.',{exact:true}).waitFor();
     assert.equal(await modal.getByText(/current PokeMMO wording/i).count(),1);
     assert.equal(await modal.getByText(/Loading interaction reference|Reference data unavailable/).count(),0);
     await page.keyboard.press('Escape');await page.evaluate(()=>nativeSignView.dispose());
    }
    // Exact GBA background signs open their own compact inspection cards.
    for(const [region,code,section,area,marker,title,bounds] of [
     ['Kanto','BPRE','1_0','Viridian Forest',{key:'background3',type:'background',script:'unresolved',kind:0,x:6,z:12,role:'Background interaction — role unverified'},'Exit sign',[0,0,54,69]],
     ['Hoenn','BPEE','0_0','Petalburg City',{key:'background1',type:'background',script:'unresolved',kind:1,x:26,z:12,role:'Background interaction — role unverified'},'Poké Mart sign',[0,0,30,30]]
    ]){
     await page.evaluate(({region,code,section,area,marker,bounds})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[marker]},images:{}}}));
      window.gbaSignView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});return gbaSignView.open(section);
     },{region,code,section,area,marker,bounds});
     await page.getByRole('button',{name:'Inspect '+title,exact:true}).click();
     const modal=page.locator('dialog[open]');await modal.getByText(/current PokeMMO wording/i).waitFor();
     assert.equal(await modal.getByText(/Loading interaction reference|Reference data unavailable/).count(),0);
     await page.keyboard.press('Escape');await page.evaluate(()=>gbaSignView.dispose());
    }
    // Vending and elevator controls open dedicated service cards, not town lists or guessed portals.
    for(const [region,code,section,area,marker,title,bounds,expected] of [
     ['Kanto','BPRE','10_5','Celadon City',{key:'background1',type:'background',script:'unresolved',kind:0,x:10,z:3,role:'Background interaction — role unverified'},'Vending machine',[0,0,19,14],'Fresh Water'],
     ['Kanto','BPRE','1_46','Rocket Hideout',{key:'background0',type:'background',script:'unresolved',kind:0,x:0,z:2,role:'Background interaction — role unverified'},'Elevator controls',[0,0,5,7],'Lift Key'],
     ['Hoenn','BPEE','13_21','Lilycove City',{key:'background0',type:'background',script:'unresolved',kind:0,x:9,z:1,role:'Background interaction — role unverified'},'Vending machine',[0,0,18,12],'Soda Pop']
    ]){
     await page.evaluate(({region,code,section,area,marker,bounds})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[marker]},images:{}}}));
      window.serviceView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});return serviceView.open(section);
     },{region,code,section,area,marker,bounds});
     await page.getByRole('button',{name:'Inspect '+title,exact:true}).click();
     const modal=page.locator('dialog[open]');await modal.getByText(new RegExp(expected)).waitFor();
     assert.equal(await modal.getByText(/current PokeMMO exact tile/i).count(),1);
     assert.equal(await modal.getByText(/Loading interaction reference|Reference data unavailable|Other area references/).count(),0);
     assert.equal(await modal.locator('a').count(),2);
     await page.keyboard.press('Escape');await page.evaluate(()=>serviceView.dispose());
    }
    // Johto sign metadata is matched to a direct original signpost opcode.
    {
     const section='33',marker={key:'b0',type:'background',script:5,native_type:1,x:581,z:397,role:'Background interaction — role unverified'};
     await page.evaluate(({section,marker})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Route 29'},groups:{'Route 29':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:{bounds:[18,12,21,13],complete_terrain:true,cells:[{x:18,z:12}],markers:[marker]},images:{}}}));
      window.johtoSignView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return johtoSignView.open(section);
     },{section,marker});
     await page.getByRole('button',{name:'Inspect Directional signpost',exact:true}).click();
     const modal=page.locator('dialog[open]');await modal.getByText(/not a verified exit or walking path/).waitFor();
     assert.equal(await modal.locator('a[href$="030_R29.json"]').count(),1);
     assert.equal(await modal.locator('a[href$="scr_seq_0225_R29.s"]').count(),1);
     assert.equal(await modal.getByText(/Loading interaction reference|Reference data unavailable/).count(),0);
     await page.keyboard.press('Escape');await page.evaluate(()=>johtoSignView.dispose());
    }
    // Shoal Cave original event sites are assigned to their displayed tide
    // layout. Inspect one site without counting the four-site group four times.
    {
     const shell=(key,x,z,index)=>({type:'background',key,x,z,role:'Tidal collectible',script:'unresolved',nativeItemName:'Shoal Shell',referenceCandidate:true,referenceKind:'item',referenceMapOnly:true,itemRefId:'shoal-shell',referenceArea:'Shoal Cave',referenceTideSite:{tide:'High',index,total:4,source:'https://github.com/pret/pokeemerald/blob/master/data/maps/ShoalCave_LowTideInnerRoom/map.json',scriptSource:'https://github.com/pret/pokeemerald/blob/master/data/maps/ShoalCave_LowTideInnerRoom/scripts.inc'},referenceSource:'https://pikammo.fr/Pokemmo/en/locations/shoal-cave',referenceEvidence:'Original event-site reference on its scripted high-tide layout; current placement unverified.'});
     const high=[shell('background2',41,20,1),shell('background3',41,10,2),shell('background4',6,9,3),shell('background5',16,13,4)],low=[{...high[0],referenceInactiveTide:true},{...shell('background0',31,8,1),nativeItemName:'Shoal Salt',itemRefId:'shoal-salt',referenceTideSite:{...high[0].referenceTideSite,tide:'Low'}}];
     await page.evaluate(({high,low})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'24_47':'Shoal Cave · Low tide inner room','24_51':'Shoal Cave · High tide inner room'},groups:{'Shoal Cave':['24_47','24_51']},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:'BPEE',sectionId:id,payload:{sectionId:id,region:'BPEE',section:{bounds:[0,0,46,38],complete_terrain:true,cells:[{x:0,z:0,w:46,h:38}],markers:id==='24_51'?high:low},images:{}}})});
      window.tideView=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return tideView.open('24_51');
     },{high,low});
     const shells=page.getByRole('button',{name:'Inspect Shoal Shell',exact:true});assert.equal(await shells.count(),4);
     await shells.nth(2).focus();await shells.nth(2).press('Enter');
     const modal=page.locator('dialog[open]');
     await modal.getByText('3 of 4 (one source-listed group)',{exact:false}).waitFor();
     assert.equal(await modal.getByText('Quantity',{exact:true}).count(),0);
     await page.keyboard.press('Escape');await page.evaluate(()=>tideView.open('24_47'));
     assert.equal(await page.getByRole('button',{name:'Inspect Shoal Shell',exact:true}).count(),0);
     assert.equal(await page.getByRole('button',{name:'Inspect Shoal Salt',exact:true}).count(),1);
     await page.evaluate(()=>tideView.dispose());
    }
    // The two regional story caves show exact supported stair markers
    // without painting across Strength, Rock Climb or water puzzles.
    for(const [id,s,,,kind] of [["hoenn-vr-first-ladder",{"section":"24_43","target":"24_44","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":9,"z":14,"target":"24_44","arrival":[8,3],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":8,"z":3,"target":"24_43","arrival":[9,14],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · 1F"},"Descend Victory Road’s northwest ladder","After the first-story Wally encounter, proceed toward Cooltrainer Hope in the northwest and descend to B1F. The original stair reference is marked; the actual local approach remains unverified.","exits"],["hoenn-vr-second-ladder",{"section":"24_44","target":"24_45","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B2F","goal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_45","arrival":[30,25],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_44","arrival":[30,25],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Reach the ladder to B2F","Use Strength to move the first boulder west and the next east. Follow the northern obstacle corridor, clear the Rock Smash and Strength puzzle, then return to the southeast ledge and go west to the ladder down near Julie’s room. The PP Up and Full Restore detours are separate; exact puzzle movement is not plotted.","exits"],["hoenn-vr-waterfall-room",{"region":"Hoenn","area":"Victory Road","section":"24_45","group":"Victory Road","label":"Victory Road · B2F","roomOnly":true,"message":"On B2F, Surf through the pool, follow the route north to the waterfall, travel west and down the western waterfall, then turn east to the return ladder to B1F. Confirm after reaching B1F. Exact water route and return ladder coordinates remain unverified; the original B2F room is shown."},"Cross the underground waterfalls","On B2F, Surf through the pool, follow the route north to the waterfall, travel west and down the western waterfall, then turn east to the return ladder to B1F. Confirm after reaching B1F. Exact water route and return ladder coordinates remain unverified; the original B2F room is shown.","rooms"],["hoenn-vr-final-ladder",{"section":"24_44","target":"24_43","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · 1F","goal":{"key":"w5","type":"warp","status":"linked","x":20,"z":21,"target":"24_43","arrival":[21,32],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":21,"z":32,"target":"24_44","arrival":[20,21],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Climb the final ladder to 1F","After returning from B2F, head toward the southeast rock and boulder obstacles, clear them using Rock Smash and Strength, then climb the last ladder to 1F. The original final ladder is marked.","exits"],["sinnoh-vr-first-stairs",{"section":"244","target":"245","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 2F","goal":{"key":"w0","type":"warp","status":"linked","x":4,"z":37,"target":245,"arrival":[20,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":20,"z":16,"target":244,"arrival":[4,37],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 1F"},"Climb the western staircase to 2F","From the southern entrance, cross the bridges, descend the Rock Climb wall, then head west and north toward Ace Trainer Mariah and climb the western staircase to 2F. Original staircase only; exact approach is unverified.","exits"],["sinnoh-vr-boulder-stairs",{"section":"245","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":26,"target":244,"arrival":[7,47],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":47,"target":245,"arrival":[23,26],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 2F"},"Clear the boulder corridor to Clayton’s stairs","Clear the Rock Smash and Strength obstacles along 2F. Follow the opened route north to Veteran Clayton and descend to the first floor via the staircase beside him. Optional bike ramps and item detours are separate; exact puzzle state is not plotted.","exits"],["sinnoh-vr-basement-room",{"region":"Sinnoh","area":"Victory Road","section":"244","group":"Victory Road","label":"Victory Road · 1F","roomOnly":true,"message":"After returning to 1F, cross the bridge, go down using Rock Climb, follow the course north and east toward the stairs to B1F. Confirm after entering the water level. The two nearby original descent stairs cannot yet be distinguished from current evidence; room reference only."},"Reach the stairs to the water level","After returning to 1F, cross the bridge, go down using Rock Climb, follow the course north and east toward the stairs to B1F. Confirm after entering the water level. The two nearby original descent stairs cannot yet be distinguished from current evidence; room reference only.","rooms"],["sinnoh-vr-waterfall-stairs",{"section":"246","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":22,"target":244,"arrival":[41,24],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":41,"z":24,"target":246,"arrival":[3,22],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Return from B1F after the waterfall","Surf north through the water, climb the waterfall, travel west past the trainer, then south to the staircase to 1F. Confirm after returning to 1F. The route through the water and waterfall is not plotted.","exits"]]){
     const Q=require('../v5-map-npc-card.js'),ref=readFirst(s.area,s.region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,kind,id]));assert(goal);
     await page.evaluate(async({goal,s,kind})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),code=api.codes[s.region],unit=s.region==='Hoenn'?1:32,names={[s.section]:s.sourceName||s.label,...(kind==='exits'?{[s.target]:s.exitName}:{})},directory={names,groups:{'Victory Road':Object.keys(names)},unit},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const cells=unit===1?[{x:0,z:0,w:64,h:96}]:Array.from({length:6},(_,i)=>({x:i%2,z:Math.floor(i/2)})),terrain=markers=>({bounds:unit===1?[0,0,64,96]:[0,0,2,3],complete_terrain:true,cells,markers}),rooms={[s.section]:terrain(kind==='exits'?[s.goal]:[]),...(kind==='exits'?{[s.target]:terrain([s.reciprocal])}:{})};
      const client=api.createClient(async url=>{const section=new URL(url,location.origin).pathname.split('/').at(-1);return section==='release'?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:rooms[section],images:{}}});});
      const targets=kind==='rooms'?{goal,roomRelease:release}:await api.verifyGuideExitTargets({client,region:code,release,directory,targets:{goal,hasPrior:true}});
      if(!targets)throw Error('Stair validation failed for '+s.region+' '+s.section+' → '+s.target);window.regionalVictoryView=api.mount({host:document.querySelector('main'),regionName:s.region,release,directory,client,guideTargets:targets,onBack:()=>{},onLegacy:()=>{}});return regionalVictoryView.open(s.section);
     },{goal,s,kind});
     if(kind==='rooms'){await page.locator('[data-guide-room-reference]').waitFor();assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);}
     else{await page.locator('[data-guide-objective-pin]').waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),0);}
     await page.evaluate(()=>regionalVictoryView.dispose());
    }
    for(const s of [{"code":"IPKE","unit":32,"sourceId":"johto:violet-city","destId":"johto:sprout-tower","fromName":"Violet City","toName":"Sprout Tower","region":"Johto","edge":null,"reverse":{"name":"Violet City","direction":"entrance","requires":[]},"missingNote":"Sprout Tower","groups":["Violet City","Sprout Tower"],"key":"handoff:johto:sprout-tower","mapSpec":{"section":"73","target":"110","area":"Violet City","region":"Johto","exitName":"Sprout Tower","goal":{"key":"w5","type":"warp","status":"linked","x":487,"z":228,"target":110,"arrival":[15,28],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":28,"target":73,"arrival":[487,228],"target_warp":5,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Violet City","targetLabel":"Sprout Tower · 1F","routeId":"johto:violet-city","sourceGroup":"Violet City","targetGroup":"Sprout Tower"}},{"code":"IPKE","unit":32,"sourceId":"johto:ecruteak-city","destId":"johto:burned-tower","fromName":"Ecruteak City","toName":"Burned Tower","region":"Johto","edge":{"name":"Burned Tower","direction":"NW entrance","requires":null},"reverse":null,"missingNote":null,"groups":["Ecruteak City","Burned Tower"],"key":"handoff:johto:burned-tower","mapSpec":{"section":"78","target":"7","area":"Ecruteak City","region":"Johto","exitName":"Burned Tower","goal":{"key":"w0","type":"warp","status":"linked","x":376,"z":149,"target":7,"arrival":[15,26],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":26,"target":78,"arrival":[376,149],"target_warp":0,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Ecruteak City","targetLabel":"Burned Tower · 1F","routeId":"johto:ecruteak-city","sourceGroup":"Ecruteak City","targetGroup":"Burned Tower"}},{"code":"IPKE","unit":32,"sourceId":"johto:goldenrod-city","destId":"johto:goldenrod-radio-tower","fromName":"Goldenrod City","toName":"Goldenrod Radio Tower","region":"Johto","edge":null,"reverse":{"name":"Goldenrod City","direction":"entrance near Magnet Train","requires":null},"missingNote":"Radio Tower","groups":["Goldenrod City","Radio Tower"],"key":"handoff:johto:goldenrod-radio-tower","mapSpec":{"section":"76","target":"112","area":"Goldenrod City","region":"Johto","exitName":"Goldenrod Radio Tower","goal":{"key":"w7","type":"warp","status":"linked","x":342,"z":349,"target":112,"arrival":[2,14],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":2,"z":14,"target":76,"arrival":[342,349],"target_warp":7,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Goldenrod City","targetLabel":"Radio Tower · 1F","routeId":"johto:goldenrod-city","sourceGroup":"Goldenrod City","targetGroup":"Radio Tower"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:route-106","destId":"hoenn:granite-cave","fromName":"Route 106","toName":"Granite Cave","region":"Hoenn","edge":{"name":"Granite Cave","direction":"west","requires":null},"reverse":null,"missingNote":null,"groups":["Route 106","Granite Cave"],"key":"handoff:hoenn:granite-cave","mapSpec":{"section":"0_21","target":"24_7","area":"Route 106","region":"Hoenn","exitName":"Granite Cave","goal":{"key":"w0","type":"warp","status":"linked","x":48,"z":16,"target":"24_7","arrival":[37,12],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":37,"z":12,"target":"0_21","arrival":[48,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Route 106","targetLabel":"Granite Cave · 1F","routeId":"hoenn:route-106","sourceGroup":"Route 106","targetGroup":"Granite Cave"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:sootopolis-city","destId":"hoenn:cave-of-origin","fromName":"Sootopolis City","toName":"Cave of Origin","region":"Hoenn","edge":{"name":"Cave of Origin","direction":"north","requires":null},"reverse":null,"missingNote":null,"groups":["Sootopolis City","Cave of Origin"],"key":"handoff:hoenn:cave-of-origin","mapSpec":{"section":"0_7","target":"24_37","area":"Sootopolis City","region":"Hoenn","exitName":"Cave of Origin","goal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Sootopolis City","targetLabel":"Cave of Origin · Entrance","routeId":"hoenn:sootopolis-city","sourceGroup":"Sootopolis City","targetGroup":"Cave of Origin"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:cave-of-origin","destId":"hoenn:sootopolis-city","fromName":"Cave of Origin","toName":"Sootopolis City","region":"Hoenn","edge":{"name":"Sootopolis City","direction":"north","requires":null},"reverse":null,"missingNote":null,"groups":["Cave of Origin","Sootopolis City"],"key":"handoff:hoenn:sootopolis-city","mapSpec":{"section":"24_37","target":"0_7","area":"Cave of Origin","region":"Hoenn","exitName":"Sootopolis City","goal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Cave of Origin · Entrance","targetLabel":"Sootopolis City","routeId":"hoenn:cave-of-origin","sourceGroup":"Cave of Origin","targetGroup":"Sootopolis City"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:lilycove-city","destId":"hoenn:aqua-hideout","fromName":"Lilycove City","toName":"Aqua Hideout","region":"Hoenn","edge":{"name":"Aqua Hideout","direction":"coastal approach","requires":["Surf","Slateport submarine theft witnessed"]},"reverse":null,"missingNote":null,"groups":["Lilycove City","Aqua Hideout"],"key":"handoff:hoenn:aqua-hideout","mapSpec":{"section":"0_5","target":"24_23","area":"Lilycove City","region":"Hoenn","exitName":"Aqua Hideout","goal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Lilycove City","targetLabel":"Aqua Hideout · 1F","routeId":"hoenn:lilycove-city","sourceGroup":"Lilycove City","targetGroup":"Aqua Hideout"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:aqua-hideout","destId":"hoenn:lilycove-city","fromName":"Aqua Hideout","toName":"Lilycove City","region":"Hoenn","edge":{"name":"Lilycove City","direction":"harbor cave","requires":["Surf"]},"reverse":null,"missingNote":null,"groups":["Aqua Hideout","Lilycove City"],"key":"handoff:hoenn:lilycove-city","mapSpec":{"section":"24_23","target":"0_5","area":"Aqua Hideout","region":"Hoenn","exitName":"Lilycove City","goal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Aqua Hideout · 1F","targetLabel":"Lilycove City","routeId":"hoenn:aqua-hideout","sourceGroup":"Aqua Hideout","targetGroup":"Lilycove City"}}]){
     const Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),route=require('../routes/'+s.sourceId.replace(':','-')+'.json'),dest=require('../routes/'+s.destId.replace(':','-')+'.json'),key=C.guideMapStepKey(route,{handoff:dest,advisoryHandoff:true,keys:[]}),goal=Q.guideObjectiveDescriptor(readFirst(s.fromName,s.region),key);assert(goal?.referenceMapOnly);
     await page.evaluate(async({s,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),unit=s.unit,directory={unit,names:{[goal.section]:goal.sourceName,[goal.target]:goal.targetLabel},groups:{[s.groups[0]]:[goal.section],[s.groups[1]]:[goal.target]}},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const terrain=m=>{const x=Math.floor(m.x/unit),z=Math.floor(m.z/unit);return {bounds:[x,z,x+1,z+1],cells:[{x,z,w:1,h:1}],complete_terrain:true,markers:[m]};},rooms={[goal.section]:terrain(goal.goal),[goal.target]:terrain(goal.reciprocal)};
      const client=api.createClient(async url=>{const section=new URL(url,location.origin).pathname.split('/').at(-1);return section==='release'?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:s.code,sectionId:section,payload:{sectionId:section,region:s.code,section:rooms[section],images:{}}});});
      const targets=await api.verifyGuideExitTargets({client,region:s.code,release,directory,targets:{goal,hasPrior:true}});
      if(!targets)throw Error('Advisory doorway verification failed '+s.sourceId);
      window.advisoryView=api.mount({host:document.querySelector('main'),regionName:s.region,release,directory,client,guideTargets:targets,onBack:()=>{},onLegacy:()=>{}});return advisoryView.open(goal.section);
     },{s,goal});
     await page.locator('[data-guide-objective-pin]').waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await page.evaluate(()=>advisoryView.dispose());
    }
    // Johto's two Radio Tower visits, Goldenrod basement, and Ice Path
    // validate reciprocal doorway identity and distinguish safe original ridge
    // reference walks from ice, locked shutters, or boulder puzzles.
    {
     const rows=[{"id":"johto-radio-first-up-1","spec":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},"title":"Climb the first Radio Tower staircase","note":"After entering in disguise, speak to the guard and defeat the blocking Rocket Grunt when challenged. Climb the eastern staircase to 2F. Confirm the actual floor change; the guard battle state is not inferred.","group":"Radio Tower","targetGroup":"Radio Tower","before":"radio-disguise","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":0},{"id":"johto-radio-first-up-2","spec":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-first-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},"title":"Climb the western stairs from 2F","note":"Battle past the Rocket Grunts as needed, then reach the western stairs to 3F. The original corridor is a reference, not a current-game safe route through trainers.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-1","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":21},{"id":"johto-radio-first-up-3","spec":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F","priorExitId":"johto-radio-first-up-2","priorExit":{"section":"186","target":"187","sourceName":"Radio Tower · 2F","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1}}},"title":"Take the west-side staircase to 4F","note":"Stay on the open side of the third floor, before the Card Key shutter. Take the west-side staircase to 4F; do not cross the locked east-side passage.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-2","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":10},{"id":"johto-radio-first-up-4","spec":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":189,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":188,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F","priorExitId":"johto-radio-first-up-3","priorExit":{"section":"187","target":"188","sourceName":"Radio Tower · 3F","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1}}},"title":"Climb to Petrel’s office","note":"Pass the western 4F encounters, then reach the west staircase to the Director’s office on 5F. Defeat Petrel in the next Guide step.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-3","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":10},{"id":"johto-tunnel-basement-stairs","spec":{"section":"118","target":"201","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · section 201","goal":{"key":"w5","type":"warp","status":"linked","x":25,"z":3,"target":201,"arrival":[27,4],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":27,"z":4,"target":118,"arrival":[25,3],"strictReciprocal":true,"target_warp":5},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod Tunnel 1F"},"title":"Enter the underground basement","note":"From the Goldenrod underground, use the Basement Key on the story door and take the stairs into the lower switch-maze level. Confirm entry before facing Silver. The key’s receipt and the door’s actual state remain separate.","group":"Goldenrod Tunnel","targetGroup":"Goldenrod City","before":"johto-basement-key","after":"johto-tunnel-rival","superseded":["johto-tunnel-rival","johto-tunnel-card","radio-archer"],"walkPoints":0},{"id":"johto-tunnel-warehouse-door","spec":{"section":"201","target":"202","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · Tunnel warehouse","goal":{"key":"w1","type":"warp","status":"linked","x":26,"z":14,"target":202,"arrival":[3,18],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":18,"target":201,"arrival":[26,14],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod City · section 201"},"title":"Open the switch maze’s warehouse door","note":"After the rival encounter, operate the blue, green, red and then purple switches as documented. Clear the guards and go through the door into the warehouse. Exact switch state and puzzle movement are not plotted.","group":"Goldenrod City","targetGroup":"Goldenrod City","before":"johto-tunnel-rival","after":"johto-tunnel-card","superseded":["johto-tunnel-card","radio-archer"],"walkPoints":0},{"id":"johto-radio-return-up-1","spec":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},"title":"Return to the Radio Tower second floor","note":"After receiving the Card Key, re-enter the Radio Tower and climb to 2F. This is the return visit, not the earlier disguise approach.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-tunnel-card","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-radio-return-up-2","spec":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-return-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},"title":"Return to the Radio Tower third floor","note":"Use the western stairs from 2F to reach 3F again. The original corridor is a reference only.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-return-up-1","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":21},{"id":"johto-radio-return-east","spec":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":187,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F"},"title":"Use the Card Key and climb the eastern stairs","note":"Open the shutter with the Card Key and clear the guard before taking the eastern staircase to 4F. Confirm actual access; the locked-door approach cannot be inferred.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-return-up-2","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-radio-east-up-5","spec":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w3","type":"warp","status":"linked","x":23,"z":5,"target":189,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[23,5],"strictReciprocal":true,"target_warp":3},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F"},"title":"Climb the east staircase to Ariana","note":"After defeating Proton, continue via the eastern staircase to the fifth floor. Ariana’s battle is a separate confirmation.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-proton","after":"johto-radio-ariana","superseded":["johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-ice-first-ladder","spec":{"section":"120","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":55,"z":7,"target":237,"arrival":[6,21],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":21,"target":120,"arrival":[55,7],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · 1F"},"title":"Descend Ice Path’s northeast ladder","note":"After collecting Waterfall, speak to the traveler if prompted and take the northeastern ladder to B1F. Neither the initial slide nor the actor state is inferred.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-waterfall","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-boulder-ladder","spec":{"section":"237","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":25,"z":8,"target":238,"arrival":[26,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":26,"z":11,"target":237,"arrival":[25,8],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},"title":"Set the four boulders and descend to B2F","note":"Use Strength to put the four boulders through their floor holes. When the lower ice puzzle is ready, take the northeast ladder to B2F. Do not infer that the puzzle or field move is already available.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-first-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-center-ladder","spec":{"section":"238","target":"239","area":"Ice Path","region":"Johto","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},"title":"Reach the central ladder on the lower ice","note":"Use the fallen boulders as stopping points to reach the center platform, then descend to B3F. Full Heal and the other nearby pickups are separate; exact slide movement is not plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-boulder-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-east-ladder","spec":{"section":"239","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":24,"z":12,"target":238,"arrival":[50,5],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":50,"z":5,"target":239,"arrival":[24,12],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":false,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B3F","priorExitId":"johto-ice-center-ladder","priorExit":{"section":"238","target":"239","sourceName":"Ice Path · B2F","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2}}},"title":"Climb the eastern ladder from B3F","note":"Cross the ordinary rocky ridge to the eastern ladder. The NeverMeltIce detour and breakable rock are optional. The original collision metadata supports the ridge approach, not a current-game walking guarantee.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-center-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":31},{"id":"johto-ice-return-b1","spec":{"section":"238","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":43,"z":22,"target":237,"arrival":[27,40],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":27,"z":40,"target":238,"arrival":[43,22],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},"title":"Return to the southern side of B1F","note":"Follow the eastern ridge and ice patch to the ladder back up toward the southern section of B1F. The TM detour is separate; no exact ice route is plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-east-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-final-ladder","spec":{"section":"237","target":"120","area":"Ice Path","region":"Johto","exitName":"Ice Path · 1F","goal":{"key":"w4","type":"warp","status":"linked","x":6,"z":42,"target":120,"arrival":[55,20],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":55,"z":20,"target":237,"arrival":[6,42],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},"title":"Climb to the Blackthorn-side exit level","note":"Head west toward the final ladder; the optional Iron and hidden Revive use a separate boulder detour. Reach the southeast part of 1F before helping the Kimono Girl. The ice slide is not plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-return-b1","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0}],by=new Map(rows.map(r=>[r.id,r])),Q=require('../v5-map-npc-card.js');
     for(const r of rows){
      const s=r.spec,ref=readFirst(s.area,s.region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',r.id])),previous=by.get(s.priorExitId),prior=previous?Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',previous.id])):null;
      assert(goal,r.id);
      await page.evaluate(async({r,previous,goal,prior})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),names={},groups={},markers={},put=(section,group,label,m)=>{names[section]=label;const ids=groups[group]??=[];if(!ids.includes(section))ids.push(section);const list=markers[section]??=[];if(!list.some(x=>x.key===m.key))list.push(m);},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       for(const x of [r,...(previous?[previous]:[])]){const s=x.spec;put(s.section,x.group,s.sourceName,s.goal);put(s.target,x.targetGroup,s.exitName,s.reciprocal);}
       const directory={names,groups,unit:32},sections=Object.fromEntries(Object.entries(markers).map(([id,m])=>[id,{bounds:[0,0,2,2],complete_terrain:true,walkGridUnit:32,walkGrid:btoa(String.fromCharCode(...new Uint8Array(64*64).fill(1))),cells:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}],markers:m}]));
       const client=api.createClient(async url=>{const section=new URL(url,location.origin).pathname.split('/').at(-1);return section==='release'?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:sections[section],images:{}}});});
       const targets=await api.verifyGuideExitTargets({client,region:'IPKE',release,directory,targets:{goal,prior,hasPrior:true}});if(!targets)throw Error('Johto doorway identity mismatch '+r.id);
       window.johtoPassageView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,guideTargets:targets,onBack:()=>{},onLegacy:()=>{}});return johtoPassageView.open(r.spec.section);
      },{r,previous,goal,prior});
      await page.locator('[data-guide-objective-pin]').waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),r.walkPoints?1:0,r.id);
      await page.evaluate(()=>johtoPassageView.dispose());
     }
    }
    // Each source-reviewed room opens without individual battle pin or path.
    for(const [region,area,group,section,label,id] of [["Kanto","Silph Co.","Silph Co.","1_51","Silph Co. · 5F","npc:kanto:silph-co:5f-team-rocket-grunt-a"],["Kanto","Silph Co.","Silph Co.","1_53","Silph Co. · 7F","npc:kanto:silph-co:7f-team-rocket-grunt-a"],["Kanto","Silph Co.","Silph Co.","1_55","Silph Co. · 9F","npc:kanto:silph-co:9f-team-rocket-grunt-a"],["Kanto","Rocket Game Corner","Rocket Hideout","1_42","Rocket Hideout · B1F","npc:kanto:rocket-game-corner:team-rocket-grunt-2"],["Kanto","Rocket Game Corner","Rocket Hideout","1_45","Rocket Hideout · B4F","npc:kanto:rocket-game-corner:team-rocket-grunt-12"],["Johto","Goldenrod Radio Tower","Radio Tower","186","Radio Tower · 2F","npc:johto:goldenrod-radio-tower:team-rocket-grunt-3-2f"],["Johto","Goldenrod Radio Tower","Radio Tower","187","Radio Tower · 3F","npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-3f"],["Johto","Goldenrod Radio Tower","Radio Tower","188","Radio Tower · 4F","npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-4f"],["Sinnoh","Mt. Coronet","Mt. Coronet","209","Mt. Coronet · 3F","npc:sinnoh:mt-coronet:galactic-grunt-3f-a"],["Sinnoh","Mt. Coronet","Mt. Coronet","216","Mt. Coronet · 1F tunnel room","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-a"],["Johto","Team Rocket HQ","Team Rocket HQ","247","Team Rocket HQ · section 247","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-a"],["Johto","Team Rocket HQ","Team Rocket HQ","248","Team Rocket HQ · section 248","npc:johto:team-rocket-hq:b2f-team-rocket-grunt-a"],["Johto","Team Rocket HQ","Team Rocket HQ","249","Team Rocket HQ · section 249","npc:johto:team-rocket-hq:b3f-team-rocket-grunt-a"],["Hoenn","Aqua Hideout","Aqua Hideout","24_23","Aqua Hideout · 1F","npc:hoenn:aqua-hideout:team-aqua-grunt-1"],["Hoenn","Aqua Hideout","Aqua Hideout","24_24","Aqua Hideout · B1F","npc:hoenn:aqua-hideout:team-aqua-grunt-2"],["Hoenn","Aqua Hideout","Aqua Hideout","24_25","Aqua Hideout · B2F","npc:hoenn:aqua-hideout:team-aqua-grunt-5"],["Hoenn","Magma Hideout","Magma Hideout","24_86","Magma Hideout · 1F","npc:hoenn:magma-hideout:team-magma-grunt-1"],["Hoenn","Magma Hideout","Magma Hideout","24_88","Magma Hideout · 2F room 2","npc:hoenn:magma-hideout:team-magma-grunt-7"],["Hoenn","Magma Hideout","Magma Hideout","24_89","Magma Hideout · 3F room 1","npc:hoenn:magma-hideout:team-magma-grunt-11"],["Hoenn","Magma Hideout","Magma Hideout","24_90","Magma Hideout · 3F room 2","npc:hoenn:magma-hideout:team-magma-grunt-13"],["Hoenn","Magma Hideout","Magma Hideout","24_91","Magma Hideout · 4F","npc:hoenn:magma-hideout:team-magma-grunt-14"],["Hoenn","Seafloor Cavern","Seafloor Cavern","24_28","Seafloor Cavern · Room 1","npc:hoenn:seafloor-cavern:team-aqua-grunt-1"],["Johto","Goldenrod Tunnel","Goldenrod City","201","Goldenrod City · section 201","npc:johto:goldenrod-tunnel:team-rocket-grunt-5"],["Johto","Goldenrod Tunnel","Goldenrod City","202","Goldenrod City · Tunnel warehouse","npc:johto:goldenrod-tunnel:team-rocket-grunt-11"],["Hoenn","Mt. Pyre","Mt. Pyre","24_22","Mt. Pyre · Summit","npc:hoenn:mt-pyre:team-aqua-grunt-a"],["Kanto","Rocket Warehouse","Rocket Warehouse","1_114","Rocket Warehouse · Rocket Warehouse","npc:kanto:rocket-warehouse:team-rocket-grunt-1"],["Sinnoh","Lake Verity","Lake Verity","312","Lake Verity · section 312","npc:sinnoh:lake-verity:galactic-grunt-1-area"]]){
     const Q=require('../v5-map-npc-card.js'),ref=readFirst(area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id]));
     assert.equal(goal?.section,section);
     await page.evaluate(({region,group,section,label,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),code=api.codes[region],unit=['Kanto','Hoenn'].includes(region)?1:32,directory={names:{[section]:label},groups:{[group]:[section]},unit},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      if(api.guideRoomSection(directory,goal)!==section)throw Error('Reviewed room mismatch');
      const terrain={bounds:[0,0,2,2],complete_terrain:true,cells:unit===1?[{x:0,z:0,w:2,h:2}]:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}],markers:[]};
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:terrain,images:{}}}));
      window.floorRoomView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return floorRoomView.open(section);
     },{region,group,section,label,goal});
     await page.locator('[data-guide-room-reference]').waitFor();await page.locator('h2').filter({hasText:new RegExp(' · '+section+'$')}).waitFor({state:'attached'});
     assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
     await page.evaluate(()=>floorRoomView.dispose());
    }
    // Shared original scene stays visual without guessing which individual battle tile is active.
    {
     const Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),route=require('../routes/sinnoh-spear-pillar.json'),ref=readFirst('Spear Pillar','Sinnoh'),section='220';
     const key=JSON.stringify([route.id,'trainers','npc:sinnoh:spear-pillar:galactic-grunt-1']),loc=C.guideMapStepLocation(route,{keys:[key],action:{kind:'trainers',key}}),goal=Q.guideObjectiveDescriptor(ref,key);assert.deepEqual(goal,Q.guideObjectiveDescriptor(ref,loc.goal));
     const markers=[{key:'o0',type:'object',script:6,graphics:125,x:30,z:48},{key:'o3',type:'object',script:6,graphics:124,x:32,z:48}];
     await page.evaluate(({section,goal,markers})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:goal.label},groups:{'Spear Pillar':[section]},unit:32},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds:[0,0,2,2],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}],markers},images:{}}}));
      window.spearScene=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return spearScene.open(section);
     },{section,goal,markers});
     await page.getByText(/same documented double battle/).waitFor();
     assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path],[data-guide-scene-trigger]').count(),0);
     await page.evaluate(()=>spearScene.dispose());
    }
    {
     const Q=require('../v5-map-npc-card.js'),ref=readFirst('Saffron City','Kanto'),section='14_2',goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms','dojo-choice']));
     const rows=['object5','object6'].map(key=>storyActors.find(r=>r.code==='BPRE'&&r.section===section&&r.key===key)),markers=rows.map(r=>regionalMarkerAnnotation('BPRE',section,r));assert(markers.every(m=>m.referenceGift&&m.referenceMapOnly));
     await page.evaluate(({section,goal,markers})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:'Saffron City · Fighting Dojo'},groups:{'Saffron City':[section]},unit:1},json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'BPRE',sectionId:section,payload:{sectionId:section,region:'BPRE',section:{bounds:[0,0,13,15],complete_terrain:true,cells:[{x:0,z:0,w:13,h:15}],markers},images:{}}}));
      window.dojoChoiceRoom=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return dojoChoiceRoom.open(section);
     },{section,goal,markers});
     await page.getByText(/choose either Hitmonlee or Hitmonchan/).waitFor();
     assert.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
     for(let i=0;i<rows.length;i++){const b=page.getByRole('button',{name:'Inspect '+rows[i].name,exact:true});await b.waitFor();await b.focus();await b.press('Enter');await read(new RegExp(rows[i].name+'[\\s\\S]+optional alternative'));}
     await page.evaluate(()=>dojoChoiceRoom.dispose());
    }
    // All four Psyduck markers open one source-reviewed interaction. Only
    // the complete group receives a Guide pin; a stale member must not route.
    {
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),section='362',area='Route 210',region='Sinnoh',ref=readFirst(area,region),npc='interaction:sinnoh:route-210:psyduck-roadblock';
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),markers=R.regionalActorRecords.filter(r=>r.npcId===npc).map(r=>regionalMarkerAnnotation('CPUE',section,r));
     assert(goal&&markers.length===4);assert.equal(Q.guideObjectiveMarker(goal,section,markers).key,'o19');
     for(const stale of [false,true]){
      await page.evaluate(({area,section,markers,goal,stale})=>{
       document.querySelector('main').replaceChildren();
       const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:32},bounds=[17,18,18,19];
       const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>{
        if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
        return json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds,complete_terrain:true,cells:[{x:17,z:18}],markers:stale?markers.slice(0,-1):markers},images:{}}});
       });
       window.psyduckView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});
       return psyduckView.open(section);
      },{area,section,markers,goal,stale});
      await page.getByRole('heading',{name:'Route 210 · 362'}).waitFor();
      const buttons=page.getByRole('button',{name:'Inspect Psyduck (group obstruction)',exact:true});
      await buttons.first().waitFor();assert.equal(await buttons.count(),stale?3:4);
      if(!stale)await page.locator('[data-guide-objective-pin]').waitFor();
      else assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);
      assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      await buttons.first().focus();await buttons.first().press('Enter');await read(/Psyduck[\s\S]+SecretPotion/);
      await page.evaluate(()=>psyduckView.dispose());
     }
    }
    // The actual Contest Hall / Vista Lighthouse groups resolve the city's
    // exact canonical actor through a narrow, region-scoped reference alias.
    for(const [area,section,npc,name,body] of [
     ['Contest Hall','117','interaction:sinnoh:hearthome-city:fantina-contest','Fantina (Contest Hall)',/before challenging her Gym/],
     ['Vista Lighthouse','164','interaction:sinnoh:sunyshore-city:volkner-lighthouse','Volkner (Vista Lighthouse)',/before visiting the Gym/]
    ]){
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),ref=readFirst(area,'Sinnoh');
     assert(ref.mapReferenceAlias&&ref.requestedArea===area);
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),r=R.regionalActorRecords.find(r=>r.npcId===npc),marker=regionalMarkerAnnotation('CPUE',section,r);
     assert(goal&&marker.referenceMapOnly);assert.equal(goal.section,section);
     await page.evaluate(({area,section,marker,goal})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:32};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[marker]},images:{}}}));
      window.storyRoomView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});
      return storyRoomView.open(section);
     },{area,section,marker,goal});
     await page.getByRole('heading',{name:area+' · '+section}).waitFor();
     await page.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     const button=page.getByRole('button',{name:'Inspect '+name,exact:true});
     await button.waitFor();await button.focus();await button.press('Enter');await read(body);
     await page.evaluate(()=>storyRoomView.dispose());
    }
    // Hoenn's character-dependent rooms expose both reference views, not an
    // inferred active house. Johto groups have one objective and selected card.
    {
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),area='Littleroot Town',region='Hoenn',npc='interaction:hoenn:littleroot-town:opening-wall-clock',ref=readFirst(area,region);
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),rows=R.regionalActorRecords.filter(r=>r.npcId===npc);
     const markers=Object.fromEntries(rows.map(r=>[r.section,regionalMarkerAnnotation(r.code,r.section,r)]));
     assert.equal(goal.variantMembers.length,2);
     await page.evaluate(({area,goal,markers})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'1_1':'Littleroot Town · Brendan’s house 2F','1_3':'Littleroot Town · May’s house 2F'},groups:{[area]:['1_1','1_3']},unit:1};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const section=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:'BPEE',sectionId:section,payload:{sectionId:section,region:'BPEE',section:{bounds:[0,0,9,9],complete_terrain:true,cells:[{x:0,z:0,w:9,h:9}],markers:[markers[section]]},images:{}}});});
      window.clockView=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});
      return clockView.open('1_1');
     },{area,goal,markers});
     await page.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     const picker=page.getByLabel('Browse sections in this area');assert.match(await picker.innerText(),/Reference view/);
     await picker.selectOption('1_3');await page.getByRole('heading',{name:'Littleroot Town · May’s house 2F · 1_3'}).waitFor();
     await page.locator('[data-guide-objective-pin]').waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     const b=page.getByRole('button',{name:'Inspect Wall clock (player’s room)',exact:true});await b.focus();await b.press('Enter');await read(/Set the clock upstairs/);
     await page.evaluate(()=>clockView.dispose());
    }
    for(const [section,suffix,name,pattern,count] of [['248','electrode-signal','Electrode (signal shutdown)',/Resolve all three Electrode encounters/,3],['249','password-grunts','Password Grunt (Rocket HQ)',/acquire both passwords/,2]]){
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),area='Team Rocket HQ',ref=readFirst(area,'Johto'),npc='interaction:johto:team-rocket-hq:'+suffix;
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),markers=R.regionalActorRecords.filter(r=>r.npcId===npc).map(r=>regionalMarkerAnnotation('IPKE',section,r));assert.equal(goal.sharedMembers.length,count);
     for(const stale of [false,true]){
      await page.evaluate(({area,section,goal,markers,stale})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit:32};
       const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:{bounds:[0,0,2,1],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0}],markers:stale?markers.slice(1):markers},images:{}}}));
       window.rocketSceneView=api.mount({host:document.querySelector('main'),regionName:'Johto',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});return rocketSceneView.open(section);
      },{area,section,goal,markers,stale});
      await page.getByRole('heading',{name:area+' · '+section}).waitFor();
      const b=page.getByRole('button',{name:'Inspect '+name,exact:true});await b.first().waitFor();assert.equal(await b.count(),stale?count-1:count);
      if(!stale)await page.locator('[data-guide-objective-pin]').waitFor();else assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);
      assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await b.first().focus();await b.first().press('Enter');await read(pattern);
      await page.evaluate(()=>rocketSceneView.dispose());
     }
    }
    // Four original Aqua actors are one summit story sequence, not four inferred wins.
    {
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),area='Mt. Pyre',section='24_22',label='Mt. Pyre · Summit',ref=readFirst(area,'Hoenn'),npc='interaction:hoenn:mt-pyre:aqua-summit-approach';
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),markers=R.regionalActorRecords.filter(r=>r.npcId===npc).map(r=>regionalMarkerAnnotation('BPEE',section,r));assert.equal(goal.sharedMembers.length,4);
     for(const stale of [false,true]){
      await page.evaluate(({area,section,label,goal,markers,stale})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[area]:[section]},unit:1};
       const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'BPEE',sectionId:section,payload:{sectionId:section,region:'BPEE',section:{bounds:[0,0,40,32],complete_terrain:true,cells:[{x:0,z:0,w:40,h:32}],markers:stale?markers.slice(1):markers},images:{}}}));
       window.pyreScene=api.mount({host:document.querySelector('main'),regionName:'Hoenn',release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});return pyreScene.open(section);
      },{area,section,label,goal,markers,stale});
      await page.getByRole('heading',{name:label+' · '+section}).waitFor();
      const b=page.getByRole('button',{name:'Inspect Team Aqua Grunt (summit approach)',exact:true});await b.first().waitFor();assert.equal(await b.count(),stale?3:4);
      if(!stale)await page.locator('[data-guide-objective-pin]').waitFor();else assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);
      assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await b.first().focus();await b.first().press('Enter');await read(/Defeat the Aqua Grunts needed to reach the summit elders/);await page.evaluate(()=>pyreScene.dispose());
     }
    }
    // The actual physical directory groups can differ from canonical cards.
    // Clicking a reviewed subgroup marker must request exactly its own area.
    for(const [code,region,section,group,label,area,key,kind,id,pattern] of [
     ['CPUE','Sinnoh','569','Galactic HQ','Galactic HQ · Hall','Team Galactic HQ','o3','npcs','interaction:sinnoh:team-galactic-hq:looker-hall',/Reach the hall after the Galactic Key gate/],
     ['BPEE','Hoenn','19_0','Route 112','Route 112 · section 19_0','Route 112','object0','npcs','interaction:hoenn:route-112:cable-car-attendant',/talk to the attendant to ride to Mt. Chimney/],
     ['CPUE','Sinnoh','494','Galactic HQ','Galactic HQ · Control room','Team Galactic HQ','b3','npcs','interaction:sinnoh:team-galactic-hq:release-switch',/Battle Saturn first[\s\S]+release all three captive lake Pokémon/],
     ['CPUE','Sinnoh','143','Veilstone City','Veilstone City · Galactic warehouse','Galactic Warehouse','o1','items','hm-fly',/HM - Fly[\s\S]+Visible pickup/],
     ['CPUE','Sinnoh','310','Galactic HQ','Galactic HQ · B2F','Galactic Warehouse','o2','items','tm-muddy-water',/TM - Muddy Water[\s\S]+Visible pickup/],
     ['CPUE','Sinnoh','310','Galactic HQ','Galactic HQ · B2F','Galactic Warehouse','o5','items','galactic-key',/Galactic Key[\s\S]+Visible pickup/],
     ['CPUE','Sinnoh','379','Grand Lake','Grand Lake · section 379','Route 213','b0','items','max-revive-bin',/Max Revive[\s\S]+Hidden item[\s\S]+Northeast bungalow bin[\s\S]+Rock Climb/],
     ['CPUE','Sinnoh','433','Solaceon Town','Solaceon Town','Solaceon Ruins','o20','items','rare-candy',/Rare Candy[\s\S]+Visible pickup[\s\S]+Maniac Tunnel/],
     ['IPKE','Johto','182','Goldenrod City','Bike Shop','Goldenrod City','o0','items','bike',/Bike Shop owner[\s\S]+Bicycle/],
     ['IPKE','Johto','39','Route 35','Route 35','Route 35','b2','items','nugget',/Nugget[\s\S]+Hidden item[\s\S]+Across pond north of tree[\s\S]+Surf/],
     ['CPUE','Sinnoh','395','Route 222','Route 222','Route 222','o8','trainers','npc:sinnoh:route-222:officer-thomas-night',/Officer Thomas \(Night\)[\s\S]+Battle[\s\S]+Listed reward/],
     ['BPRE','Kanto','1_109','Berry Forest','Berry Forest','Berry Forest','object0','items','iapapa-berry',/Lostelle[\s\S]+Iapapa Berry/],
     ['CPUE','Sinnoh','448','Celestic Town','Celestic Town · section 448','Celestic Town','o1','items','analog-watch',/Black Belt \(Analog Watch\)[\s\S]+Analog Watch/],
     ['CPUE','Sinnoh','358','Route 209','Route 209 · Lost Tower 2F','Lost Tower','o0','items','oval',/Oval Stone[\s\S]+Visible pickup/],
     ['CPUE','Sinnoh','358','Route 209','Route 209 · Lost Tower 2F','Lost Tower','o1','trainers','npc:sinnoh:lost-tower:youngster-oliver',/Youngster Oliver[\s\S]+Battle/],
     ['BPRE','Kanto','1_75','Pokémon League','Pokémon League · Lorelei’s room','Indigo Plateau','object0','trainers','npc:kanto:indigo-plateau:elite-four-lorelei-area',/Elite Four Lorelei[\s\S]+Battle/]
    ]){
     const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),ref=readFirst(area,region),r=[...R.regionalRecords,...R.regionalActorRecords].find(r=>r.code===code&&r.section===section&&r.key===key&&r.area===area);
     const marker=regionalMarkerAnnotation(code,section,{...r,...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{}),...(r.originalName?{nativeItemName:r.originalName}:{})}),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,kind,id]));
     // Oliver's unresolved current roster is a valid clickable reference, not a Guide objective.
     assert.equal(marker.referenceCandidate,true,id+' exact native marker');if(id==='npc:sinnoh:lost-tower:youngster-oliver')assert.equal(goal,null);else assert(goal,id);const unit=code==='BPRE'?1:32;
     await page.evaluate(({code,region,section,group,label,marker,goal,unit})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[group]:[section]},unit};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const outside=['433','39','395'].includes(section),bx=outside?Math.floor(marker.x/32):0,bz=outside?Math.floor(marker.z/32):0;
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds:unit===1?[0,0,12,12]:[bx,bz,bx+1,bz+1],complete_terrain:true,cells:[{x:bx,z:bz,w:unit===1?12:1,h:unit===1?12:1}],markers:[marker]},images:{}}}));
      window.scopeView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{goal},onBack:()=>{},onLegacy:()=>{}});return scopeView.open(section);
     },{code,region,section,group,label,marker,goal,unit});
     if(goal)await page.locator('[data-guide-objective-pin]').waitFor();else assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);
     if(marker.referenceMapOnly===true)assert.equal(await page.locator('[data-guide-reference-path]').count(),0,id);
     const b=page.getByRole('button',{name:'Inspect '+r.name,exact:true});await b.waitFor();await b.focus();await b.press('Enter');await read(pattern);
     await page.evaluate(()=>scopeView.dispose());
    }
    // The original captive sprite and facing machine interaction are two
    // co-located records for the same card, never two completion objectives.
    {
     const R=require('../beta-map-content-links.cjs'),section='494',label='Galactic HQ · Control room',area='Galactic HQ',records=R.regionalActorRecords.filter(r=>r.npcId==='interaction:sinnoh:team-galactic-hq:captive-azelf');assert.equal(records.length,2);
     const markers=records.map(r=>regionalMarkerAnnotation('CPUE',section,r));
     await page.evaluate(({area,section,label,markers})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[area]:[section]},unit:32};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:'CPUE',sectionId:section,payload:{sectionId:section,region:'CPUE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers},images:{}}}));
      window.captiveView=api.mount({host:document.querySelector('main'),regionName:'Sinnoh',release,directory,client,onBack:()=>{},onLegacy:()=>{}});return captiveView.open(section);
     },{area,section,label,markers});
     const b=page.getByRole('button',{name:'Inspect Azelf (containment machine)',exact:true});await b.first().waitFor();assert.equal(await b.count(),2);
     for(let i=0;i<2;i++){await b.nth(i).focus();await b.nth(i).press('Enter');await read(/Defeat Saturn[\s\S]+press the release switch/);}
     assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);await page.evaluate(()=>captiveView.dispose());
    }
    // Moving story actors use a validated room reference, never the
    // staging tile, a walking line or a guessed current game state.
    for(const [code,region,area,id,section,group,label] of [
     ['BPRE','Kanto','Route 25','bill-ticket','30_0','Route 25','Route 25 · section 30_0'],
     ['IPKE','Johto','Cherrygrove City','johto-route29-rival','67','Cherrygrove City','Cherrygrove City'],
     ['IPKE','Johto','Goldenrod Radio Tower','johto-rainbow-wing','190','Radio Tower','Radio Tower · observation deck'],
     ['IPKE','Johto',"Dragon's Den",'johto-rising-badge','288','Dragon’s Den','Dragon’s Den · Shrine'],
     ['CPUE','Sinnoh','Twinleaf Town','sinnoh-parcel','414','Twinleaf Town','Twinleaf Town · Player’s house 1F'],
     ['CPUE','Sinnoh','Lake Verity','sinnoh-lake-intro','311','Lake Verity','Lake Verity · section 311'],
     ["CPUE","Sinnoh","Jubilife City","jubilife-coupon-1","3","Jubilife City","Jubilife City"],
     ["CPUE","Sinnoh","Jubilife City","jubilife-coupon-2","3","Jubilife City","Jubilife City"],
     ["CPUE","Sinnoh","Jubilife City","jubilife-coupon-3","3","Jubilife City","Jubilife City"],
     ["CPUE","Sinnoh","Jubilife City","jubilife-poketch-president","3","Jubilife City","Jubilife City"],
     ["BPRE","Kanto","Rocket Game Corner","hideout-scope","1_45","Rocket Hideout","Rocket Hideout · B4F"],
     ["CPUE","Sinnoh","Floaroma Meadow","meadow-works-key","256","Floaroma Meadow","Floaroma Meadow · section 256"],
     ["CPUE","Sinnoh","Floaroma Meadow","meadow-grunt-first","256","Floaroma Meadow","Floaroma Meadow · section 256"],
     ["CPUE","Sinnoh","Floaroma Meadow","meadow-grunt-second","256","Floaroma Meadow","Floaroma Meadow · section 256"],
     ["IPKE","Johto","Ecruteak City","ecruteak-rocket-scene","86","Ecruteak City","Ecruteak City · section 86"],
     ["BPEE","Hoenn","Slateport City","slateport-aqua-first","9_8","Slateport City","Slateport City · Oceanic Museum 2F"],
     ["BPEE","Hoenn","Slateport City","slateport-aqua-second","9_8","Slateport City","Slateport City · Oceanic Museum 2F"],
     ["BPEE","Hoenn","Seafloor Cavern","seafloor-archie-scene","24_36","Seafloor Cavern","Seafloor Cavern · Room 9"],
     ["BPRE", "Kanto", "Route 22", "late-rival-scene", "3_41", "Route 22", "Route 22"],
     ["CPUE", "Sinnoh", "Jubilife City", "jubilife-galactic-scene", "3", "Jubilife City", "Jubilife City"],
     ["IPKE", "Johto", "Bell Tower", "ho-oh-roof-scene", "340", "Bell Tower", "Bell Tower · Roof"],
     ["BPEE", "Hoenn", "Mossdeep City", "npc:hoenn:mossdeep-city:gym-leader-tate-and-liza", "14_0", "Mossdeep City", "Mossdeep City · Gym"],
     ["IPKE", "Johto", "Route 37", "npc:johto:route-37:twins-tori-til", "41", "Route 37", "Route 37"],
     ["CPUE", "Sinnoh", "Route 210", "npc:sinnoh:route-210:double-team-zac-jen", "363", "Route 210", "Route 210"],
     ["BPRE", "Kanto", "Route 8", "npc:kanto:route-8:twins-eli-anne", "3_26", "Route 8", "Route 8"],
    ]){
     const Q=require('../v5-map-npc-card.js'),ref=readFirst(area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms',id]));assert(goal);
     await page.evaluate(({code,region,section,group,label,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:Object.fromEntries((goal.pairLabelSections?.split('|')||[section]).map(id=>[id,label])),groups:{[group]:goal.pairLabelSections?.split('|')||[section]},unit:['Kanto','Hoenn'].includes(region)?1:32};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const actor={key:goal.appearanceKey,type:'object',script:goal.appearanceScript,graphics:goal.appearanceGraphics,x:goal.appearanceX,z:goal.appearanceZ,...(goal.appearanceNativeTrainerName?{nativeTrainerName:goal.appearanceNativeTrainerName,nativeTrainerClass:goal.appearanceNativeTrainerClass}:{}),...(goal.appearanceMovement===undefined?{}:{movement:goal.appearanceMovement,flag:goal.appearanceFlag})};
      const sprite={src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=',w:16,h:16};
      const alt=goal.alternateKey?{key:goal.alternateKey,type:'object',script:goal.alternateScript,graphics:goal.alternateGraphics,x:goal.alternateX,z:goal.alternateZ,...(goal.alternateNativeTrainerName?{nativeTrainerName:goal.alternateNativeTrainerName,nativeTrainerClass:goal.alternateNativeTrainerClass}:{})}:null;
      const trigger=goal.triggerKey?{type:'coordinate',key:goal.triggerKey,script:goal.triggerScript,variable:goal.triggerVariable,value:goal.triggerValue,x:goal.triggerX,z:goal.triggerZ,width:goal.triggerWidth,length:goal.triggerLength}:null;
      const markers=[actor,alt,trigger].filter(Boolean),sprites={[goal.appearanceGraphics]:sprite,...(alt?{[goal.alternateGraphics]:sprite}:{})};
      const soup=goal.appearanceGiftId||goal.id==='jubilife-galactic-scene'?{bounds:[4,23,6,25],cells:[{x:4,z:23},{x:5,z:23},{x:4,z:24},{x:5,z:24}]}:goal.triggerKey==='c1'?{bounds:[16,12,18,13],cells:[{x:16,z:12},{x:17,z:12}]}:goal.triggerKey==='c0'?{bounds:[0,0,2,2],cells:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}]}:directory.unit===1?{bounds:[0,0,30,46],cells:[{x:0,z:0,w:30,h:46}]}:{bounds:[0,0,3,2],cells:[{x:0,z:0}]};
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{...soup,complete_terrain:true,markers},images:{},sprites:{[code]:sprites}}}));
      window.sceneRoomView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return sceneRoomView.open(section);
     },{code,region,section,group,label,goal});
     await page.getByText(goal.roomOnly?'Reference room; current access and exact walking path unverified.':'Moving story scene; exact position and walk unverified.',{exact:false}).waitFor();
     await page.getByAltText(goal.appearanceName+' · original map appearance',{exact:true}).first().waitFor();
     if(goal.alternateName)await page.getByAltText(goal.alternateName+' · original map appearance',{exact:true}).last().waitFor();
     assert.equal(await page.locator('[data-guide-scene-appearance]').count(),goal.alternateName?2:1);
     if(goal.triggerKey){
      const band=page.locator('[data-guide-scene-trigger]');await band.waitFor();
      const origin=goal.id==='jubilife-galactic-scene'?[128,736]:goal.triggerKey==='c1'?[512,384]:[0,0];
      assert.equal(Number(await band.getAttribute('x')),goal.triggerX-origin[0]+.1);
      assert.equal(Number(await band.getAttribute('y')),goal.triggerZ-origin[1]+.1);
      assert.equal(Number(await band.getAttribute('height')),goal.triggerLength-.2);
     }else assert.equal(await page.locator('[data-guide-scene-trigger]').count(),0);

     if(goal.alternateKey)assert.equal(await page.getByRole('button',{name:'Inspect '+goal.alternateKey,exact:true}).count(),0);
     assert.equal(await page.getByRole('button',{name:'Inspect '+goal.appearanceKey,exact:true}).count(),0);
     assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.evaluate(()=>sceneRoomView.dispose());
    }
    // Source-listed pickups and gifts open the documented room without guessing a native tile.
    for(const [code,region,area,section,label,id='hm-defog'] of [['BPRE','Kanto','Pokémon Tower','1_88','Pokémon Tower · 1F'],['BPEE','Hoenn','Rusturf Tunnel','24_4','Rusturf Tunnel · section 24_4'],['CPUE','Sinnoh','Oreburgh City','476','Oreburgh City · Pokémon Center B1F','center-pal'],['BPRE','Kanto','Sevault Canyon','42_0','Sevault Canyon · section 42_0','lucky-punch'],['BPEE','Hoenn','Lilycove City','13_5','Lilycove City · Contest Hall','ribbon-beauty-master']]){
     const Q=require('../v5-map-npc-card.js'),ref=readFirst(area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id]));assert(goal&&goal.roomOnly);
     await page.evaluate(({code,region,area,section,label,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:label},groups:{[area]:[section]},unit:region==='Sinnoh'?32:1},bounds=directory.unit===32?[0,0,1,1]:[0,0,20,20];
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],markers:[]},images:{}}}));
      window.defogRoomView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{goal,roomRelease:release},onBack:()=>{},onLegacy:()=>{}});return defogRoomView.open(section);
     },{code,region,area,section,label,goal});
     await page.getByText('Reference room; current access and exact walking path unverified.',{exact:false}).waitFor();
     assert.equal(await page.locator('[data-guide-objective-pin]').count(),0);
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     assert.equal(await page.locator('[data-guide-scene-appearance]').count(),0);
     await page.evaluate(()=>defogRoomView.dispose());
    }
    // Exact reviewed multi-room routes and original League lift transfers. Build
    // canonical endpoint cards with synthetic walked terrain, not private art.
    for(const [code,region,area,unit,ids,labels,bounds,doors,first,last,group=area,liftZ=null] of [
     ['BPRE','Kanto','S.S. Anne',1,['1_10','1_5','1_6','1_19'],['S.S. Anne · Kitchen','S.S. Anne · 1F corridor','S.S. Anne · 2F corridor','S.S. Anne · 2F room 2'],[[0,0,16,16],[0,0,32,23],[0,0,32,15],[0,0,10,10]],[[['w0',7,1],['w1',2,18]],[['w0',3,8],['w0',2,2]],[['w4',10,10],['w0',4,7]]],['items','pecha-berry-7'],['items','stardust-10']],
     ['BPRE','Kanto','S.S. Anne',1,['1_13','1_5','1_6','1_19'],['S.S. Anne · 1F room 2','S.S. Anne · 1F corridor','S.S. Anne · 2F corridor','S.S. Anne · 2F room 2'],[[0,0,10,10],[0,0,32,22],[0,0,32,15],[0,0,10,10]],[[['w0',2,1],['w7',8,10]],[['w0',3,8],['w0',2,2]],[['w4',10,10],['w0',4,7]]],['items','tm-submission-1'],['items','stardust-10']],
     ['BPRE','Kanto','S.S. Anne',1,['1_19','1_6','1_5','1_13'],['S.S. Anne · 2F room 2','S.S. Anne · 2F corridor','S.S. Anne · 1F corridor','S.S. Anne · 1F room 2'],[[0,0,10,10],[0,0,32,15],[0,0,32,22],[0,0,10,10]],[[['w0',4,7],['w4',10,10]],[['w0',2,2],['w0',3,8]],[['w7',8,10],['w0',2,1]]],['items','stardust-10'],['items','tm-submission-1']],
     ['CPUE','Sinnoh','Old Chateau',32,['296','295','298','299'],['Old Chateau · Dining area','Old Chateau · section 295','Old Chateau · Corridor','Old Chateau · Back west room'],[[0,0,2,1],[0,0,1,1],[0,0,2,1],[0,0,1,1]],[[['w0',19,11],['w2',9,5]],[['w3',9,2],['w0',19,5]],[['w1',4,2],['w0',4,7]]],['items','rare-candy'],['items','dread-plate']],
     ['BPEE','Hoenn','Ever Grande City',1,['16_0','16_5','16_1'],['Ever Grande City · section 16_0','Ever Grande City · section 16_5','Ever Grande City · section 16_1'],[[0,0,13,14],[0,0,11,13],[0,0,13,14]],[[['w1',6,2],['w0',5,12]],[['w1',5,2],['w0',6,13]]],['trainers','npc:hoenn:ever-grande-city:elite-four-sidney'],['trainers','npc:hoenn:ever-grande-city:elite-four-phoebe']],
     ['BPRE','Kanto','Indigo Plateau',1,['1_77','1_78'],['Pokémon League · Agatha’s room','Pokémon League · Lance’s room'],[[0,0,13,13],[0,0,28,24]],[[['w1',6,2],['w0',23,13]]],['trainers','npc:kanto:indigo-plateau:elite-four-agatha-area'],['trainers','npc:kanto:indigo-plateau:elite-four-lance-area'],'Pokémon League'],
     ['CPUE','Sinnoh','Pokémon League',32,['177','178','179'],['Pokémon League · Aaron room','Pokémon League · Elevator to Bertha','Pokémon League · Bertha room'],[[0,0,1,1],[0,0,1,1],[0,0,1,1]],[[['w0',8,2],['w1',4,15]],[['w0',4,2],['w1',8,11]]],['trainers','npc:sinnoh:pokemon-league:elite-four-aaron'],['trainers','npc:sinnoh:pokemon-league:elite-four-bertha'],'Pokémon League',11]
    ]){
     const ref=readFirst(area,region),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
     const prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...first])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...last]));
     assert(prior&&goal);assert.equal(prior.section,ids[0]);assert.equal(goal.section,ids.at(-1));
     const rooms=Object.fromEntries(ids.map((id,index)=>{const b=bounds[index];return [id,{bounds:b,complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc((b[2]-b[0])*(b[3]-b[1])*unit*unit,3).toString('base64'),cells:[{x:0,z:0,w:b[2],h:b[3]}],markers:[]}]}));
     const annotate=(d,kind,id)=>{const r=(kind==='items'?R.regionalRecords:R.regionalActorRecords).find(x=>x.code===code&&x.section===d.section&&x.key===d.key&&(kind==='items'?x.id:x.trainerId)===id);assert(r);return regionalMarkerAnnotation(code,d.section,{...r,...(kind==='items'?{nativeItemName:r.originalName||r.name}:{nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'})})};
     rooms[ids[0]].markers.push(annotate(prior,...first));rooms[ids.at(-1)].markers.push(annotate(goal,...last));
     for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
     if(area==='S.S. Anne'&&ids[0]==='1_10')rooms['1_5'].markers.push({key:'w4',type:'warp',status:'linked',x:3,z:20,target:'1_10',arrival:[7,1]});
     if(liftZ!==null){rooms[ids[1]].markers.push({type:'coordinate',key:'c0',x:4,z:liftZ,width:1,length:1,script:3,variable:16384,value:0});rooms[ids[1]].walkGrid=Buffer.alloc(1024).toString('base64');}
     const directory={names:Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),groups:{[group]:ids},unit},release='a'.repeat(64);
     const fixturePlan=await V.planGuidePortalConnection({client:{async section(_,id){return {section:rooms[id]}}},region:code,release,directory,targets:{goal,prior},matcher:Q.guideObjectiveMarker});assert(fixturePlan);assert.deepEqual(fixturePlan.rooms?fixturePlan.rooms.map(r=>r.section):[fixturePlan.from,fixturePlan.to],ids);
     await page.evaluate(async ({code,region,ids,rooms,release,directory,goal,prior})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});
      });
      const portalJourney=await api.planGuidePortalConnection({client,region:code,release,directory,targets:{goal,prior}});
      window.reviewedCorridorView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{goal,prior,portalJourney},onBack:()=>{},onLegacy:()=>{}});
      return reviewedCorridorView.open(ids[0]);
     },{code,region,ids,rooms,release,directory,goal,prior});
     for(let i=0;i<ids.length;i++){
      await page.locator('[data-guide-objective-pin]').waitFor();
      if(liftZ!==null&&i===1){
       assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
       await page.getByText('Original platform lift transfer; current activation and access unverified. No walking line is drawn.',{exact:true}).waitFor();
      }else{
       const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});
       assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
      }
      if(i+1<ids.length){
       // The original directory retains its generic section names; the player
       // sees the separately reviewed League room and hallway display names.
       const leagueLabels={'16_5':'Ever Grande City · League hall 1','16_1':'Ever Grande City · League · Phoebe’s room'};
       const nextLabel=code==='BPEE'&&area==='Ever Grande City'?leagueLabels[ids[i+1]]:labels[i+1];
       assert(nextLabel);
       await page.getByRole('button',{name:'Open '+nextLabel,exact:true}).click();
       if(code==='BPEE'&&area==='Ever Grande City')await page.waitForFunction(id=>document.querySelector('[aria-label="Browse sections in this area"]')?.value===id,ids[i+1]);
      }
     }
     assert.match(await page.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next objective/);
     await page.evaluate(()=>reviewedCorridorView.dispose());
    }
    // A new Solaceon Defog objective starts at the actual entrance and can
    // follow all six reciprocal stairs. The next line is a local reference,
    // not a claimed player position or a line across a portal.
    {
     const area='Solaceon Ruins',region='Sinnoh',code='CPUE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
     const ids=['433','226','229','231','237','239','238','240'],labels=ids.map((id,i)=>i?area+' · section '+id:'Solaceon Town'),doors=[[['w8',595,655],['w0',5,11]],[['w1',6,3],['w0',4,3]],[['w1',4,10],['w0',6,10]],[['w1',6,3],['w1',4,10]],[['w0',4,3],['w1',6,3]],[['w0',2,3],['w1',6,3]],[['w2',4,10],['w0',8,3]]];
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','hm-defog'])),release='a'.repeat(64),directory={unit:32,names:Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),groups:{[area]:ids.slice(1),'Solaceon Town':['433']}};
     const rooms=Object.fromEntries(ids.map((id,i)=>{const bounds=i?[0,0,1,1]:[17,20,19,21],[x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return [id,{bounds,complete_terrain:true,cells:[{x,z,w,h}],walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),markers:[]}]}));
     for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
     const row=R.regionalRecords.find(x=>x.code===code&&x.section==='240'&&x.id==='hm-defog');rooms['240'].markers.push(regionalMarkerAnnotation(code,'240',row));
     await page.evaluate(async ({code,region,rooms,release,directory,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const targets={goal,hasPrior:false},entranceJourney=await api.planGuideEntranceConnection({client,region:code,release,directory,targets});
      window.solaceonWalk=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names['240'],id:'240',release},guideTargets:{...targets,entranceJourney},onBack:()=>{},onLegacy:()=>{}});
     },{code,region,rooms,release,directory,goal});
     for(let i=1;i<ids.length;i++){
      await page.locator('[data-guide-objective-pin]').waitFor();
      assert.equal(await page.getByLabel('Browse sections in this area').inputValue(),ids[i]);
      const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
      if(i+1<ids.length)await page.getByRole('button',{name:'Open '+area+' · '+(i===6?'Deep chamber':'Main chamber '+i),exact:true}).click();
     }
     assert.match(await page.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next objective/);
     await page.evaluate(()=>solaceonWalk.dispose());
     // The same reviewed route tree returns from Defog toward the moving
     // shard giver. Show the five supported local lines, then only his
     // original reference in the final chamber.
     const green=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','green-shard']));
     const giver=R.regionalActorRecords.find(x=>x.code===code&&x.section==='229'&&x.key==='o0');
     rooms['229'].markers.push(regionalMarkerAnnotation(code,'229',giver));
     await page.evaluate(async ({code,region,rooms,release,directory,goal,prior})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const targets={goal,prior,hasPrior:true},portalJourney=await api.planGuidePortalConnection({client,region:code,release,directory,targets});
      window.solaceonReturn=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names[portalJourney.from],id:portalJourney.from,release},guideTargets:{...targets,portalJourney},onBack:()=>{},onLegacy:()=>{}});
     },{code,region,rooms,release,directory,goal:green,prior:goal});
     for(let i=7;i>2;i--){
      await page.getByRole('heading',{name:area+' · '+(i===7?'Deep chamber':'Main chamber '+(i-1))+' · '+ids[i]}).waitFor();
      assert.equal(await page.getByLabel('Browse sections in this area').inputValue(),ids[i]);
      const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
      await page.getByRole('button',{name:'Open '+area+' · Main chamber '+(i-2),exact:true}).click();
     }
     await page.getByText(/Look for the Green Shard giver in this chamber/).waitFor();
     assert.equal(await page.getByLabel('Browse sections in this area').inputValue(),'229');
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.locator('[data-guide-objective-pin]').waitFor();
     await page.getByRole('button',{name:'Inspect Solaceon Ruins shard giver',exact:true}).click();
     await read(/Solaceon Ruins shard giver[\s\S]+Green Shard/);
     await page.evaluate(()=>solaceonReturn.dispose());
     // The Fire Stone is adjacent to the stair in its tiny dead-end room.
     // The first chamber has a walk; the stone has a pin but no fake line.
     const fire=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','fire-stone'])),stone=R.regionalRecords.find(x=>x.code===code&&x.section==='228'&&x.id==='fire-stone');
     directory.names['228']=area+' · section 228';directory.groups[area].push('228');
     rooms['226'].markers.push({key:'w3',type:'warp',status:'linked',x:4,z:3,target:'228',arrival:[5,3]});
     rooms['228']={bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,w:1,h:1}],walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers:[{key:'w0',type:'warp',status:'linked',x:5,z:3,target:'226',arrival:[4,3]},regionalMarkerAnnotation(code,'228',stone)]};
     await page.evaluate(async ({code,region,rooms,release,directory,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const targets={goal},entranceJourney=await api.planGuideEntranceConnection({client,region:code,release,directory,targets});
      window.solaceonStone=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names['228'],id:'228',release},guideTargets:{...targets,entranceJourney},onBack:()=>{},onLegacy:()=>{}});
     },{code,region,rooms,release,directory,goal:fire});
     await page.locator('[data-guide-reference-path] polyline').last().waitFor({state:'attached'});
     await page.getByRole('button',{name:'Open '+area+' · section 228',exact:true}).click();
     await page.getByText(/hidden stone is beside the staircase/).waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.locator('[data-guide-objective-pin]').waitFor();
     await page.evaluate(()=>solaceonStone.dispose());
    }
    // Rock Tunnel revisits both floors. Exact incoming ladders select the
    // right passage, never the first matching floor or a guessed current tile.
    {
     const area='Rock Tunnel',region='Kanto',code='BPRE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js');
     const ids=['3_28','1_81','1_82','1_81','1_82','1_81','3_28'],doors=[[['w0',8,19],['w0',17,2]],[['w1',45,2],['w0',38,28]],[['w1',33,3],['w2',4,2]],[['w3',20,13],['w2',27,12]],[['w3',2,3],['w4',45,21]],[['w5',18,37],['w1',8,57]]];
     const directory={unit:1,names:{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','1_82':'Rock Tunnel · B1F'},groups:{[area]:['1_81','1_82'],'Route 10':['3_28']}},release='a'.repeat(64);
     const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{bounds:[0,0,64,64],complete_terrain:true,cells:[{x:0,z:0,w:64,h:64}],walkGridUnit:1,walkGrid:Buffer.alloc(4096,3).toString('base64'),markers:[]}]));
     for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','kanto-rock-tunnel-cross']));
     const setup=async ({code,region,rooms,release,directory,goal})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const guideTargets=await api.verifyGuideExitTargets({client,region:code,release,directory,targets:{goal,hasPrior:false}});
      window.rockWalk=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names['1_81'],id:'1_81',release},guideTargets,onBack:()=>{},onLegacy:()=>{}});
     };
     await page.evaluate(setup,{code,region,rooms,release,directory,goal});
     for(let i=1;i<ids.length-1;i++){
      await page.getByText(new RegExp('Passage '+i+' of 5')).waitFor();
      const line=page.locator('[data-guide-reference-path] polyline').last();assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
      const next=i===5?'Next guide exit: Route 10':'Next guide stair: '+directory.names[ids[i+1]];
      assert.equal(await page.getByRole('button',{name:next,exact:true}).count(),1);
      await page.getByRole('button',{name:next,exact:true}).click();
     }
     await page.getByRole('heading',{name:'Route 10 · 3_28'}).waitFor();
     assert.equal(await page.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
     await page.evaluate(()=>rockWalk.dispose());
     await page.evaluate(setup,{code,region,rooms,release,directory,goal});
     await page.getByText(/Passage 1 of 5/).waitFor();
     await page.getByLabel('Browse sections in this area').selectOption('1_82');
     await page.getByText(/Several passages share this floor/).waitFor();
     assert.equal(await page.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
     await page.evaluate(()=>rockWalk.dispose());
    }
    // Both underground bypasses share one directory group; crossing and
    // pickup-to-exit journeys must select the exact tunnel and center exit.
    {
     const region='Kanto',code='BPRE',release='c'.repeat(64),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
     const cases=[
      ['Underground Route 5-6',['3_23','1_30','1_31','1_32','3_24'],['Route 5','Underground Path · North entrance','Underground Path · North–south tunnel','Underground Path · South entrance','Route 6'],[[['w0',31,31],['w1',6,8]],[['w3',7,4],['w0',4,3]],[['w1',3,60],['w3',7,4]],[['w1',6,8],['w0',19,13]]]],
      ['Underground Route 7-8',['3_25','1_33','1_34','1_35','3_26'],['Route 7','Underground Path · West entrance','Underground Path · East–west tunnel','Underground Path · East entrance','Route 8'],[[['w0',7,14],['w1',6,8]],[['w3',7,4],['w1',3,4]],[['w0',76,3],['w3',7,4]],[['w1',6,8],['w0',13,4]]]]
     ];
     for(const [area,ids,labels,doors] of cases){
      const ref=readFirst(area,region),directory={unit:1,names:Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),groups:{'Underground Path':ids.slice(1,-1),[labels[0]]:[ids[0]],[labels[4]]:[ids[4]]}};
      const rooms=Object.fromEntries(ids.map(id=>[id,{bounds:[0,0,96,96],complete_terrain:true,cells:[{x:0,z:0,w:96,h:96}],walkGridUnit:1,walkGrid:Buffer.alloc(9216,3).toString('base64'),markers:[]}]));
      for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
      for(const i of [1,3])for(const [key,x] of [['w0',5],['w2',7]])rooms[ids[i]].markers.push({...rooms[ids[i]].markers.find(m=>m.key==='w1'),key,x});
      const potion=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','potion'])),r=R.regionalRecords.find(x=>x.code===code&&x.section===potion.section&&x.key===potion.key&&x.id===potion.id);
      assert(r);rooms[potion.section].markers.push(regionalMarkerAnnotation(code,potion.section,{...r,nativeItemName:r.originalName}));
      for(const reverse of [false,true]){
       const path=reverse?[...ids].reverse():ids,prior=reverse?potion:null,exit=directory.names[path[4]],goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','handoff:kanto:'+exit.toLowerCase().replace(' ','-')]));
       await page.evaluate(async ({code,region,rooms,release,directory,goal,prior})=>{
        document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
        const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
        const guideTargets=await api.verifyGuideExitTargets({client,region:code,release,directory,targets:{goal,prior,hasPrior:!!prior}}),id=guideTargets.portalJourney.from;
        window.tunnelWalk=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names[id],id,release},guideTargets,onBack:()=>{},onLegacy:()=>{}});
       },{code,region,rooms,release,directory,goal,prior});
       const start=prior?2:1;
       for(let i=start;i<=3;i++){
        await page.getByText(new RegExp('Passage '+(i-start+1)+' of '+(4-start))).waitFor();
        const line=page.locator('[data-guide-reference-path] polyline').last();assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
        const next=i===3?'Next guide exit: '+exit:'Next guide stair: '+directory.names[path[i+1]];
        const control=page.getByRole('button',{name:next,exact:true});assert.equal(await control.count(),1);await control.click();
       }
       await page.getByRole('heading',{name:exit+' · '+path[4]}).waitFor();
       assert.equal(await page.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
       await page.evaluate(()=>tunnelWalk.dispose());
      }
     }
    }
    // Granite Cave follows the documented four ladders before Steven's
    // room. The Hiker and Steven remain reference cues, not invented walks.
    {
     const area='Granite Cave',region='Hoenn',code='BPEE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
     const ids=['0_21','24_7','24_8','24_9','24_8','24_7','24_10'],doors=[[['w0',48,16],['w0',37,12]],[['w2',17,11],['w1',4,21]],[['w3',28,21],['w1',28,21]],[['w0',29,13],['w2',29,13]],[['w0',25,13],['w1',35,3]],[['w3',5,10],['w0',7,3]]];
     const directory={unit:1,names:{'0_21':'Route 106','24_7':'Granite Cave · 1F','24_8':'Granite Cave · B1F','24_9':'Granite Cave · B2F','24_10':'Granite Cave · Steven’s room'},groups:{'Route 106':['0_21'],[area]:['24_7','24_8','24_9','24_10']}},release='d'.repeat(64);
     const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{bounds:[0,0,64,64],complete_terrain:true,cells:[{x:0,z:0,w:64,h:64}],walkGridUnit:1,walkGrid:Buffer.alloc(4096,3).toString('base64'),markers:[]}]));
     for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
     const desc=id=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])),goal=desc('steel-wing'),prior=desc('flash');
     for(const [id,g] of [['flash',prior],['steel-wing',goal]]){const r=R.regionalActorRecords.find(x=>x.code===code&&x.section===g.section&&x.key===g.key&&x.giftIds.includes(id));assert(r);rooms[g.section].markers.push(regionalMarkerAnnotation(code,g.section,r));}
     await page.evaluate(async ({code,region,rooms,release,directory,goal,prior})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const targets={goal,prior,hasPrior:true},portalJourney=await api.planGuidePortalConnection({client,region:code,release,directory,targets}),id=portalJourney.from;
      window.graniteWalk=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names[id],id,release},guideTargets:{...targets,portalJourney},onBack:()=>{},onLegacy:()=>{}});
     },{code,region,rooms,release,directory,goal,prior});
     await page.getByText(/Hiker’s exact interaction approach is unverified/).waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
     await page.locator('[data-guide-objective-pin]').waitFor();
     await page.getByRole('button',{name:'Next guide stair: '+directory.names['24_8'],exact:true}).click();
     for(let i=2;i<=5;i++){
      await page.getByText(new RegExp('Passage '+i+' of 6')).waitFor();
      const line=page.locator('[data-guide-reference-path] polyline').last();assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
      const next=page.getByRole('button',{name:'Next guide stair: '+directory.names[ids[i+1]],exact:true});assert.equal(await next.count(),1);await next.click();
     }
     await page.getByText(/Steven is the marked original actor/).waitFor();
     assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await page.locator('[data-guide-objective-pin]').waitFor();
     await page.evaluate(()=>graniteWalk.dispose());
    }
    // Three story destinations now guide the actual stair sequence without
    // drawing a line to an unverified actor. Canalave starts after Byron.
    {
     const Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),release='e'.repeat(64);
     const cases=[
      {name:'Slowpoke Well',region:'Johto',code:'IPKE',unit:32,ids:['74','114','177'],labels:{'74':'Azalea Town','114':'Slowpoke Well · Entrance','177':'Slowpoke Well · B1F'},groups:{'Azalea Town':['74'],'Slowpoke Well':['114','177']},doors:[[['w7',433,454],['w0',17,5]],[['w1',11,6],['w0',42,27]]],goal:['trainers','npc:johto:slowpoke-well:proton'],start:1,last:/Clear the Rocket occupation before facing Proton/},
      {name:'S.S. Anne',region:'Kanto',code:'BPRE',unit:1,ids:['1_4','1_5','1_6'],labels:{'1_4':'S.S. Anne · Exterior','1_5':'S.S. Anne · 1F corridor','1_6':'S.S. Anne · 2F corridor'},groups:{'S.S. Anne':['1_4','1_5','1_6']},doors:[[['w2',32,14],['w2',19,1]],[['w0',3,8],['w0',2,2]]],goal:['trainers','npc:kanto:s-s-anne:rival-gary-17'],start:1,last:/Face Gary in the 2F corridor/},
      {name:'Sprout Tower',region:'Johto',code:'IPKE',unit:32,ids:['73','110','155','110','155','156'],labels:{'73':'Violet City','110':'Sprout Tower · 1F','155':'Sprout Tower · 2F','156':'Sprout Tower · 3F'},groups:{'Violet City':['73'],'Sprout Tower':['110','155','156']},doors:[[['w5',487,228],['w0',15,28]],[['w1',10,15],['w0',11,14]],[['w1',24,9],['w2',24,9]],[['w3',6,16],['w2',6,16]],[['w3',15,27],['w0',15,27]]],goal:['trainers','npc:johto:sprout-tower:elder-li'],start:1,last:/Elder Li is on 3F/},
      {name:'Cave of Origin',region:'Hoenn',code:'BPEE',unit:1,ids:['0_7','24_37','24_38','24_42'],labels:{'0_7':'Sootopolis City','24_37':'Cave of Origin · Entrance','24_38':'Cave of Origin · 1F','24_42':'Cave of Origin · B1F'},groups:{'Sootopolis City':['0_7'],'Cave of Origin':['24_37','24_38','24_42']},doors:[[['w3',31,16],['w0',9,20]],[['w1',9,5],['w0',11,17]],[['w1',14,5],['w0',9,3]]],goal:['npcs','interaction:hoenn:cave-of-origin:wallace-sky-pillar'],start:1,last:/Speak to Wallace and choose Sky Pillar/},
      {name:'Canalave City',region:'Sinnoh',code:'CPUE',unit:32,ids:['35','33','38','39','40'],labels:{'35':'Canalave City · Gym','33':'Canalave City','38':'Canalave Library · 1F','39':'Canalave Library · 2F','40':'Canalave Library · 3F'},groups:{'Canalave City':['33','35'],'Canalave Library':['38','39','40']},doors:[[['w0',16,27],['w0',39,731]],[['w3',37,718],['w0',11,11]],[['w1',11,4],['w0',4,4]],[['w1',11,4],['w0',4,3]]],goal:['npcs','interaction:sinnoh:canalave-city:rowan'],prior:['trainers','npc:sinnoh:canalave-city:gym-leader-byron'],start:0,last:/Attend the library meeting on 3F/}
     ];
     for(const q of cases){
      const {name,region,code,unit,ids,labels,groups,doors,start,last}=q,ref=readFirst(name,region),desc=pair=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...pair])),goal=desc(q.goal),prior=q.prior?desc(q.prior):null,directory={unit,names:labels,groups};
      const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{markers:[]}]));
      for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
      for(const g of [goal,...(prior?[prior]:[])]){
       const r=R.regionalActorRecords.find(x=>x.code===code&&x.section===g.section&&x.key===g.key&&(x.trainerId===g.id||x.npcId===g.id));assert(r,g.id);rooms[g.section].markers.push(regionalMarkerAnnotation(code,g.section,r));
      }
      for(const r of Object.values(rooms)){
       const xs=r.markers.map(m=>m.x),zs=r.markers.map(m=>m.z),x=Math.max(0,Math.floor(Math.min(...xs)/unit)-1),z=Math.max(0,Math.floor(Math.min(...zs)/unit)-1),w=Math.max(1,Math.ceil((Math.max(...xs)+2)/unit)+1-x),h=Math.max(1,Math.ceil((Math.max(...zs)+2)/unit)+1-z);
       Object.assign(r,{bounds:[x,z,x+w,z+h],cells:[{x,z,w,h}],complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,3).toString('base64')});
      }
      await page.evaluate(async ({code,region,rooms,release,directory,goal,prior})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
       const targets={goal,prior,hasPrior:!!prior},journey=await (prior?api.planGuidePortalConnection({client,region:code,release,directory,targets}):api.planGuideEntranceConnection({client,region:code,release,directory,targets})),id=journey.from;
       window.storyEntryView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,target:{name:directory.names[id],id,release},guideTargets:{...targets,portalJourney:journey},onBack:()=>{},onLegacy:()=>{}});
      },{code,region,rooms,release,directory,goal,prior});
      for(let i=start;i<ids.length-1;i++){
       if(prior&&i<2){
        await page.getByText(i===0?/Leave the Gym by the marked door/:/Head north, speak to Barry/).waitFor();
        assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await page.locator('[data-guide-objective-pin]').waitFor();
       }else{
        await page.getByText(new RegExp('Passage '+(i-start+1)+' of '+(ids.length-start))).waitFor();
        const line=page.locator('[data-guide-reference-path] polyline').last();assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
       }
       const next=page.getByRole('button',{name:'Next guide stair: '+directory.names[ids[i+1]],exact:true});assert.equal(await next.count(),1);await next.click();
      }
      await page.getByText(last).waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),0);await page.locator('[data-guide-objective-pin]').waitFor();
      await page.evaluate(()=>storyEntryView.dispose());
     }
    }
    // First objective in a named entrance room: use the actual canonical
    // Rare Candy record and the reviewed Old Chateau dining-room reciprocal
    // doorway, without claiming the player already walked to that entrance.
    {
     const area='Old Chateau',region='Sinnoh',code='CPUE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','rare-candy']));assert.equal(goal.section,'296');
     const r=R.regionalRecords.find(x=>x.code===code&&x.section===goal.section&&x.key===goal.key&&x.id===goal.id);assert(r);
     const marker=regionalMarkerAnnotation(code,goal.section,{...r,nativeItemName:r.originalName||r.name});
     const directory={names:{295:'Old Chateau · section 295',296:'Old Chateau · Dining area'},groups:{[area]:['295','296']},unit:32},release='a'.repeat(64);
     const room=(w,markers)=>({bounds:[0,0,w,1],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*1024,3).toString('base64'),cells:[{x:0,z:0,w,h:1}],markers});
     const rooms={295:room(1,[{key:'w2',type:'warp',status:'linked',x:9,z:5,target:'296',arrival:[19,11]}]),296:room(2,[{key:'w0',type:'warp',status:'linked',x:19,z:11,target:'295',arrival:[9,5]},marker])};
     for(const state of ['first','prior','stale']){
      await page.evaluate(async ({state,code,region,rooms,release,directory,goal})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       if(state==='stale'){rooms[295].markers[0].x=10;rooms[296].markers[0].arrival=[10,5];}
       const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
       const targets={goal,hasPrior:state==='prior'},entranceJourney=await api.planGuideEntranceConnection({client,region:code,release,directory,targets});
       window.namedEntryView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{...targets,entranceJourney},onBack:()=>{},onLegacy:()=>{}});return namedEntryView.open('296');
      },{state,code,region,rooms,release,directory,goal});
      await page.locator('[data-guide-objective-pin]').waitFor();
      if(state==='first'){
       const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});
       assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
       assert.match(await page.locator('[data-guide-reference-path]').getAttribute('aria-label'),/documented entrance/);
      }else assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      await page.evaluate(()=>namedEntryView.dispose());
     }
    }
    // A replay-validated fresh Sinnoh attempt has a local Aaron approach
    // from the exact lift exit even when other League story marks exist.
    {
     const area='Pokémon League',region='Sinnoh',code='CPUE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers','npc:sinnoh:pokemon-league:elite-four-aaron']));
     const row=R.regionalActorRecords.find(x=>x.code===code&&x.section==='177'&&x.key===goal.key&&x.trainerId===goal.id);assert(row);
     const marker=regionalMarkerAnnotation(code,'177',{...row,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'});
     const release='a'.repeat(64),directory={unit:32,names:{175:'Pokémon League · North Pokémon Center 1F',176:'Pokémon League · Elevator to Aaron',177:'Pokémon League · Aaron room'},groups:{[area]:['175','176','177']}};
     const w=(key,x,z,target,arrival)=>({type:'warp',key,x,z,target,arrival,status:'linked'}),room=markers=>({bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers});
     const rooms={'175':room([w('w0',11,2,'176',[4,15])]),'176':room([w('w1',4,15,'175',[11,2]),w('w0',4,2,'177',[8,11]),{type:'coordinate',key:'c0',x:4,z:11,width:1,length:1,script:3,variable:16384,value:0}]),'177':room([w('w1',8,11,'176',[4,2]),marker])};
     for(const mode of ['active','no attempt','stale lift']){
      await page.evaluate(async ({mode,code,region,rooms,release,directory,goal})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       if(mode==='stale lift')rooms['176'].markers[2].script=4;
       const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
       const targets={goal,hasPrior:true,leagueEntry:mode!=='no attempt'},entranceJourney=await api.planGuideEntranceConnection({client,region:code,release,directory,targets});
       window.aaronEntryView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{...targets,entranceJourney},onBack:()=>{},onLegacy:()=>{}});return aaronEntryView.open('177');
      },{mode,code,region,rooms,release,directory,goal});
      await page.locator('[data-guide-objective-pin]').waitFor();
      if(mode==='active'){
       const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
       assert.match(await page.locator('[data-guide-reference-path]').getAttribute('aria-label'),/documented entrance/);
       await page.getByLabel('Browse sections in this area').selectOption('176');await page.getByRole('heading',{name:'Pokémon League · Elevator to Aaron · 176'}).waitFor();assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      }else assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      await page.evaluate(()=>aaronEntryView.dispose());
     }
    }
    // Two documented city transitions: draw only independently supported
    // local legs, keep incomplete rooms unpainted and show an exact handoff.
    for(const [region,code,area,unit,sections,labels,doors,bounds,fromKey,toKey,supported] of [
     ['Johto','IPKE','Cianwood City',32,['233','75','139'],['Cianwood City · section 233','Cianwood City','Cianwood City · Gym'],[[['w0',5,9],['w2',179,370]],[['w0',172,357],['w0',13,19]]],[[0,0,1,1],[5,10,6,12],[0,0,1,1]],['items','secret'],['trainers','npc:johto:cianwood-city:gym-leader-conditional'],[false,true,false]],
     ['Hoenn','BPEE','Rustboro City',1,['11_11','0_3','11_3'],['Rustboro City · Cutter’s house','Rustboro City','Rustboro City · Gym'],[[['w0',5,8],['w8',9,38]],[['w0',27,19],['w0',5,19]]],[[0,0,11,9],[0,0,40,60],[0,0,11,20]],['items','cutter-cut'],['trainers','npc:hoenn:rustboro-city:gym-leader-roxanne'],[false,false,true]]
    ]){
     const Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),ref=readFirst(area,region),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...fromKey])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...toKey]));
     const release='a'.repeat(64),directory={unit,names:Object.fromEntries(sections.map((s,i)=>[s,labels[i]])),groups:{[area]:sections}};
     const marker=d=>{const row=R.regionalActorRecords.find(x=>x.code===code&&x.section===d.section&&x.key===d.key);assert(row);return regionalMarkerAnnotation(code,d.section,{...row,nativeFacingMode:'fixed movement type',nativeInitialFacing:d===goal?'south':'north'});};
     const rooms=Object.fromEntries(sections.map((id,i)=>{const [x,z,x1,z1]=bounds[i],w=x1-x,h=z1-z,markers=[];if(i){const [key,a,b]=doors[i-1][1],other=doors[i-1][0];markers.push({type:'warp',key,x:a,z:b,target:sections[i-1],arrival:other.slice(1),status:'linked',...(code==='IPKE'?{reciprocal:true,target_warp:parseInt(other[0].slice(1),10)}:{})})}if(i<2){const [key,a,b]=doors[i][0],other=doors[i][1];markers.push({type:'warp',key,x:a,z:b,target:sections[i+1],arrival:other.slice(1),status:'linked',...(code==='IPKE'?{reciprocal:true,target_warp:parseInt(other[0].slice(1),10)}:{})})}if(i===0)markers.push(marker(prior));if(i===2)markers.push(marker(goal));return [id,{bounds:bounds[i],complete_terrain:true,cells:[{x,z,w,h}],walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,supported[i]?3:0).toString('base64'),markers}]}));
     await page.evaluate(async ({region,code,rooms,release,directory,prior,goal,sections})=>{
      document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
      const targets={prior,goal,hasPrior:true},portalJourney=await api.planGuidePortalConnection({client,region:code,release,directory,targets});
      window.cityLegView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{...targets,portalJourney},onBack:()=>{},onLegacy:()=>{}});return cityLegView.open(sections[0]);
     },{region,code,rooms,release,directory,prior,goal,sections});
     for(let i=0;i<sections.length;i++){
      if(i){if(code==='IPKE')await page.getByRole('button',{name:/Next guide (?:exit|stair):/}).first().press('Enter');else await page.getByLabel('Browse sections in this area').selectOption(sections[i]);}
      const displayedLabel=code==='IPKE'&&sections[i]==='233'&&labels[i]==='Cianwood City · section 233'?'Cianwood City · Pharmacy':labels[i];
      await page.getByRole('heading',{name:displayedLabel+' · '+sections[i]}).waitFor();if(code!=='IPKE')await page.locator('[data-guide-objective-pin]').waitFor();else if(i<sections.length-1)await page.getByRole('button',{name:/Next guide (?:exit|stair):/}).waitFor();
      if(supported[i]){const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);}else assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      if(code==='IPKE'){if(i===0)await page.getByText(/After receiving the SecretPotion, leave the pharmacy/).waitFor();if(i===sections.length-1)await page.getByText(/Challenge Chuck after following the Gym puzzle instructions/).waitFor();}else await page.getByText(/Independent local reference:/).waitFor();
     }
     await page.evaluate(()=>cityLegView.dispose());
    }
    // The last completed Route 32 gift leads first to the reviewed
    // Pokémon Center door, then the actual Union Cave exit, not an empty map.
    {
     const area='Route 32',region='Johto',code='IPKE',ref=readFirst(area,region),Q=require('../v5-map-npc-card.js');
     const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','handoff:johto:union-cave'])),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','lure']));
     assert.equal(prior.section,'169');assert.equal(goal.section,'36');
     const marker=regionalMarkerAnnotation(code,'169',{type:'object',key:'o6',x:1,z:18,graphics:328,script:3,role:'Native object — role unverified',movement:0,nativeRecordedFacing:'east'});
     assert.equal(Q.guideObjectiveMarker(prior,'169',[marker]),marker);
     const directory={names:{169:'Route 32 · Pokémon Center 1F',36:'Route 32',99:'Union Cave'},groups:{[area]:['169','36'],'Union Cave':['99']},unit:32},release='a'.repeat(64);
     const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers}};
     const rooms={169:room([0,0,1,1],[marker,{key:'w0',type:'warp',status:'linked',x:8,z:19,target:'36',arrival:[468,418]}]),36:room([14,13,15,14],[{key:'w3',type:'warp',status:'linked',x:468,z:418,target:'169',arrival:[8,19]},goal.goal]),99:room([0,1,1,2],[goal.reciprocal])};
     for(const state of ['full','partial','blocked']){
      await page.evaluate(async ({state,code,region,rooms,release,directory,goal,prior})=>{
       document.querySelector('main').replaceChildren();const api=V5IncrementalMapViewer,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
       if(state==='partial')rooms[169].walkGrid=btoa(String.fromCharCode(...new Uint8Array(1024)));
       if(state==='blocked')rooms[36].markers[0].requires=['Cut'];
       const client=api.createClient(async url=>{if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});const id=url.split('/').at(-1).split('?')[0];return json({schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:rooms[id],images:{}}});});
       const targets=await api.verifyGuideExitTargets({client,region:code,release,directory,targets:{goal,prior,hasPrior:true}}),portalJourney=await api.planGuidePortalConnection({client,region:code,release,directory,targets});
       window.exitLegView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,guideTargets:{...targets,portalJourney},onBack:()=>{},onLegacy:()=>{}});return exitLegView.open(portalJourney?.from||goal.section);
      },{state,code,region,rooms,release,directory,goal,prior});
      await page.locator('[data-guide-objective-pin]').waitFor();
      if(state!=='blocked'){
       assert.match(await page.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next room/);
       if(state==='full')await page.locator('[data-guide-reference-path]').waitFor({state:'attached'});else assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
       await page.evaluate(()=>exitLegView.open('36'));
       await page.locator('[data-guide-objective-pin][aria-label*="Next exit"]').waitFor();
       const line=page.locator('[data-guide-reference-path] polyline').last();await line.waitFor({state:'attached'});
       assert.equal(await line.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
       if(state==='partial')assert.match(await page.locator('[data-guide-reference-path]').getAttribute('aria-label'),/partial journey/);
      }else{
       assert.match(await page.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next exit/);
       assert.equal(await page.locator('[data-guide-reference-path]').count(),0);
      }
      await page.evaluate(()=>exitLegView.dispose());
     }
    }
    // Dojo balls are different selected objects, but the reward choice is exclusive.
    const dojo=storyActors.filter(r=>r.code==='BPRE'&&r.section==='14_2'&&['object4','object5','object6'].includes(r.key)).map(r=>{
     const {key,type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
     return regionalMarkerAnnotation(r.code,r.section,{key,type,script,role,x,z,graphics,...(nativeTrainerName?{nativeTrainerName,nativeTrainerClass}:{})});
    });
    await page.evaluate(dojo=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),section='14_2',directory={names:{[section]:'Saffron City · Fighting Dojo'},groups:{'Saffron City':[section]},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      return json({schema:1,release,region:'BPRE',sectionId:section,payload:{sectionId:section,region:'BPRE',section:{bounds:[0,0,13,16],cells:[{x:0,z:0,w:13,h:16}],markers:dojo},images:{}}});
     });
     window.dojoNPCView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return dojoNPCView.open(section);
    },dojo);
    await page.getByRole('heading',{name:'Saffron City · Fighting Dojo · 14_2'}).waitFor();
    for(const [name,excluded] of [['Hitmonlee','Hitmonchan'],['Hitmonchan','Hitmonlee']]){
     await page.getByRole('button',{name:'Inspect '+name+' reward',exact:true}).click();
     await card.getByText('Loading interaction reference…',{exact:true}).waitFor({state:'hidden'});
     assert.doesNotMatch(await card.innerText(),new RegExp(excluded));
     await read(new RegExp(name+'[\\s\\S]+Choosing this reward excludes the other alternatives'));
    }
    await page.evaluate(()=>dojoNPCView.dispose());
    // DS story gifts use the exact annotated canonical area even if the native
    // section is grouped under a generic building name or mislabeled as trainer.
    for(const [code,region,section,name,group,key,pattern] of [
     ['CPUE','Sinnoh','24','Condominiums 1F','Condominiums 1F','o3',/Girl in condominiums[\s\S]+Quick Claw/],
     ['CPUE','Sinnoh','258','Oreburgh Gate · 1F','Oreburgh Gate','o10',/Hiker[\s\S]+Rock Smash/],
     ['IPKE','Johto','116','Mahogany Town · section 116','Mahogany Town','o7',/Lance[\s\S]+hidden stairs/]
    ]){
     const rec=storyActors.find(r=>r.code===code&&r.section===section&&r.key===key);
     const marker=regionalMarkerAnnotation(code,section,{key,type:rec.type,script:rec.script,role:rec.role,x:rec.x,z:rec.z,graphics:rec.graphics});
     assert.equal(require('../v5-incremental-map-viewer.js').markerGroup(marker),'Other');
     await page.evaluate(({code,region,section,name,group,marker})=>{
      document.querySelector('main').replaceChildren();
      const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:name},groups:{[group]:[section]},unit:32};
      const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
      const client=api.createClient(async url=>{
       if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
       return json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1}],markers:[marker]},images:{}}});
      });
      window.dsStoryNPCView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});
      return dsStoryNPCView.open(section);
     },{code,region,section,name,group,marker});
     const displayedName=code==='IPKE'&&section==='116'&&name==='Mahogany Town · section 116'?'Mahogany Town · Souvenir shop':name;
     await page.getByRole('heading',{name:displayedName+' · '+section}).waitFor();
     await page.getByRole('button',{name:'Inspect '+rec.name,exact:true}).click();
     await read(pattern);
     await page.evaluate(()=>dsStoryNPCView.dispose());
    }
    // The shared native Underground Path name must resolve two different
    // canonical corridors, even for an identical item and legacy type.
    const recs=require('../beta-map-content-links.cjs').regionalRecords.filter(r=>r.code==='BPRE'&&['1_31','1_34'].includes(r.section)&&r.id==='super-potion');
    assert.equal(recs.length,2);
    const corridorMarkers=Object.fromEntries(recs.map(r=>[r.section,regionalMarkerAnnotation(r.code,r.section,{type:r.type,key:r.key,script:r.script,role:r.role,x:r.x,z:r.z,nativeItemName:r.originalName})]));
    await page.evaluate(corridorMarkers=>{
     document.querySelector('main').replaceChildren();
     const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{'1_31':'Underground Path · North–south tunnel','1_34':'Underground Path · East–west tunnel'},groups:{'Underground Path':['1_31','1_34']},unit:1};
     const json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>{
      if(url.endsWith('/release'))return json({schema:1,release,regions:Object.values(api.codes)});
      const sid=url.includes('1_34')?'1_34':'1_31';
      return json({schema:1,release,region:'BPRE',sectionId:sid,payload:{sectionId:sid,region:'BPRE',section:{bounds:sid==='1_31'?[0,0,8,64]:[0,0,80,9],cells:[],markers:[corridorMarkers[sid]]},images:{}}});
     });
     window.corridorView=api.mount({host:document.querySelector('main'),regionName:'Kanto',release,directory,client,onBack:()=>{},onLegacy:()=>{}});
     return corridorView.open('1_31');
    },corridorMarkers);
    await page.getByRole('heading',{name:'Underground Path · North–south tunnel · 1_31'}).waitFor();
    await page.getByRole('button',{name:'Inspect Super Potion',exact:true}).click();
    await read(/Super Potion[\s\S]+Hidden item[\s\S]+first blue band from north/);
    await page.evaluate(()=>corridorView.open('1_34'));
    await page.getByRole('heading',{name:'Underground Path · East–west tunnel · 1_34'}).waitFor();
    await page.getByRole('button',{name:'Inspect Super Potion',exact:true}).click();
    await read(/Super Potion[\s\S]+Hidden item[\s\S]+lights six and seven counting from east/);
    await page.evaluate(()=>corridorView.dispose());
    // Real Guide iframe entry: exact canonical target selects its native floor.
    // Artwork and collision here are synthetic, never captured game assets.
    const {records:allUnova,regionalRecords:allRegional,markerAnnotation}=require('../beta-map-content-links.cjs');
    const uref=readFirst('Route 1'),ur=allUnova.find(r=>r.area==='Route 1'&&r.kind==='item');
    const ug=JSON.stringify([uref.routeId,'items',ur.id]),uZone=Number(ur.key.split(':')[0]);
    const up=allUnova.find(r=>r.area==='Route 1'&&r.kind==='item'&&r.id!==ur.id),upGoal=JSON.stringify([uref.routeId,'items',up.id]);
    const uMarker={type:ur.type,key:ur.key,script:ur.script,x:4.5/32,y:2.5/32,label:ur.name,conditional:true,...markerAnnotation(ur.area,ur.key,ur.type,{kind:ur.type,script:ur.script,sprite:ur.sprite,anchor:ur.anchor})};
    const uCatalog={version:'v122',regional:[{matrix:'0',season:'Standard',cells:[{x:8,y:10,id:0,size:1,name:'Route 1'}],labels:[{name:'Route 1',x:8.5,y:10.5}]}],areas:[{name:'Route 1',views:[{label:'Other room',kind:'native',zone:999,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'Source room',kind:'native',zone:uZone,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[uMarker]}]}]};
    uCatalog.areas.push({name:'Mistralton City',views:[{label:'Outdoor map',kind:'native',zone:111,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]}]});
    const priorMarker={type:up.type,key:up.key,script:up.script,x:.5/32,y:1.5/32,label:up.name,conditional:true,...markerAnnotation(up.area,up.key,up.type,{kind:up.type,script:up.script,sprite:up.sprite,anchor:up.anchor})};
    const celestialRef=readFirst('Celestial Tower'),celestialGoal=JSON.stringify([celestialRef.routeId,'items','hm-defog']);
    const celestialRoof={label:'Section 342',kind:'native',zone:342,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},celestialBase={...celestialRoof,label:'Section 339',zone:339};
    const celestialArea={name:'Celestial Tower',views:[celestialBase,celestialRoof]};uCatalog.areas.push(celestialArea);
    const uView=uCatalog.areas[0].views[1];uView.markers.push(priorMarker);
    const mesh={interiorNavigation:{zones:{[uZone]:{cells:{'0_0':1}}},models:{1:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
    uView.referenceWalks=require('../beta-map-catalog.cjs').referenceWalks(mesh,{...uView,origin:[0,0]});
    assert.equal(uView.referenceWalks.length,1);
    const kref=readFirst('Silph Co.','Kanto'),kg=JSON.stringify([kref.routeId,'items','4f-full-heal']),kp=JSON.stringify([kref.routeId,'items','4f-escape-rope']);
    const kMarker=(item,x,z)=>{const r=allRegional.find(r=>r.code==='BPRE'&&r.area==='Silph Co.'&&r.id===item);const {key,type,role,script,graphics,originalName}=r;return {...regionalMarkerAnnotation(r.code,r.section,{key,type,role,script,graphics,x:r.x,z:r.z,nativeItemName:originalName}),x,z}};
    const kSection={bounds:[0,0,5,3],complete_terrain:true,walkGrid:Buffer.from([0,0,0,0,0,0,1,1,0,0,0,0,1,1,0]).toString('base64'),cells:[{x:0,z:0,w:5,h:3}],markers:[kMarker('4f-escape-rope',0,1),kMarker('4f-full-heal',4,2)]};
    const crossGoal=JSON.stringify([kref.routeId,'items','5f-protein']);
    const upDoor={key:'synthetic-up',type:'warp',status:'linked',x:4,z:2,target:'1_51',arrival:[0,1]},downDoor={key:'synthetic-down',type:'warp',status:'linked',x:0,z:1,target:'1_50',arrival:[4,2]};
    const crossLower={...kSection,markers:[kMarker('4f-escape-rope',0,1),upDoor]},crossUpper={...kSection,markers:[downDoor,kMarker('5f-protein',4,2)]};
    let crossMode='off';
    const mainDoor={key:'main-door',type:'warp',status:'linked',x:4,z:2,target:'1_50',arrival:[0,1]};
    const mainBack={key:'main-back',type:'warp',status:'linked',x:0,z:1,target:'1_47',arrival:[4,2]};
    const entryRoom={...kSection,markers:[mainBack,kMarker('4f-full-heal',4,2)]},entryMain={...kSection,markers:[mainDoor]};
    const pickupSection={...kSection,walkGrid:Buffer.from([1,0,0,0,0,0,1,1,0,1,0,0,1,1,0]).toString('base64')};

    const striatonRef=readFirst('Striaton City'),striatonGoal=JSON.stringify([striatonRef.routeId,'trainers','npc:unova:striaton-city:gym-leader-conditional']);
    const conditionalLeaders=allUnova.filter(r=>r.area==='Striaton City'&&r.sharedGuideTarget).map(r=>({type:r.type,key:r.key,script:r.script,x:12.5/32,y:3.5/32,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}));
    uCatalog.areas.push({name:'Striaton City',views:[{label:'Other room',kind:'native',zone:998,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'Gym room',kind:'native',zone:7,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:conditionalLeaders}]});
    const roughGoal=JSON.stringify([striatonRef.routeId,'items','alley-dusk-ball']),roughPrior=JSON.stringify([striatonRef.routeId,'items','garden-pokeball']);
    const testUnovaMarker=(key,x,y)=>{const r=allUnova.find(r=>r.key===key);return {type:r.type,key:r.key,script:r.script,x:x/32,y:y/32,conditional:false,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}};
    const roughMarker=testUnovaMarker('6:actor:12',.5,1.5),gardenMarker=testUnovaMarker('6:actor:14',4.5,2.5);
    const roughView={label:'Outdoor map',kind:'native',zone:6,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[roughMarker,gardenMarker],referenceWalks:[{from:roughMarker.key,to:gardenMarker.key,points:[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]}]};
    uCatalog.areas.find(a=>a.name==='Striaton City').views.push(roughView);
    const mallRef=readFirst('Shopping Mall'),mallWorker=JSON.stringify([mallRef.routeId,'items','thunderstone']),mallPP=JSON.stringify([mallRef.routeId,'items','pp-up']);
    uCatalog.areas.push({name:'Shopping Mall',views:[{label:'Mall',kind:'native',zone:350,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[testUnovaMarker('350:actor:7',4.5,5.5)]},{label:'Storage',kind:'native',zone:351,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[testUnovaMarker('351:actor:1',10.5,5.5)]}]});
    const introRef=readFirst('Accumula Town'),introGoal=JSON.stringify([introRef.routeId,'npcs','interaction:unova:accumula-town:juniper-center-intro']);
    const introActor=allUnova.find(r=>r.area==='Accumula Town'&&r.id==='interaction:unova:accumula-town:juniper-center-intro');
    const introMarker={type:introActor.type,key:introActor.key,script:introActor.script,x:.5,y:.5,conditional:true,...markerAnnotation(introActor.area,introActor.key,introActor.type,{kind:introActor.type,script:introActor.script,sprite:introActor.sprite,anchor:introActor.anchor})};
    uCatalog.areas.push({name:'Accumula Town',views:[{label:'Outside',kind:'native',zone:397,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'Center',kind:'native',zone:398,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[introMarker]}]});
    const brineyRef=readFirst('Route 104','Hoenn'),brineyGoal=JSON.stringify([brineyRef.routeId,'npcs','interaction:hoenn:route-104:briney-dewford-boat']);
    const bActor=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.npcId==='interaction:hoenn:route-104:briney-dewford-boat');
    const bMarker={...regionalMarkerAnnotation(bActor.code,bActor.section,{key:bActor.key,type:bActor.type,role:bActor.role,script:bActor.script,x:bActor.x,z:bActor.z,graphics:bActor.graphics}),x:2,z:1};
    const rivalRef=readFirst('Route 110','Hoenn'),rivalGoal=JSON.stringify([rivalRef.routeId,'items','itemfinder']);
    const rivalMarkers=require('../beta-map-content-links.cjs').regionalActorRecords.filter(r=>r.code==='BPEE'&&r.section==='0_25'&&['object27','object28'].includes(r.key)).map(r=>regionalMarkerAnnotation(r.code,r.section,r));
    let rivalStale=false;
    const rivalSection=()=>({bounds:[0,0,40,100],complete_terrain:true,cells:[{x:0,z:0,w:40,h:100}],walkGrid:Buffer.alloc(4000,3).toString('base64'),markers:rivalStale?[rivalMarkers[0]]:rivalMarkers});
    const parkRef=readFirst('National Park','Johto'),parkGoal=JSON.stringify([parkRef.routeId,'items','dig']),parkPrior=JSON.stringify([parkRef.routeId,'items','soothe-bell']);
    const parkRecords=allRegional.filter(r=>r.code==='IPKE'&&r.area==='National Park'&&['dig','soothe-bell'].includes(r.id));
    let parkStale=false;
    const parkSection=id=>({bounds:[0,0,3,3],complete_terrain:true,cells:[{x:0,z:0,w:3,h:3}],walkGrid:Buffer.alloc(96*96,3).toString('base64'),markers:parkRecords.filter(r=>r.section===id).map(r=>{
     const m=regionalMarkerAnnotation(r.code,r.section,r);return parkStale&&r.id==='dig'?{...m,x:m.x+1}:m;
    })});
    const parkDirectory={names:{'96':'National Park · section 96','487':'National Park · section 487'},groups:{'National Park':[96,487]},unit:32};
    const sproutRef=readFirst('Sprout Tower','Johto'),sproutPrior=JSON.stringify([sproutRef.routeId,'trainers','npc:johto:sprout-tower:elder-li']),sproutGoal=JSON.stringify([sproutRef.routeId,'items','flash']);
    const sproutRecord=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.code==='IPKE'&&r.section==='156'&&r.key==='o3'),sproutMarker=regionalMarkerAnnotation('IPKE','156',sproutRecord);
    const sproutCard=require('../v5-map-npc-card.js');assert(sproutCard.guideSameInteraction(sproutCard.guideObjectiveDescriptor(sproutRef,sproutPrior),sproutCard.guideObjectiveDescriptor(sproutRef,sproutGoal),'156',[sproutMarker]));
    Object.assign(parkDirectory.names,{'156':'Sprout Tower · 3F'});parkDirectory.groups['Sprout Tower']=[156];
    const bellRef=readFirst('Bell Tower','Johto'),bellIds=['bell-tower-up-1f','bell-tower-up-2f','bell-tower-up-3f','bell-tower-up-4f','bell-tower-up-5f','bell-tower-up-6f','bell-tower-up-7f','bell-tower-8f-south-panel','bell-tower-9f-west-panel','bell-tower-8f-central-panel','bell-tower-up-9f','bell-tower-up-10f'];
    const bellRaw=id=>JSON.stringify([bellRef.routeId,'exits',id]),bellRooms={};
    parkDirectory.groups['Bell Tower']=[];
    const bellRoom=(id,name)=>{
     parkDirectory.names[id]=name;
     if(!parkDirectory.groups['Bell Tower'].includes(id))parkDirectory.groups['Bell Tower'].push(id);
     return bellRooms[id]??=( {bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers:[]} );
    };
    for(const id of bellIds){
     const d=sproutCard.guideObjectiveDescriptor(bellRef,bellRaw(id));assert(d);
     bellRoom(d.section,d.sourceName).markers.push({...d.goal,reciprocal:true});
     bellRoom(d.target,d.exitName).markers.push({...d.reciprocal,reciprocal:true});
    }

    const bDir={names:{'0_19':'Route 104','17_0':'Route 104 · Mr. Briney’s house','0_25':'Route 110'},groups:{'Route 104':['0_19','17_0'],'Route 110':['0_25']},unit:1};
    const bSection={bounds:[0,0,5,3],cells:[{x:0,z:0,w:5,h:3}],markers:[bMarker]};
    const seaRef=readFirst('Seafloor Cavern','Hoenn'),seaIds=["seafloor-enter-room1", "seafloor-rock-smash-room1", "seafloor-strength-room2", "seafloor-current-room6", "seafloor-north-room3", "hoenn-seafloor-approach"],seaRaw=id=>JSON.stringify([seaRef.routeId,'exits',id]),seaRooms={};
    bDir.groups['Seafloor Cavern']=[];
    const seaRoom=(id,name)=>{
     bDir.names[id]=name;
     if(!bDir.groups['Seafloor Cavern'].includes(id))bDir.groups['Seafloor Cavern'].push(id);
     return seaRooms[id]??={bounds:[0,0,30,30],complete_terrain:true,cells:[{x:0,z:0,w:30,h:30}],walkGridUnit:1,walkGrid:Buffer.alloc(900,3).toString('base64'),markers:[]};
    };
    for(const id of seaIds){const d=sproutCard.guideObjectiveDescriptor(seaRef,seaRaw(id));assert(d);seaRoom(d.section,d.sourceName).markers.push({...d.goal,reciprocal:true});seaRoom(d.target,d.exitName).markers.push({...d.reciprocal,reciprocal:true});}

    const skyRef=readFirst('Sky Pillar','Hoenn'),skyIds=[["sky-pillar-exit-cave", "exits"], ["sky-pillar-enter-tower", "exits"], ["sky-pillar-up-1f", "exits"], ["sky-pillar-up-2f", "exits"], ["sky-pillar-first-up-3f", "exits"], ["sky-pillar-drop-4f", "rooms"], ["sky-pillar-second-up-3f", "exits"], ["sky-pillar-up-4f", "exits"], ["sky-pillar-up-5f", "exits"]],skyRaw=pair=>JSON.stringify([skyRef.routeId,pair[1],pair[0]]),skyRooms={};
    bDir.groups['Sky Pillar']=[];
    const skyRoom=(id,name)=>{
     bDir.names[id]=name;
     if(!bDir.groups['Sky Pillar'].includes(id))bDir.groups['Sky Pillar'].push(id);
     return skyRooms[id]??={bounds:[0,0,30,30],complete_terrain:true,cells:[{x:0,z:0,w:30,h:30}],walkGridUnit:1,walkGrid:Buffer.alloc(900,3).toString('base64'),markers:[]};
    };
    for(const pair of skyIds){if(pair[1]!=='exits')continue;const d=sproutCard.guideObjectiveDescriptor(skyRef,skyRaw(pair));assert(d);skyRoom(d.section,d.sourceName).markers.push({...d.goal,reciprocal:true});skyRoom(d.target,d.exitName).markers.push({...d.reciprocal,reciprocal:true});}
    const aquaRef=readFirst('Aqua Hideout','Hoenn'),aquaIds=["aqua-hideout-down-1f", "aqua-hideout-left-panel", "aqua-hideout-southeast-panel", "aqua-hideout-down-central", "aqua-hideout-northeast-panel", "aqua-hideout-up-west", "aqua-hideout-down-west", "aqua-hideout-dock-panel"],aquaRaw=id=>JSON.stringify([aquaRef.routeId,'exits',id]),aquaRooms={};
    bDir.groups['Aqua Hideout']=[];
    const aquaRoom=(id,name)=>{
     bDir.names[id]=name;
     if(!bDir.groups['Aqua Hideout'].includes(id))bDir.groups['Aqua Hideout'].push(id);
     return aquaRooms[id]??={bounds:[0,0,51,30],complete_terrain:true,cells:[{x:0,z:0,w:51,h:30}],walkGridUnit:1,walkGrid:Buffer.alloc(1530,3).toString('base64'),markers:[]};
    };
    for(const id of aquaIds){const d=sproutCard.guideObjectiveDescriptor(aquaRef,aquaRaw(id));assert(d);aquaRoom(d.section,d.sourceName).markers.push({...d.goal,reciprocal:true});aquaRoom(d.target,d.exitName).markers.push({...d.reciprocal,reciprocal:true});}
    const extraEntryViews=[["Hoenn", "Artisan Cave", "24_99", "Artisan Cave", "Artisan Cave · B1F", "Artisan Cave · B1F entrance"], ["Johto", "Mt. Mortar", "119", "Mt. Mortar", "Mt. Mortar · section 119", "Mt. Mortar · Entrance floor"], ["Johto", "Battle Frontier", "272", "Battle Frontier", "Battle Frontier · section 272", "Battle Frontier · Outdoor plaza"], ["Sinnoh", "Battle Frontier", "559", "Battle Frontier", "Battle Frontier · section 559", "Battle Frontier · Outdoor plaza"], ["Sinnoh", "Solaceon Ruins", "226", "Solaceon Ruins", "Solaceon Ruins · section 226", "Solaceon Ruins · Main entrance"]];
    extraEntryViews.push(...[["Hoenn", "Battle Frontier", "26_4", "Battle Frontier", "Battle Frontier · section 26_4", "Battle Frontier · West plaza (entrance)"], ["Hoenn", "Safari Zone", "26_3", "Safari Zone", "Safari Zone · South", "Safari Zone · South entrance"], ["Hoenn", "Sealed Chamber", "24_71", "Sealed Chamber", "Sealed Chamber · section 24_71", "Sealed Chamber · Outer room"], ["Johto", "National Park", "96", "National Park", "National Park · section 96", "National Park · Regular park reference"], ["Johto", "Pokéathlon Dome", "280", "Pokéathlon Dome", "Pokéathlon Dome · section 280", "Pokéathlon Dome · Exterior"], ["Sinnoh", "Lake Verity", "312", "Lake Verity", "Lake Verity · section 312", "Lake Verity · Regular reference"], ["Sinnoh", "Lake Valor", "315", "Lake Valor", "Lake Valor · section 315", "Lake Valor · Regular reference"], ["Sinnoh", "Lake Acuity", "318", "Lake Acuity", "Lake Acuity · section 318", "Lake Acuity · Regular reference"], ["Sinnoh", "Spear Pillar", "220", "Spear Pillar", "Spear Pillar · section 220", "Spear Pillar · Story reference"], ["Sinnoh", "Pal Park", "393", "Pal Park", "Pal Park · section 393", "Pal Park · Reception lobby"]]);
    const alternateEntryViews=[["Hoenn", "Battle Frontier East", "26_14", "Battle Frontier", "Battle Frontier · section 26_14", "Battle Frontier · East plaza"], ["Johto", "National Park Contest", "487", "National Park", "National Park · section 487", "National Park · Contest reference"], ["Johto", "National Park Unused", "488", "National Park", "National Park · section 488", "National Park · Unused original variant"], ["Sinnoh", "Lake Verity Low Water", "311", "Lake Verity", "Lake Verity · section 311", "Lake Verity · Low-water reference"], ["Sinnoh", "Lake Valor Drained", "314", "Lake Valor", "Lake Valor · section 314", "Lake Valor · Drained reference"], ["Sinnoh", "Lake Acuity Low Water", "317", "Lake Acuity", "Lake Acuity · section 317", "Lake Acuity · Low-water reference"], ["Sinnoh", "Spear Pillar Distorted", "221", "Spear Pillar", "Spear Pillar · section 221", "Spear Pillar · Distorted reference"], ["Sinnoh", "Pal Park Field", "251", "Pal Park", "Pal Park · section 251", "Pal Park · Outdoor field"]];
    const extraSinnoh={names:{262:"Stark Mountain",581:"Distortion World · B7F",582:"Distortion World · Giratina room"},groups:{"Stark Mountain":[262],"Distortion World":[581,582]},unit:32};

    const hqRefs={'Galactic Warehouse':readFirst('Galactic Warehouse','Sinnoh'),'Team Galactic HQ':readFirst('Team Galactic HQ','Sinnoh')},hqRows=[["warehouse-east-stairs","Galactic Warehouse","310","w1",81,3,"309","w1",3,7,false],["warehouse-up-b1f","Galactic Warehouse","309","w0",11,3,"305","w7",46,3,true],["warehouse-west-panel","Galactic Warehouse","305","w10",39,3,"305","w11",32,3,true],["warehouse-next-panel","Galactic Warehouse","305","w12",36,8,"305","w13",1,8,true],["warehouse-up-1f","Galactic Warehouse","305","w3",4,3,"306","w0",7,3,true],["warehouse-2f-west-panel","Galactic Warehouse","306","w5",1,3,"306","w6",17,5,true],["warehouse-down-2f","Galactic Warehouse","306","w1",24,3,"305","w5",27,3,true],["warehouse-down-to-key","Galactic Warehouse","305","w6",11,3,"310","w0",50,3,true],["hq-enter-2f","Team Galactic HQ","305","w4",19,14,"306","w2",10,11,false],["hq-meeting-panel","Team Galactic HQ","306","w10",29,13,"569","w0",24,6,false],["hq-hall-west-panel","Team Galactic HQ","569","w1",1,12,"306","w9",52,6,false],["hq-rest-room-stairs","Team Galactic HQ","306","w4",50,3,"307","w1",47,3,true],["hq-3f-west-panel","Team Galactic HQ","307","w4",15,13,"307","w3",6,14,false],["hq-cyrus-stairs","Team Galactic HQ","307","w2",10,11,"308","w0",3,15,true],["hq-lab-panel","Team Galactic HQ","308","w1",22,3,"497","w0",1,11,false],["hq-control-room-door","Team Galactic HQ","497","w1",36,2,"494","w0",8,13,false]],hqRooms={};
    const hqRaw=(area,id)=>JSON.stringify([hqRefs[area].routeId,'exits',id]);
    extraSinnoh.groups['Galactic HQ']=[];
    const hqRoom=(id,name)=>{
     extraSinnoh.names[id]=name;
     if(!extraSinnoh.groups['Galactic HQ'].includes(id))extraSinnoh.groups['Galactic HQ'].push(id);
     return hqRooms[id]??={bounds:[0,0,3,1],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0},{x:2,z:0}],walkGridUnit:32,walkGrid:Buffer.alloc(3072,3).toString('base64'),markers:[]};
    };
    const hqAdd=(room,marker)=>{if(!room.markers.some(m=>m.key===marker.key))room.markers.push({...marker,reciprocal:true});};
    for(const [id,area] of hqRows){const d=sproutCard.guideObjectiveDescriptor(hqRefs[area],hqRaw(area,id));assert(d);hqAdd(hqRoom(d.section,d.sourceName),d.goal);hqAdd(hqRoom(d.target,d.exitName),d.reciprocal);}

    const magmaRef=readFirst('Magma Hideout','Hoenn'),magmaIds=["magma-hideout-first-door","magma-hideout-second-door","magma-hideout-maxie-door"],magmaRaw=id=>JSON.stringify([magmaRef.routeId,'exits',id]),magmaRooms={};
    bDir.groups['Magma Hideout']=[];
    const magmaRoom=(id,name)=>{bDir.names[id]=name;if(!bDir.groups['Magma Hideout'].includes(id))bDir.groups['Magma Hideout'].push(id);return magmaRooms[id]??={bounds:[0,0,60,40],complete_terrain:true,cells:[{x:0,z:0,w:60,h:40}],walkGridUnit:1,walkGrid:Buffer.alloc(2400,3).toString('base64'),markers:[]};};
    for(const id of magmaIds){const d=sproutCard.guideObjectiveDescriptor(magmaRef,magmaRaw(id));assert(d);magmaRoom(d.section,d.sourceName).markers.push({...d.goal,reciprocal:true});magmaRoom(d.target,d.exitName).markers.push({...d.reciprocal,reciprocal:true});}
    const extraDirs={Johto:parkDirectory,Hoenn:bDir,Sinnoh:extraSinnoh};
    for(const [region,name,id,group,label] of [...extraEntryViews,...alternateEntryViews]){const d=extraDirs[region];d.names[id]=label;d.groups[group]=[...new Set([...(d.groups[group]||[]).map(String),id])];}

    const gateDoor=(key,x,y,name,zone,matrix,back,bx,by)=>({key,type:'warp',label:'Gate doorway',x:x/32,y:y/32,footprint:[1,3],arrivalKey:back,destination:{name,zone,matrix,arrival:[bx/32,by/32]}});
    const accGateOut=gateDoor('397:5',.5,7.5,'Accumula Gate',320,null,'320:0',15.5,4.5);
    const accGateBack=gateDoor('320:0',15.5,4.5,'Accumula Town',397,'0','397:5',.5,7.5);
    const gateRouteOut=gateDoor('320:1',1.5,4.5,'Route 2',319,'0','319:0',25.5,39.5);
    const routeGateBack=gateDoor('319:0',25.5,39.5,'Accumula Gate',320,null,'320:1',1.5,4.5);
    const accOutside=uCatalog.areas.find(a=>a.name==='Accumula Town').views[0];accOutside.matrix='0';accOutside.markers.push(accGateOut);
    uCatalog.areas.push({name:'Accumula Gate',views:[{label:'Gate room',kind:'native',zone:320,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[accGateBack,gateRouteOut]}]});
    uCatalog.areas.push({name:'Route 2',views:[{label:'Outdoor map',kind:'native',zone:319,matrix:'0',w:1,h:2,cells:[{x:0,y:0,id:0,size:1},{x:0,y:1,id:0,size:1}],markers:[routeGateBack]}]});
    const homeRef=readFirst('Nuvema Town'),biancaGoal=JSON.stringify([homeRef.routeId,'npcs','interaction:unova:nuvema-town:bianca-house-dialogue']),cherenGoal=JSON.stringify([homeRef.routeId,'npcs','interaction:unova:nuvema-town:cheren-lab-dialogue']);
    const openingActor=(id,x,y)=>{let r=allUnova.find(r=>r.area==='Nuvema Town'&&r.id===id);return {type:r.type,key:r.key,script:r.script,x,y,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}};
    const biancaHome=openingActor('interaction:unova:nuvema-town:bianca-house-dialogue',5.5/32,6.5/32),cherenLab=openingActor('interaction:unova:nuvema-town:cheren-lab-dialogue',9.5/32,5.5/32);
    const homeView=(label,zone,markers)=>({label,kind:'native',zone,w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers});
    const door=(key,zone,x,y,box)=>({key,type:'warp',label:'Door',x:x/32,y:y/32,conditional:false,hitbox:box.map(n=>n/32),destination:{name:'Nuvema Town',zone}});
    const playerHomeDoor=door('389:0',390,14.5,12.5,[11,9,18,14]),biancaHomeDoor=door('389:1',392,8.5,21.5,[6,18,13,23]);
    const townView={...homeView('Outdoor map',389,[playerHomeDoor,biancaHomeDoor,door('389:3',396,9.5,4.5,[5,0,14,5]),cherenLab]),matrix:'0'};
    uCatalog.areas.push({name:'Nuvema Town',views:[townView,homeView('Bianca’s house',392,[biancaHome]),homeView('Lab',396,[])]});
    // Generate the two home floors through the actual hosted catalog path.
    // This catches a dropped reciprocal arrival key, which a hand-built
    // browser fixture would otherwise conceal.
    const homeSource={zoneDirectory:[390,391].map(zone=>({zone,name:'Nuvema Town',regional:[]})),matrices:{},interiorArtwork:{zones:{390:{'0_0':{path:'floor.png'}},391:{'0_0':{path:'floor.png'}}}},nativeEntities:{zones:{390:['390:actor:0']},records:{'390:actor:0':{kind:'actor',id:0,script:2,sprite:147,anchor:[0,0,6,5],conditional:false}}},nativeWarps:{records:{'390:1':{zone:390,id:1,target_zone:391,target_warp:0,anchor:[0,0,2,2],width:1,height:1,reciprocal:true},'391:0':{zone:391,id:0,target_zone:390,target_warp:1,anchor:[0,0,9,2],width:1,height:1,reciprocal:true}}}};
    const homeRaw=Buffer.from('const D='+JSON.stringify(homeSource)+';const $=id=>document.getElementById(id);');
    const generatedHome=await require('../beta-map-catalog.cjs').buildCatalog({viewer:{data:require('node:zlib').deflateRawSync(homeRaw),plainBytes:homeRaw.length},manifest:{'floor.png':0}});
    uCatalog.areas.find(a=>a.name==='Nuvema Town').views.push(...generatedHome.areas[0].views);
    const route13Ref=readFirst('Route 13'),route13Rows=allUnova.filter(r=>r.area==='Route 13'&&r.kind==='interaction');
    assert.equal(route13Rows.length,6);
    const route13View=(zone,label)=>{
     const outdoor=zone===370,w=outdoor?4:1,h=outdoor?4:1;
     return {kind:'native',label,zone,...(outdoor?{matrix:'0'}:{}),w,h,cells:Array.from({length:w*h},(_,i)=>({x:i%w,y:Math.floor(i/w),id:0,size:1})),
      markers:route13Rows.filter(r=>Number(r.key.split(':')[0])===zone).map(r=>({key:r.key,type:'actor',script:r.script,x:r.anchor[0]-(outdoor?20:0)+(r.anchor[2]+.5)/32,y:r.anchor[1]-(outdoor?5:0)+(r.anchor[3]+.5)/32,...markerAnnotation(r.area,r.key,'actor',{kind:'actor',script:r.script,sprite:r.sprite,anchor:r.anchor})}))};
    };
    uCatalog.areas.push({name:'Route 13',views:[route13View(370,'Outdoor map'),route13View(371,'Veteran house'),route13View(373,'Tutor house')]});
    const chamberRef=readFirst('Guidance Chamber'),chamberRows=allUnova.filter(r=>r.area==='Guidance Chamber');
    assert.equal(chamberRows.length,5);
    uCatalog.areas.push({name:'Guidance Chamber',views:[homeView('Guidance Chamber',335,chamberRows.map(r=>({key:r.key,type:r.type,script:r.script,x:(r.anchor[2]+.5)/32,y:(r.anchor[3]+.5)/32,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})})))]});
    const orbRef=readFirst('Marvelous Bridge'),orbRows=allUnova.filter(r=>r.area==='Marvelous Bridge'&&r.id==='interaction:unova:marvelous-bridge:shadow-triad');
    assert.equal(orbRows.length,3);
    const orbView={kind:'native',zone:263,label:'Section 263',w:6,h:2,cells:Array.from({length:12},(_,i)=>({x:i%6,y:Math.floor(i/6),id:0,size:1})),markers:orbRows.map(r=>({key:r.key,type:r.type,script:r.script,conditional:true,x:r.anchor[0]+(r.anchor[2]+.5)/32,y:r.anchor[1]+(r.anchor[3]+.5)/32,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}))};
    uCatalog.areas.push({name:'Marvelous Bridge',views:[{...orbView,zone:303,label:'Section 303',markers:[]},orbView]});
    const dragonRef=readFirst('Dragonspiral Tower'),dragonPrior=JSON.stringify([dragonRef.routeId,'items','elixir']),dragonGoal=JSON.stringify([dragonRef.routeId,'npcs','interaction:unova:dragonspiral-tower:n-roof-dialogue']);
    const dragonActor=(id,x,y)=>{const r=allUnova.find(r=>r.area==='Dragonspiral Tower'&&r.id===id);return {type:r.type,key:r.key,script:r.script,x:x/32,y:y/32,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}};
    const dragonDoor={type:'warp',key:'212:1',x:4.5/32,y:2.5/32,arrivalKey:'213:0',destination:{name:'Dragonspiral Tower',zone:213,arrival:[.5/32,1.5/32]}};
    const dragonBack={type:'warp',key:'213:0',x:.5/32,y:1.5/32,arrivalKey:'212:1',destination:{name:'Dragonspiral Tower',zone:212,arrival:[4.5/32,2.5/32]}};
    const dragonLower=homeView('Section 212',212,[dragonActor('elixir',.5,1.5),dragonDoor]),dragonUpper=homeView('Summit',213,[dragonBack,dragonActor('interaction:unova:dragonspiral-tower:n-roof-dialogue',4.5,2.5)]);
    const dragonMesh={interiorNavigation:{zones:{212:{cells:{'0_0':1}}},models:{1:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
    dragonLower.referenceWalks=require('../beta-map-catalog.cjs').referenceWalks(dragonMesh,{...dragonLower,origin:[0,0]},new Set(['212:1']));
    assert.equal(dragonLower.referenceWalks.length,1);
    const plasmaView=(area,zone)=>homeView('Section '+zone,zone,allUnova.filter(r=>r.area===area&&r.key.startsWith(zone+':')&&r.id?.includes('plasma-')).map(r=>({key:r.key,type:r.type,script:r.script,sprite:r.sprite,x:(r.anchor[2]+.5)/32,y:(r.anchor[3]+.5)/32,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})})));
    uCatalog.areas.push({name:'Dragonspiral Tower',views:[dragonLower,dragonUpper,plasmaView('Dragonspiral Tower',210)]});
    const unovaVictoryRef=readFirst('Victory Road','Unova'),unovaVictorySpecs={"unova:victory-road|unova-vr-first-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the first cave staircase","kind":"exits","type":"door","view":{"zone":215,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":216,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"215:1","x":0.515625,"y":0.765625,"arrivalKey":"216:0","footprint":[1,1],"destination":{"name":"Victory Road","zone":216,"arrival":[0.390625,0.328125],"matrix":null}},"back":{"key":"216:0","x":0.390625,"y":0.328125,"arrivalKey":"215:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":215,"arrival":[0.515625,0.765625],"matrix":null}},"note":"Original-map staircase reference. After passing the eight badge gates, enter the first cave and walk around the pool to the east-side stairs. Confirm after arriving in the room with Ace Trainer Shanta. The Surf pickup is separate. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-east-cave-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the staircase in the eastern cave","kind":"exits","type":"door","view":{"zone":220,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":219,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"220:1","x":0.109375,"y":0.515625,"arrivalKey":"219:0","footprint":[1,1],"destination":{"name":"Victory Road","zone":219,"arrival":[0.359375,0.453125],"matrix":null}},"back":{"key":"219:0","x":0.359375,"y":0.453125,"arrivalKey":"220:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":220,"arrival":[0.109375,0.515625],"matrix":null}},"note":"Original-map staircase reference. Pass Shanta and exit south. Slide through the first fence gap, stay on the right at the bottom and enter the eastern cave; walk around its pool to the western staircase. The outdoor slide and re-entry are text references only; confirm the staircase after arriving upstairs. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-dwayne-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb toward Ace Trainer Dwayne","kind":"exits","type":"door","view":{"zone":219,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":221,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"219:2","x":0.234375,"y":0.140625,"arrivalKey":"221:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":221,"arrival":[0.234375,0.140625],"matrix":null}},"back":{"key":"221:1","x":0.234375,"y":0.140625,"arrivalKey":"219:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":219,"arrival":[0.234375,0.140625],"matrix":null}},"note":"Original-map staircase reference. From the upstairs eastern-side chamber, take the north staircase toward Ace Trainer Dwayne. The hidden Ultra Ball is optional. Confirm after reaching his room. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-west-cave-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the far-west cave staircase","kind":"exits","type":"door","view":{"zone":222,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":223,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"222:1","x":0.359375,"y":0.109375,"arrivalKey":"223:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":223,"arrival":[0.171875,0.140625],"matrix":null}},"back":{"key":"223:2","x":0.171875,"y":0.140625,"arrivalKey":"222:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":222,"arrival":[0.359375,0.109375],"matrix":null}},"note":"Original-map staircase reference. Leave Dwayne’s chamber to the south, then use the far-left cave at the higher ledge. Take the staircase to Black Belt Tyrone. The cliffside entrance is written guidance only; the marked original indoor staircase is the reference. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-doctor-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb to Doctor Logan’s room","kind":"exits","type":"door","view":{"zone":223,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":224,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"223:1","x":0.359375,"y":0.421875,"arrivalKey":"224:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":224,"arrival":[0.265625,0.578125],"matrix":null}},"back":{"key":"224:2","x":0.265625,"y":0.578125,"arrivalKey":"223:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":223,"arrival":[0.359375,0.421875],"matrix":null}},"note":"Original-map staircase reference. Pass Tyrone and take the staircase toward Doctor Logan. His battle and healing stop are separate optional interactions. Confirm after reaching the doctor’s room. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-fifth-floor":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb above Doctor Logan","kind":"exits","type":"door","view":{"zone":224,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":225,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"224:1","x":0.421875,"y":0.203125,"arrivalKey":"225:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":225,"arrival":[0.171875,0.390625],"matrix":null}},"back":{"key":"225:1","x":0.171875,"y":0.390625,"arrivalKey":"224:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":224,"arrival":[0.421875,0.203125],"matrix":null}},"note":"Original-map staircase reference. Follow the upper path around the doctor’s room to the staircase to 5F; the Strength shortcut and Calcium detour are optional. Confirm after reaching 5F. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-sixth-floor":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb to Ace Trainer David’s room","kind":"exits","type":"door","view":{"zone":225,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":226,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"225:2","x":0.234375,"y":0.140625,"arrivalKey":"226:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":226,"arrival":[0.578125,0.515625],"matrix":null}},"back":{"key":"226:2","x":0.578125,"y":0.515625,"arrivalKey":"225:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":225,"arrival":[0.234375,0.140625],"matrix":null}},"note":"Original-map staircase reference. Stay inside on 5F rather than dropping for optional items. Climb the next staircase to David’s room on 6F. Confirm after reaching 6F. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-final-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the last staircase to 7F","kind":"exits","type":"door","view":{"zone":227,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":228,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"227:1","x":0.390625,"y":0.390625,"arrivalKey":"228:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":228,"arrival":[0.421875,0.140625],"matrix":null}},"back":{"key":"228:2","x":0.421875,"y":0.140625,"arrivalKey":"227:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":227,"arrival":[0.390625,0.390625],"matrix":null}},"note":"Original-map staircase reference. Use the eastern exit from David’s room and slide through the right-hand fence gap. Enter the cave and proceed north past Veteran Martell to the final upstairs passage. The outdoor slide is not pinned. Confirm after reaching 7F. Exact path and current access remain unverified."}},unovaVictoryViews=new Map();
    const vrView=q=>{if(!unovaVictoryViews.has(q.zone))unovaVictoryViews.set(q.zone,{...q,label:'Section '+q.zone,cells:Array.from({length:q.w*q.h},(_,i)=>({x:i%q.w,y:Math.floor(i/q.w),id:0,size:1})),markers:[]});return unovaVictoryViews.get(q.zone);};
    for(const s of Object.values(unovaVictorySpecs)){vrView(s.view).markers.push({...s.door,type:'warp',conditional:false});vrView(s.reverseView).markers.push({...s.back,type:'warp',conditional:false});}
    uCatalog.areas.push({name:'Victory Road',views:[{kind:'native',zone:214,label:'Section 214',w:2,h:2,cells:[{x:0,y:0,id:0,size:1}],markers:[]},...unovaVictoryViews.values()]});
    const relicRef=readFirst('Relic Castle'),coldRef=readFirst('Cold Storage');
    const coldDoor={key:'192:1',type:'warp',x:5.5/32,y:7.5/32,conditional:false,arrivalKey:'193:0',destination:{name:'Cold Storage',zone:193,arrival:[3.5/32,17.5/32]}},coldBack={key:'193:0',type:'warp',x:3.5/32,y:17.5/32,conditional:false,arrivalKey:'192:1',footprint:[3,1],destination:{name:'Cold Storage',zone:192,arrival:[5.5/32,7.5/32]}};
    const coldWarehouse=homeView('Section 192',192,[coldDoor]),coldContainer=plasmaView('Cold Storage',193);coldContainer.markers.push(coldBack);
    uCatalog.areas.push({name:'Relic Castle',views:[homeView('Section 160',160,[]),...([161,162,163,164].map(z=>plasmaView('Relic Castle',z)))]},{name:'Cold Storage',views:[coldWarehouse,coldContainer]});

    const rescueRefs={'Wellspring Cave':readFirst('Wellspring Cave'),'Pinwheel Forest':readFirst('Pinwheel Forest')},rescueSpecs=[{"area":"Wellspring Cave","zone":324,"floor":"1F","room":"plasma-wellspring-room","groupId":"interaction:unova:wellspring-cave:plasma-rescue","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","trainerSource":"https://www.youtube.com/watch?v=FQnWFZ_UYdY&t=1720s","trainerIds":["npc:unova:team-plasma-grunt-1","npc:unova:team-plasma-grunt-2","npc:unova:team-plasma-grunt-3"],"actorKeys":["324:actor:2","324:actor:3","324:actor:4","324:actor:5"],"viewWidth":1,"viewHeight":1,"requireActors":true},{"area":"Pinwheel Forest","zone":155,"floor":"Inner","room":"plasma-pinwheel-room","groupId":"interaction:unova:pinwheel-forest:plasma-chase","kind":"Story encounter","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","trainerSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","trainerIds":["npc:unova:pinwheel-forest:grunt1","npc:unova:pinwheel-forest:grunt2","npc:unova:pinwheel-forest:grunt3","npc:unova:pinwheel-forest:grunt4"],"actorKeys":["155:actor:5","155:actor:24","155:actor:25"],"viewWidth":4,"viewHeight":3,"requireActors":true}];
    const rescueViews={};
    for(const spec of rescueSpecs){const markers=spec.actorKeys.map(k=>{const r=allUnova.find(r=>r.area===spec.area&&r.key===k);assert(r);return {key:r.key,type:r.type,script:r.script,sprite:r.sprite,x:r.anchor[0]+(r.anchor[2]+.5)/32,y:r.anchor[1]+(r.anchor[3]+.5)/32,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}});const view={label:'Section '+spec.zone,kind:'native',zone:spec.zone,w:spec.viewWidth,h:spec.viewHeight,cells:Array.from({length:spec.viewWidth*spec.viewHeight},(_,i)=>({x:i%spec.viewWidth,y:Math.floor(i/spec.viewWidth),id:0,size:1})),markers};rescueViews[spec.area]=view;if(spec.area!=='Pinwheel Forest')uCatalog.areas.push({name:spec.area,views:[homeView('Other section',999,[]),view]});}
    let dragonBroken=false;
    let lateVariant=false;
    const lateSpecs={"unova:dragonspiral-tower|dragonspiral-entry-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb from the tower entrance","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":206,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":207,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"206:1","x":0.671875,"y":0.078125,"arrivalKey":"207:0","footprint":[2,1],"destination":{"name":"Dragonspiral Tower","zone":207,"arrival":[0.453125,0.953125],"matrix":null}},"back":{"key":"207:0","x":0.453125,"y":0.953125,"arrivalKey":"206:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":206,"arrival":[0.671875,0.078125],"matrix":null}},"note":"Use the first inner staircase to enter the tower. Confirm after reaching the next chamber. Original-map reference only; exact walking tiles and current access unverified."},"unova:dragonspiral-tower|dragonspiral-pillar-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb toward the fallen pillars","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":207,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":208,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"207:1","x":0.796875,"y":0.015625,"arrivalKey":"208:0","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":208,"arrival":[0.484375,0.828125],"matrix":null}},"back":{"key":"208:0","x":0.484375,"y":0.828125,"arrivalKey":"207:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":207,"arrival":[0.796875,0.015625],"matrix":null}},"note":"Take the next staircase into the pillar chamber. Use the fallen pillars if Strength is unavailable. Confirm after entering the room. Original-map reference only; exact walking tiles and current access unverified."},"unova:dragonspiral-tower|dragonspiral-summit-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb the rooftop staircase","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":212,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":213,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"212:1","x":0.296875,"y":0.765625,"arrivalKey":"213:0","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":213,"arrival":[0.359375,0.765625],"matrix":null}},"back":{"key":"213:0","x":0.359375,"y":0.765625,"arrivalKey":"212:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":212,"arrival":[0.296875,0.765625],"matrix":null}},"note":"After clearing the upper Plasma group, climb the staircase to the summit for N’s scene. Confirm after reaching the rooftop. Original-map reference only; exact walking tiles and current access unverified."},"unova:relic-castle|relic-story-west-stair":{"routeId":"unova:relic-castle","area":"Relic Castle","name":"Descend the western Relic Castle stair","source":"https://pokemmo.shoutwiki.com/wiki/Relic_Castle","kind":"exits","type":"door","view":{"zone":160,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":161,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"160:0","x":0.234375,"y":0.640625,"arrivalKey":"161:2","footprint":[1,1],"destination":{"name":"Relic Castle","zone":161,"arrival":[0.578125,0.609375],"matrix":null}},"back":{"key":"161:2","x":0.578125,"y":0.609375,"arrivalKey":"160:0","footprint":[1,1],"destination":{"name":"Relic Castle","zone":160,"arrival":[0.234375,0.640625],"matrix":null}},"note":"On the story return after Dragonspiral Tower, follow the edges of the sand pits to the western staircase near the fossil backpacker. Confirm after arriving on B1F. The later quicksand drops are separate. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-entrance":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Enter the castle main hallway","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":264,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":265,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"264:0","x":1.359375,"y":0.140625,"arrivalKey":"265:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":265,"arrival":[0.203125,0.453125],"matrix":null}},"back":{"key":"265:0","x":0.203125,"y":0.453125,"arrivalKey":"264:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":264,"arrival":[1.359375,0.140625],"matrix":null}},"note":"After winning the initial Elite Four segment, proceed inside the castle from the entrance landing. Confirm after entering the main hallway. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-1":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the first main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":265,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":269,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"265:1","x":1.328125,"y":0.265625,"arrivalKey":"269:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":269,"arrival":[1.328125,0.453125],"matrix":null}},"back":{"key":"269:0","x":1.328125,"y":0.453125,"arrivalKey":"265:1","footprint":[1,4],"destination":{"name":"N's Castle","zone":265,"arrival":[1.328125,0.265625],"matrix":null}},"note":"Follow the main hallway to the next staircase. Optional healing and item rooms are separate. Confirm after reaching the next hallway. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-2":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the second main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":269,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":273,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"269:4","x":0.203125,"y":0.265625,"arrivalKey":"273:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":273,"arrival":[0.203125,0.453125],"matrix":null}},"back":{"key":"273:0","x":0.203125,"y":0.453125,"arrivalKey":"269:4","footprint":[1,4],"destination":{"name":"N's Castle","zone":269,"arrival":[0.203125,0.265625],"matrix":null}},"note":"Continue along the main hallway to the opposite end and climb the stairs. Confirm after arriving upstairs. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-3":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the final main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":273,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":277,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"273:4","x":1.328125,"y":0.265625,"arrivalKey":"277:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":277,"arrival":[1.328125,0.453125],"matrix":null}},"back":{"key":"277:0","x":1.328125,"y":0.453125,"arrivalKey":"273:4","footprint":[1,3],"destination":{"name":"N's Castle","zone":273,"arrival":[1.328125,0.265625],"matrix":null}},"note":"Continue along the next hallway to its staircase toward the throne room. Confirm after reaching the upper landing. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-throne-door":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Enter the throne room","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":277,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":278,"matrix":null,"w":1,"h":2,"kind":"native"},"door":{"key":"277:1","x":0.734375,"y":0.265625,"arrivalKey":"278:0","footprint":[3,1],"destination":{"name":"N's Castle","zone":278,"arrival":[0.484375,1.890625],"matrix":null}},"back":{"key":"278:0","x":0.484375,"y":1.890625,"arrivalKey":"277:1","footprint":[3,1],"destination":{"name":"N's Castle","zone":277,"arrival":[0.734375,0.265625],"matrix":null}},"note":"Enter the throne-room door to meet N. Confirm after entering; the temporary Zekrom capture and subsequent battles are separate observations. Original-map reference only; exact walking tiles and current access unverified."}},lateRooms={"unova:dragonspiral-tower|dragonspiral-jump-room":{"region":"Unova","area":"Dragonspiral Tower","section":"209","group":"Dragonspiral Tower","label":"Section 209","roomOnly":true,"message":"Use the southern jumping platforms to reach the staircase toward the first Plasma group. Confirm after clearing the chamber; exact platform sequence and portal endpoints are not mapped. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"},"unova:dragonspiral-tower|dragonspiral-ring-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"After the first Plasma group, follow the connected ring walkways inward toward the next stair. Confirm after clearing this room; no jumping trajectory is inferred. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"}};
    const lateViews=new Map();
    const lateView=(area,q,label='Section '+q.zone)=>{
     if(!lateViews.has(area))lateViews.set(area,new Map());
     const views=lateViews.get(area);
     if(!views.has(q.zone))views.set(q.zone,{...q,label,cells:Array.from({length:q.w*q.h},(_,i)=>({x:i%q.w,y:Math.floor(i/q.w),id:0,size:1})),markers:[]});
     return views.get(q.zone);
    };
    for(const s of Object.values(lateSpecs)){lateView(s.area,s.view).markers.push({...s.door,type:'warp',conditional:false});lateView(s.area,s.reverseView).markers.push({...s.back,type:'warp',conditional:false});}
    for(const s of Object.values(lateRooms))lateView(s.area,{kind:'native',matrix:null,zone:Number(s.section),w:1,h:1},s.label);
    const theaterCollectionDoor={key:'77:0',type:'warp',conditional:false,arrivalKey:'62:6',x:.42,y:.64,footprint:[3,1],destination:{name:'Nimbasa City',zone:62,matrix:'0'}};
    lateView('Musical Theater',{kind:'native',matrix:null,zone:77,w:1,h:1}).markers.push(theaterCollectionDoor);
    lateView('Undella Town',{kind:'native',matrix:null,zone:414,w:1,h:1},'Section 414').markers.push(...[{"key":"414:0","type":"warp","conditional":false,"arrivalKey":"412:1","destination":{"name":"Undella Town","zone":412,"matrix":"0"}},{"key":"414:actor:0","type":"actor","script":10472,"label":"Relic item buyer"},{"key":"414:actor:1","type":"actor","script":3,"label":"Draco (Villa of the Riches)","conditional":true}]);
    const unovaTrainerAreaSpecs=[{"region":"Unova","area":"Route 2","routeId":"unova:route-2","section":"319","group":"Route 2","label":"Outdoor map","room":"mmo-unova-319","message":"Bianca challenges you near the north end of Route 2 before Striaton City. The reviewed original outdoor map is shown; exact battle tile and walking path are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","communitySource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","trainers":[{"id":"npc:unova:route-2:bianca","name":"Rival Bianca","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":319,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Icirrus City","routeId":"unova:icirrus-city","section":"114","group":"Icirrus City","label":"Section 114","room":"mmo-unova-114","message":"Brycen’s gym is shown. This is a gym room reference for the battle card, not a separate marker or assertion about the current rematch roster or readiness.","source":"https://pokemmo.shoutwiki.com/wiki/Icirrus_City","communitySource":"https://pikammo.fr/Pokemmo/en/locations/icirrus-city","trainers":[{"id":"npc:unova:icirrus-city:gym-leader-brycen","name":"Gym Leader Brycen","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543","floor":null,"rematchListed":true,"location":"Gym"}],"view":{"zone":114,"matrix":null,"w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":1,"size":1}],"anchors":[{"key":"114:actor:11","type":"actor","script":1,"label":"Brycen","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceTrainer":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-196","message":"These source-listed story encounters occur on B1F. The reviewed available basement artwork is shown; some terrain may be missing. No individual Grunt tile, battle order, extra encounter or walking route is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","communitySource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","trainers":[{"id":"npc:unova:chargestone-cave:grunt-b1f-1","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-2","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-3","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-4","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-5","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-6","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-7","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."}],"view":{"zone":196,"matrix":null,"w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[{"key":"196:actor:4","type":"actor","script":3298,"label":"Team Plasma (B1F story encounter)","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceMapOnly":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}}];
    for(const s of unovaTrainerAreaSpecs){const v=lateView(s.area,{kind:'native',zone:s.view.zone,matrix:s.view.matrix,w:s.view.w,h:s.view.h},s.label);v.cells=s.view.cells.map(c=>({...c,id:0}));v.markers.push(...s.view.anchors.map(m=>({...m,x:.3,y:.4})));}
    const unovaGiftAreaSpecs=[{"region":"Unova","area":"Route 2","routeId":"unova:route-2","section":"319","group":"Route 2","label":"Outdoor map","room":"mmo-unova-gift-319-mom-shoes","message":"Meet Mom just after leaving the Accumula gate for the Running Shoes. The original outdoor route is shown; exact interaction tile and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","revision":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","communitySource":"https://support.pokemmo.com/knowledgebase/article/how-to-run-and-toggle-run","item":{"id":"mom-shoes","name":"Running Shoes","kind":"gift","floor":null,"location":"Mother outside gate","quantity":null,"source":null},"role":{"id":"interaction:unova:route-2:mother","name":"Mother","kind":"Gift / reward reference","location":"Route 2, just after leaving Accumula Town","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132"},"viewRoom":"mmo-unova-319","anchors":[],"view":{"zone":319,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-gift-196-nugget","message":"Speak to both Nugget Brothers on B1F for the two Nuggets. Both original actor references form one grouped gift record; the reviewed available basement artwork is shown, not exact current-game pickup tiles.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Chargestone_Cave&oldid=66142","communitySource":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","item":{"id":"nugget","name":"Nugget","kind":"gift","floor":"B1F","location":"Nugget Brothers","quantity":2,"source":null},"role":{"id":"interaction:unova:chargestone-cave:nugget-brothers","name":"Nugget Brothers","kind":"Gift","location":"Chargestone Cave B1F","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"},"viewRoom":"mmo-unova-196","anchors":[{"key":"196:actor:0","type":"actor","script":2,"label":"Nugget Brothers","conditional":false,"referenceMapOnly":true,"referenceCandidate":true,"referenceKind":"interaction","referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"},{"key":"196:actor:1","type":"actor","script":1,"label":"Nugget Brothers","conditional":false,"referenceMapOnly":true,"referenceCandidate":true,"referenceKind":"interaction","referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}],"groupLinks":[{"key":"196:actor:0","script":2,"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","name":"Nugget Brothers","kind":"interaction","id":"interaction:unova:chargestone-cave:nugget-brothers"},{"key":"196:actor:1","script":1,"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","name":"Nugget Brothers","kind":"interaction","id":"interaction:unova:chargestone-cave:nugget-brothers"}],"view":{"zone":196,"matrix":null,"w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[{"key":"196:actor:4","type":"actor","script":3298,"label":"Team Plasma (B1F story encounter)","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceMapOnly":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}},{"region":"Unova","area":"Nimbasa City","routeId":"unova:nimbasa-city","section":"62","group":"Nimbasa City","label":"Outdoor map","room":"mmo-unova-gift-62-recorder","message":"Approach Gear Station in Nimbasa City and receive the Vs. Recorder from the trainer exiting the subway. The reviewed original outdoor station entrance is shown. Interior terrain is incomplete; exact giver tile and passage are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","communitySource":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city","item":{"id":"recorder","name":"Vs. Recorder","kind":"gift","floor":null,"location":"Trainer leaving subway","quantity":null,"source":null},"role":{"id":"interaction:unova:nimbasa-city:subway-recorder-giver","name":"Ace Trainer (Vs. Recorder)","kind":"Gift","location":"Battle Subway entrance","source":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city"},"view":{"zone":62,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1}],"anchors":[]},"anchors":[{"key":"62:7","type":"warp","label":"Native transition to Gear Station","conditional":false,"arrivalKey":"66:8","oneWay":true,"destination":{"name":"Gear Station","zone":66}}]}];
    for(const s of unovaGiftAreaSpecs){const v=lateView(s.area,{kind:'native',zone:s.view.zone,matrix:s.view.matrix,w:s.view.w,h:s.view.h},s.label);v.cells=s.view.cells.map(c=>({...c,id:0}));for(const m of [...s.view.anchors,...s.anchors])if(!v.markers.some(x=>x.key===m.key))v.markers.push({...m,x:.4,y:.5});}
    const casteliaGateSpec={"region":"Unova","area":"Castelia City","mapArea":"Castelia Gate","routeId":"unova:castelia-city","section":"51","group":"Castelia Gate","label":"Section 51","room":"castelia-bianca-gate","message":"After receiving the Insect Badge, head north through Castelia toward Route 4 and battle Bianca in the gate scene. The original Castelia Gate connects the city and Route 4; no current Bianca tile or walking path is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Castelia_City","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","trainer":{"id":"npc:unova:castelia-city:rival-bianca","name":"Rival Bianca","note":"After Insect Badge","rematchListed":false,"variantSource":"https://pokemmo.shoutwiki.com/wiki/Castelia_City"},"view":{"zone":51,"matrix":null,"w":1,"h":1,"cells":[{"x":0,"y":0,"size":1}],"anchors":[]},"anchors":[{"key":"51:0","type":"warp","conditional":false,"arrivalKey":"32:0","destination":{"name":"Castelia City","zone":32}},{"key":"51:1","type":"warp","conditional":false,"arrivalKey":"326:1","destination":{"name":"Route 4","zone":326}}]};
    {const s=casteliaGateSpec,v=lateView(s.mapArea,{kind:"native",zone:s.view.zone,matrix:s.view.matrix,w:s.view.w,h:s.view.h},s.label);v.cells=s.view.cells.map(c=>({...c,id:0}));v.markers.push(...s.anchors.map((m,i)=>({...m,x:.15,y:.05+i*.4})));}
    const lateCatalog=()=>({...uCatalog,areas:[...uCatalog.areas.filter(a=>!lateViews.has(a.name)),...Array.from(lateViews,([name,views])=>({name,views:[...views.values()]}))]});

    const denRecord={id:'meloetta',area:'Anville Town',feature:'Meloetta legendary raid',kind:'Raid den',note:'Exact den tile and current activation unverified.',placement:'area only',historical:false,zoneCandidates:[418],sources:['https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/']};
    const denFixture={zoneDirectory:[{zone:418,name:'Anville Town',anville:true,regional:[]}],matrices:{},pokemmoOverlay:{areas:{anville:{image:'town.png'}}},pokemmoOverlayReview:{schema:'pokemmo-overlay-review-v1',records:[denRecord,{...denRecord,id:'old-event',feature:'Past event fixture',historical:true}]},overlayChunkRecovery:{review:{zones:{418:{cells:{'0_0':{chunk:[0,0],markers:[{id:'anville-den-stair-bottom',kind:'footage-registration',label:'Raid den staircase bottom',tile:[44,16],note:'Registered approach; interaction tile unverified.'}]}}}}}}};
    const denRaw=Buffer.from('const D='+JSON.stringify(denFixture)+';const $=id=>document.getElementById(id);');
    const denCatalog=await require('../beta-map-catalog.cjs').buildCatalog({viewer:{data:require('node:zlib').deflateRawSync(denRaw),plainBytes:denRaw.length},manifest:{'town.png':0}});
    uCatalog.areas.push(...denCatalog.areas);
    const giantRef=readFirst('Giant Chasm'),giantGoal=JSON.stringify([giantRef.routeId,'items','cave-tinymushroom-4']),giantRow=allUnova.find(r=>r.area==='Giant Chasm'&&r.id==='cave-tinymushroom-4');
    const giantMarker={type:giantRow.type,key:giantRow.key,script:giantRow.script,x:4.5/32,y:2.5/32,conditional:true,...markerAnnotation(giantRow.area,giantRow.key,giantRow.type,{kind:giantRow.type,script:giantRow.script,anchor:giantRow.anchor})};
    const giantDoor={type:'warp',key:'230:0',x:4.5/32,y:2.5/32,arrivalKey:'231:0',destination:{name:'Giant Chasm',zone:231,arrival:[.5/32,1.5/32]}};
    const giantBack={type:'warp',key:'231:0',x:.5/32,y:1.5/32,arrivalKey:'230:0',destination:{name:'Giant Chasm',zone:230,arrival:[4.5/32,2.5/32]}};
    const giantExterior=homeView('Outdoor map',230,[giantDoor]),giantCave=homeView('Cave',231,[giantBack,giantMarker]);
    const giantMesh={interiorNavigation:{zones:{231:{cells:{'0_0':1}}},models:{1:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
    giantCave.referenceWalks=require('../beta-map-catalog.cjs').referenceWalks(giantMesh,{...giantCave,origin:[0,0]},new Set(['231:0']));
    assert.equal(giantCave.referenceWalks.length,1);
    uCatalog.areas.push({name:'Giant Chasm',views:[giantExterior,giantCave]});
    const pfRef=readFirst('Pinwheel Forest'),pNet=allUnova.find(r=>r.area==='Pinwheel Forest'&&r.id==='net'),pEther=allUnova.find(r=>r.area==='Pinwheel Forest'&&r.id==='ether1');
    const pfMarker=(r,x,y)=>({type:r.type,key:r.key,script:r.script,x:x/32,y:y/32,conditional:true,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})});
    const pfNet=JSON.stringify([pfRef.routeId,'items','net']),pfEther=JSON.stringify([pfRef.routeId,'items','ether1']),pfRemoved=JSON.stringify([pfRef.routeId,'items','ether2']);
    const pfOutside=homeView('Outer',154,[pfMarker(pEther,.5,1.5),pfMarker(pNet,4.5,2.5)]),pfInside=rescueViews['Pinwheel Forest'];
    const pfMesh={interiorNavigation:{zones:{154:{cells:{'0_0':1}}},models:{1:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
    pfOutside.referenceWalks=require('../beta-map-catalog.cjs').referenceWalks(pfMesh,{...pfOutside,origin:[0,0]});
    assert.equal(pfOutside.referenceWalks.length,1);
    const rockRows=allUnova.filter(r=>r.referenceObjectGroup==='pinwheel-challenge-rock');
    pfOutside.markers.push(...rockRows.map(r=>pfMarker(r,r.anchor[2]+.5,r.anchor[3]+.5)));
    pfInside.markers.push(...allUnova.filter(r=>r.referenceObjectGroup==='pinwheel-moss-rock').map(r=>pfMarker(r,r.anchor[2]+.5,r.anchor[3]+.5)));
    uCatalog.areas.push({name:'Pinwheel Forest',views:[pfInside,pfOutside]});
    const r5Ref=readFirst('Route 5'),r5Potion=JSON.stringify([r5Ref.routeId,'items','hyper']),r5Ball=JSON.stringify([r5Ref.routeId,'items','ball']);
    const r5Rows=['hyper','ball'].map(id=>allUnova.find(r=>r.area==='Route 5'&&r.id===id));
    const r5View=homeView('Road',329,[pfMarker(r5Rows[0],.5,1.5),pfMarker(r5Rows[1],4.5,2.5)]);
    uCatalog.areas.push({name:'Route 5',views:[r5View]});
    const r7Ref=readFirst('Route 7'),r7Rows=allUnova.filter(r=>r.actorAliasGroup==='unova-route7-elmer-version-alias');
    const r7View=homeView('Road',337,r7Rows.map(r=>({...pfMarker(r,23.5,3.5),sprite:0,sw:16,sh:16})));
    uCatalog.areas.push({name:'Route 7',views:[r7View]});

    const storyLandmarkSpecs={"unova:nacrene-city|npc:unova:nacrene-city:n":{"routeId":"unova:nacrene-city","area":"Nacrene City","name":"N","type":"door","view":{"zone":16,"matrix":"0","w":2,"h":1,"kind":"native"},"reverseView":{"zone":17,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"16:11","x":1.140625,"y":0.171875,"arrivalKey":"17:0","destination":{"name":"Nacrene City","zone":17,"arrival":[0.359375,0.890625]},"footprint":[1,1]},"back":{"key":"17:0","x":0.359375,"y":0.890625,"arrivalKey":"16:11","destination":{"name":"Nacrene City","zone":16,"matrix":"0","arrival":[1.140625,0.171875]},"footprint":[3,1]},"note":"N approaches outside the Museum/Gym entrance. The dot marks the original doorway, not N’s exact battle tile. Defeat N before entering."},"unova:castelia-city|npc:unova:castelia-city:team-plasma-grunt":{"routeId":"unova:castelia-city","area":"Castelia City","name":"Team Plasma Grunt","type":"door","view":{"zone":31,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":56,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"31:3","x":0.203125,"y":1.015625,"arrivalKey":"56:0","destination":{"name":"Castelia City","zone":56,"arrival":[0.203125,0.390625]},"footprint":[1,3]},"back":{"key":"56:0","x":0.203125,"y":0.390625,"arrivalKey":"31:3","destination":{"name":"Castelia City","zone":31,"arrival":[0.203125,1.015625]},"footprint":[3,1]},"note":"Approach the building opposite Castelia Gym and battle the Plasma Grunt outside. The dot marks the original doorway, not the grunt’s exact battle tile."},"unova:dreamyard|npc:unova:dreamyard:grunt-1":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"After clearing the Cut tree, approach the two Grunts near Munna. This marks the original rescue scene, not the individual battle tile or battle order."},"unova:dreamyard|npc:unova:dreamyard:grunt-2":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"Defeat the second Plasma Grunt in the same Munna rescue scene. The dot marks the original scene, not a separate walking destination."},"unova:nimbasa-city|npc:unova:nimbasa-city:team-plasma-grunt":{"routeId":"unova:nimbasa-city","area":"Nimbasa City","name":"Team Plasma Grunt","type":"group","view":{"zone":62,"matrix":"0","w":2,"h":2,"kind":"native"},"actors":[["62:actor:8",1.484375,1.546875,2000],["62:actor:9",1.515625,1.578125,2000]],"note":"Rescue the Day-Care Man at the southern entrance. The dot marks the two original Plasma scene actors, not the precise current battle tile. Battle the required Grunt, then speak to the man for the Bicycle."}};
    const storyFixtureView=(v,label,markers)=>({...v,label,cells:Array.from({length:v.w*v.h},(_,i)=>({x:i%v.w,y:Math.floor(i/v.w),id:0,size:1})),markers});
    const storyFixtureRefs=new Map(),storyFixtureCases=[];
    for(const [k,r] of Object.entries(storyLandmarkSpecs)){
     const id=k.split('|')[1],ref=readFirst(r.area);storyFixtureRefs.set(r.area,ref);storyFixtureCases.push({area:r.area,id,goal:JSON.stringify([ref.routeId,'trainers',id]),spec:r});
     if(uCatalog.areas.some(a=>a.name===r.area))continue;
     const views=r.type==='door'?[storyFixtureView(r.view,'Story approach',[{...r.door,type:'warp',conditional:false}]),storyFixtureView(r.reverseView,'Inside',[{...r.back,type:'warp',conditional:false}])]:[storyFixtureView(r.view,r.area==='Dreamyard'?'Dreamyard ruins':'Outdoor map',r.actors.map(([key,x,y,script])=>({key,x,y,script,type:'actor',conditional:true,referenceCandidate:true,referenceKind:'interaction',referenceMapOnly:true})))];
     uCatalog.areas.push({name:r.area,views});
    }
    const twistRef=readFirst('Twist Mountain'),twistActor=allUnova.find(r=>r.key==='198:actor:2'),twistGoal=JSON.stringify([twistRef.routeId,'trainers',twistActor.trainerId]);
    storyFixtureRefs.set('Twist Mountain',twistRef);
    const twistView={...homeView('Outdoor map',198,[pfMarker(twistActor,16.5,23.5)]),matrix:'0'};
    uCatalog.areas.push({name:'Twist Mountain',views:[homeView('Other floor',200,[]),twistView]});
    const skullRow=allUnova.find(r=>r.key==='155:actor:26'),skullGoal=JSON.stringify([pfRef.routeId,'items','skull']);
    pfInside.markers.push(pfMarker(skullRow,21.5,6.5));


    const forestRef=readFirst('Viridian Forest','Kanto'),forestGoal=JSON.stringify([forestRef.routeId,'exits','kanto-forest-north']);
    const crossing=require('../v5-map-npc-card.js').guideObjectiveDescriptor(forestRef,forestGoal);
    const forestGrid=Buffer.alloc(54*69);
    for(let y=10;y<=61;y++)forestGrid[y*54+29]=3;
    for(let x=5;x<=29;x++)forestGrid[10*54+x]=3;
    const forestSection={bounds:[0,0,54,69],complete_terrain:true,walkGrid:forestGrid.toString('base64'),cells:[{x:0,z:0,w:54,h:69}],markers:[crossing.entry,crossing.goal]};
    const inverseSection=marker=>({bounds:[0,0,12,12],cells:[{x:0,z:0,w:12,h:12}],markers:[marker]});
    const guideHost='http://guide.fixture',release='b'.repeat(64),dir={names:{'1_47':'Silph Co.','1_50':'Silph Co. · 4F','1_51':'Silph Co. · 5F','1_0':'Viridian Forest · section 1_0','15_0':'Route 2 · section 15_0','15_3':'Route 2 · section 15_3'},groups:{'Silph Co.':['1_47','1_50','1_51'],'Viridian Forest':['1_0'],'Route 2':['15_0','15_3']},unit:1};
    dir.names['1_1']='Mt. Moon · 1F';dir.names['1_2']='Mt. Moon · B1F';dir.groups['Mt. Moon']=['1_1','1_2'];dir.names['3_10']='Saffron City';dir.names['3_11']='Saffron City';dir.groups['Saffron City']=['3_10','3_11'];dir.names['1_97']='Mt. Ember · section 1_97';dir.names['1_96']='Mt. Ember · section 1_96';dir.groups['Mt. Ember']=['1_97','1_96'];

    let silphMode=false;
    const silphIds=["silph-card-panel-out","silph-card-panel-back","silph-card-exit-panel","silph-card-return-panel","silph-rival-panel","silph-boardroom-panel"],silphRaw=id=>JSON.stringify([kref.routeId,'exits',id]),silphRooms={},cardKeyGoal=JSON.stringify([kref.routeId,'items','5f-card-key']);
    const silphRoom=(id,name)=>{dir.names[id]=name;if(!dir.groups['Silph Co.'].includes(id))dir.groups['Silph Co.'].push(id);return silphRooms[id]??={bounds:[0,0,36,24],complete_terrain:true,cells:[{x:0,z:0,w:36,h:24}],walkGridUnit:1,walkGrid:Buffer.alloc(864,3).toString('base64'),markers:[]};};
    const silphAdd=(room,m)=>{if(!room.markers.some(a=>a.key===m.key))room.markers.push({...m,reciprocal:true});};
    for(const id of silphIds){const d=sproutCard.guideObjectiveDescriptor(kref,silphRaw(id));assert(d);silphAdd(silphRoom(d.section,d.sourceName),d.goal);silphAdd(silphRoom(d.target,d.exitName),d.reciprocal);}
    silphRooms['1_51'].markers.push(kMarker('5f-card-key',22,21));

    const dungeonRefs={'Pokémon Mansion':readFirst('Pokémon Mansion','Kanto'),'Victory Road':readFirst('Victory Road','Kanto')},dungeonRows=[["mansion-main-stairs","Pokémon Mansion","exits","1_59","w3",10,13,"1_60","w2",6,14],["mansion-north-stairs","Pokémon Mansion","exits","1_60","w0",9,3,"1_61","w0",8,3],["mansion-west-drop","Pokémon Mansion","rooms","1_61",null,null,null,null,null,null,null],["mansion-basement-stairs","Pokémon Mansion","exits","1_59","w4",25,27,"1_62","w0",34,29],["victory-road-first-ladder","Victory Road","exits","1_39","w0",3,2,"1_40","w0",1,9],["victory-road-second-ladder","Victory Road","exits","1_40","w1",3,3,"1_41","w0",5,2],["victory-road-boulder-drop","Victory Road","rooms","1_41",null,null,null,null,null,null,null],["victory-road-return-ladder","Victory Road","exits","1_40","w2",34,9,"1_41","w1",34,9],["victory-road-final-ladder","Victory Road","exits","1_41","w2",37,10,"1_40","w3",38,9],["kanto-victory-road-cross","Victory Road","exits","1_40","w6",48,12,"3_42","w1",18,28]],dungeonRooms={};
    const dungeonRaw=(area,kind,id)=>JSON.stringify([dungeonRefs[area].routeId,kind,id]);
    Object.assign(dir.groups,{'Pokémon Mansion':['1_59','1_60','1_61','1_62'],'Victory Road':['1_39','1_40','1_41'],'Cinnabar Island':['3_8'],'Route 23':['3_42']});
    Object.assign(dir.names,{"1_59":"Pokémon Mansion · 1F","1_60":"Pokémon Mansion · 2F","1_61":"Pokémon Mansion · 3F","1_39":"Victory Road · 1F","1_40":"Victory Road · 2F","1_41":"Victory Road · 3F","1_62":"Pokémon Mansion · B1F","3_42":"Route 23","3_8":"Cinnabar Island"});
    const dungeonRoom=id=>dungeonRooms[id]??={bounds:[0,0,60,50],complete_terrain:true,cells:[{x:0,z:0,w:60,h:50}],walkGridUnit:1,walkGrid:Buffer.alloc(3000,3).toString('base64'),markers:[]};
    const dungeonAdd=(id,m)=>{const r=dungeonRoom(id);if(!r.markers.some(a=>a.key===m.key))r.markers.push({...m,reciprocal:true});};
    for(const [id,area,kind] of dungeonRows){const d=sproutCard.guideObjectiveDescriptor(dungeonRefs[area],dungeonRaw(area,kind,id));assert(d);dungeonRoom(d.section);if(kind==='rooms')continue;dungeonAdd(d.section,d.goal);dungeonAdd(d.target,d.reciprocal);if(d.entry){dungeonAdd(d.section,d.entry);dungeonAdd(d.entry.target,d.entryReciprocal);}}

    const groupedRocketRefs={'Mt. Moon':readFirst('Mt. Moon','Kanto'),'Slowpoke Well':readFirst('Slowpoke Well','Johto')},groupedRocketSpecs=[{"region":"Kanto","area":"Mt. Moon","room":"rocket-moon-b2f-room","floor":"B2F","trainerIds":["npc:kanto:mt-moon:grunt-3","npc:kanto:mt-moon:grunt-4"],"roleKeys":["1_3:object3","1_3:object4"],"roleIds":["map-battle-role:bpre:1_3:object3","map-battle-role:bpre:1_3:object4"],"roleSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Mt._Moon&oldid=66620"},{"region":"Johto","area":"Slowpoke Well","room":"rocket-well-b1f-room","trainerSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","trainerIds":["npc:johto:slowpoke-well:grunt-1","npc:johto:slowpoke-well:grunt-2","npc:johto:slowpoke-well:grunt-3"],"roleKeys":["177:o1","177:o2","177:o3"],"roleIds":["map-battle-role:ipke:177:o1","map-battle-role:ipke:177:o2","map-battle-role:ipke:177:o3"],"roleSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/"}];
    dir.names['1_3']='Mt. Moon · B2F';dir.groups['Mt. Moon'].push('1_3');dungeonRoom('1_3');
    parkDirectory.names['177']='Slowpoke Well · B1F';parkDirectory.groups['Slowpoke Well']=['177'];
    const groupedWellRoom={bounds:[0,0,2,1],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0}],markers:[]};
    const heldSpecs=[['Violet City','trade-persim','162','Violet City · Bellsprout–Onix trade house'],['Olivine City','cheri','228','Olivine City · North house'],['Blackthorn City','smoke-ball','290','Blackthorn City · East house'],['Cianwood City','berry-juice','232','Cianwood City · Kirk’s house']];
    const heldRefs=Object.fromEntries(heldSpecs.map(([area])=>[area,readFirst(area,'Johto')]));
    const heldSections=Object.fromEntries(heldSpecs.map(([area,item,section,label])=>{
     parkDirectory.names[section]=label;parkDirectory.groups[area]=[section];
     return [section,{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[]}];
    }));
    const towerRef=readFirst('Pokémon Tower','Kanto'),towerHandoff=JSON.stringify([towerRef.routeId,'exits','handoff:kanto:lavender-town']);
    const towerDoor=require('../v5-map-npc-card.js').guideObjectiveDescriptor(towerRef,towerHandoff);
    assert(towerDoor?.directHandoff);
    dir.names['1_88']='Pokémon Tower';dir.names['3_4']='Lavender Town';
    dir.groups['Pokémon Tower']=['1_88'];dir.groups['Lavender Town']=['3_4'];
    const towerSection={bounds:[0,0,24,24],cells:[{x:0,z:0,w:24,h:24}],markers:[towerDoor.goal]};
    let towerStale=false;
    const townSection=()=>({bounds:[0,0,24,24],cells:[{x:0,z:0,w:24,h:24}],markers:[towerStale?{...towerDoor.reciprocal,arrival:[0,0]}:towerDoor.reciprocal]});
    // Three-floor fixture uses reviewed Tower stair coordinates and canonical
    // item identities, but synthetic complete terrain rather than private art.
    const towerPrior=JSON.stringify([towerRef.routeId,'items','escape-rope-3f-ne-of-west-stairs']);
    const towerGoal=JSON.stringify([towerRef.routeId,'items','tinymushroom-5f-nw-part']);
    const towerDesc=require('../v5-map-npc-card.js').guideObjectiveDescriptor;
    const towerPriorDesc=towerDesc(towerRef,towerPrior),towerGoalDesc=towerDesc(towerRef,towerGoal);
    assert.equal(towerPriorDesc.section,'1_90');assert.equal(towerGoalDesc.section,'1_92');
    for(const [section,floor] of [['1_90',3],['1_91',4],['1_92',5],['1_93',6]]){dir.names[section]='Pokémon Tower · '+floor+'F';dir.groups['Pokémon Tower'].push(section)}
    const towerPickup=(d,x,z)=>({key:d.key,type:d.expected==='hidden'?'background':'object',script:d.script,x,z,referenceCandidate:true,referenceKind:d.expected,referenceArea:'Pokémon Tower',itemRefId:d.id,role:d.expected==='hidden'?'Hidden item':'Item ball appearance',nativeItemName:d.expected==='hidden'?'TinyMushroom':'Escape Rope'});
    const towerStair=(key,x,target)=>({key,type:'warp',status:'linked',x,z:10,target,arrival:[x,10]});
    const towerFloor=markers=>({bounds:[0,0,24,20],complete_terrain:true,cells:[{x:0,z:0,w:24,h:20}],walkGrid:Buffer.alloc(480,3).toString('base64'),markers});
    const towerPartialGoal=JSON.stringify([towerRef.routeId,'items','nugget-5f-south-side']),towerPartialDesc=towerDesc(towerRef,towerPartialGoal);
    let towerPartial=false,towerMiddleStale=false;
    const towerFloors=()=>({
     '1_90':towerFloor([towerPickup(towerPriorDesc,0,6),towerStair('w1',18,'1_91')]),
     '1_91':towerFloor([towerMiddleStale?{...towerStair('w1',18,'1_90'),arrival:[17,10]}:towerStair('w1',18,'1_90'),towerStair('w0',4,'1_92')]),
     '1_92':{...towerFloor([towerStair('w0',4,'1_91'),towerStair('w1',18,'1_93'),towerPickup(towerPartial?towerPartialDesc:towerGoalDesc,23,14)]),...(towerPartial?{walkGrid:Buffer.alloc(480).toString('base64')}:{})},
     '1_93':towerFloor([towerStair('w1',18,'1_92')])
    });
    // Verify the fixture itself against the production exact marker matcher
    // and portal planner before opening the iframe.
    const towerFixture=towerFloors(),towerMatcher=require('../v5-map-npc-card.js').guideObjectiveMarker;
    assert(towerMatcher(towerPriorDesc,'1_90',towerFixture['1_90'].markers));
    assert(towerMatcher(towerGoalDesc,'1_92',towerFixture['1_92'].markers));
    const towerFixturePlan=await require('../v5-incremental-map-viewer.js').planGuidePortalConnection({
     client:{async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);return {section:towerFixture[id]}}},
     region:'BPRE',release,directory:dir,targets:{goal:towerGoalDesc,prior:towerPriorDesc},matcher:towerMatcher
    });
    assert.deepEqual(towerFixturePlan?.rooms.map(r=>r.section),['1_90','1_91','1_92']);
    // Actual Guide iframe arrival lookup, with separate source and
    // destination catalogs and source-linked original apricorn identity.
    const arrivalSource=readFirst('Union Cave','Johto'),arrivalDest=readFirst('Route 33','Johto'),arrivalKey=JSON.stringify([arrivalSource.routeId,'exits','handoff:johto:route-33']),arrivalGoalKey=JSON.stringify([arrivalDest.routeId,'items','black']);
    const exitFrom=towerDesc(arrivalSource,arrivalKey),arrivalGoal=towerDesc(arrivalDest,arrivalGoalKey);
    const arrivalRecord=require('../beta-map-content-links.cjs').regionalRecords.find(r=>r.code==='IPKE'&&r.section==='37'&&r.key===arrivalGoal.key&&r.id===arrivalGoal.id);
    assert(arrivalRecord);const arrivalItem=regionalMarkerAnnotation('IPKE','37',{...arrivalRecord,nativeItemName:arrivalRecord.originalName||arrivalRecord.name});
    assert(towerMatcher(arrivalGoal,'37',[arrivalItem]));
    Object.assign(parkDirectory.names,{99:'Union Cave · 1F',37:'Route 33'});Object.assign(parkDirectory.groups,{'Union Cave':[99],'Route 33':[37]});
    const arrivalRoom=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers}};
    let arrivalBlocked=false;
    const arrivalSections=()=>({99:arrivalRoom([0,0,1,3],[arrivalBlocked?{...exitFrom.goal,requires:['Cut']}:exitFrom.goal]),37:arrivalRoom([14,14,15,15],[exitFrom.reciprocal,arrivalItem])});
    const ilexRef=readFirst('Ilex Forest','Johto'),azaleaRef=readFirst('Azalea Town','Johto'),ilexGoal=JSON.stringify([ilexRef.routeId,'items','cut']),ilexArrival=JSON.stringify([azaleaRef.routeId,'exits','handoff:johto:ilex-forest']);
    const ilexPair=towerDesc(azaleaRef,ilexArrival),ilexTarget=towerDesc(ilexRef,ilexGoal);
    const ilexRaw=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.code==='IPKE'&&r.section==='117'&&r.key===ilexTarget.key);assert(ilexRaw);
    let ilexStale=false;
    const ilexSections=()=>({'100':arrivalRoom([0,0,1,1],[{...ilexPair.goal,reciprocal:true,target_warp:0}]),'117':arrivalRoom([0,0,2,3],[{...ilexPair.reciprocal,reciprocal:true,target_warp:1},regionalMarkerAnnotation('IPKE','117',{...ilexRaw,movement:ilexStale?3:14,nativeRecordedFacing:'north'})])});
    Object.assign(parkDirectory.names,{'100':'Azalea Town · Ilex Forest gatehouse','117':'Ilex Forest · section 117'});
    Object.assign(parkDirectory.groups,{'Azalea Town':[100],'Ilex Forest':[117]});
    const gateRef=readFirst('Oreburgh Gate','Sinnoh'),gateSource=readFirst('Route 203','Sinnoh'),gateGoal=JSON.stringify([gateRef.routeId,'items','rock-smash']),gateArrival=JSON.stringify([gateSource.routeId,'exits','handoff:sinnoh:oreburgh-gate']);
    const gatePair=towerDesc(gateSource,gateArrival),gateTarget=towerDesc(gateRef,gateGoal);
    const staticActor=(section,key,movement,facing)=>{const r=require('../beta-map-content-links.cjs').regionalActorRecords.find(r=>r.code==='CPUE'&&r.section===section&&r.key===key);assert(r);return regionalMarkerAnnotation('CPUE',section,{...r,movement,nativeRecordedFacing:facing})};
    const labRef=readFirst('Sandgem Town','Sinnoh'),labGoal=JSON.stringify([labRef.routeId,'items','rowan-dex']),labTarget=towerDesc(labRef,labGoal);
    const labDoor={type:'warp',key:'w2',status:'linked',reciprocal:true,x:168,z:842,target:422,arrival:[7,15]},labBack={type:'warp',key:'w0',status:'linked',reciprocal:true,x:7,z:15,target:418,arrival:[168,842]};
    let staticFacingStale=false;
    const sinnohStaticSections=()=>({
     '344':arrivalRoom([6,23,8,24],[gatePair.goal]),
     '258':arrivalRoom([0,0,1,1],[gatePair.reciprocal,staticActor('258',gateTarget.key,staticFacingStale?3:15,'south')]),
     '418':arrivalRoom([5,26,6,27],[labDoor]),
     '422':arrivalRoom([0,0,1,1],[labBack,staticActor('422',labTarget.key,staticFacingStale?3:15,'south')])
    });
    Object.assign(extraSinnoh.names,{'344':'Route 203','258':'Oreburgh Gate · 1F','418':'Sandgem Town','422':'Sandgem Town · Pokémon Research Lab'});
    Object.assign(extraSinnoh.groups,{'Route 203':[344],'Oreburgh Gate':[258],'Sandgem Town':[418,422]});
    let undergroundArrival=null,undergroundArrivalStale=false;
    const undergroundArrivalSpecs=[{"region":"Kanto","fromArea":"Underground Route 5-6","toArea":"Route 6","source":"kanto:underground-route-5-6","dest":"kanto:route-6","id":"handoff:kanto:route-6","from":"1_32","to":"3_24","labels":["Underground Path · South entrance","Route 6"],"goals":[{"kind":"items","id":"rare","name":"Rare Candy","points":29,"facing":{}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,24,40]},{"region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 7","source":"kanto:underground-route-7-8","dest":"kanto:route-7","id":"handoff:kanto:route-7","from":"1_33","to":"3_25","labels":["Underground Path · West entrance","Route 7"],"goals":[{"kind":"items","id":"wepear","name":"Wepear Berry","points":9,"facing":{}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,24,20]},{"region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 8","source":"kanto:underground-route-7-8","dest":"kanto:route-8","id":"handoff:kanto:route-8","from":"1_35","to":"3_26","labels":["Underground Path · East entrance","Route 8"],"goals":[{"kind":"trainers","id":"npc:kanto:route-8:lass-julia","name":"Lass Julia","points":72,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,72,20]}];
    const undergroundArrivalFixture=()=>{
     const s=undergroundArrival,g=s.goals[0],source=readFirst(s.fromArea,'Kanto'),dest=readFirst(s.toArea,'Kanto'),a=towerDesc(source,JSON.stringify([s.source,'exits',s.id])),goal=towerDesc(dest,JSON.stringify([s.dest,g.kind,g.id]));
     const R=require('../beta-map-content-links.cjs'),raw=[...R.regionalRecords,...R.regionalActorRecords].find(r=>r.code==='BPRE'&&r.section===s.to&&r.key===goal.key);assert(raw);
     const marker=regionalMarkerAnnotation('BPRE',s.to,{...raw,...(raw.kind!=='interaction'?{nativeItemName:raw.originalName||raw.name}:{}),...g.facing});
     const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x,z,w,h}],markers}};
     return {source,dest,rooms:{[s.from]:room(s.aBounds,[a.goal]),[s.to]:room(s.bBounds,[undergroundArrivalStale?{...a.reciprocal,conditional:true}:a.reciprocal,marker])},directory:{...dir,names:{[s.from]:s.labels[0],[s.to]:s.labels[1]},groups:{'Underground Path':[s.from],[s.toArea]:[s.to]}}};
    };
    const fs=require('node:fs');
    const distortionRef=readFirst('Distortion World','Sinnoh'),distortionGoal=JSON.stringify([distortionRef.routeId,'rooms','distortion-giratina']);
    assert.equal(require('../v5-map-npc-card.js').guideObjectiveDescriptor(distortionRef,distortionGoal)?.section,'582');
    let namedInteriorVariant=false;
    const namedInteriors=[["Hoenn","Cove Lily Motel","13_0","Lilycove City","Lilycove City · section 13_0","Lilycove City · Cove Lily Motel 1F"],["Hoenn","Cove Lily Motel 2F","13_1","Lilycove City","Lilycove City · section 13_1","Lilycove City · Cove Lily Motel 2F"],["Hoenn","Slateport Battle Tent","9_2","Slateport City","Slateport City · section 9_2","Slateport City · Battle Tent lobby"],["Hoenn","Slateport Harbor","9_9","Slateport City","Slateport City · section 9_9","Slateport City · Harbor"],["Kanto","Celadon Condominiums","10_7","Celadon City","Celadon City · section 10_7","Celadon City · Condominiums 1F"],["Kanto","Celadon Hotel","10_19","Celadon City","Celadon City · section 10_19","Celadon City · Hotel"],["Hoenn","Lavaridge Herb Shop","4_0","Lavaridge Town","Lavaridge Town · section 4_0","Lavaridge Town · Herb Shop"],["Hoenn","Hoenn League Sidney","16_0","Ever Grande City","Ever Grande City · section 16_0","Ever Grande City · League · Sidney’s room"],["Hoenn","Hoenn League Champion","16_4","Ever Grande City","Ever Grande City · section 16_4","Ever Grande City · League · Champion’s room"],["Hoenn","Route 112 Cable Car Station","19_0","Route 112","Route 112 · section 19_0","Route 112 · Cable Car Station"],["Hoenn","Mt. Chimney Cable Car Station","19_1","Mt. Chimney","Mt. Chimney · section 19_1","Mt. Chimney · Cable Car Station"],["Hoenn","Route 117 Day Care","22_0","Route 117","Route 117 · section 22_0","Route 117 · Pokémon Day Care"],["Kanto","Viridian Forest South Gate","15_0","Route 2","Route 2 · section 15_0","Route 2 · Viridian Forest south entrance"],["Kanto","Viridian Forest North Gate","15_3","Route 2","Route 2 · section 15_3","Route 2 · Viridian Forest north entrance"],["Kanto","Route 7 East Gate","19_0","Route 7","Route 7 · section 19_0","Route 7 · East entrance"],["Kanto","Route 11 East Gate 1F","22_0","Route 11","Route 11 · section 22_0","Route 11 · East entrance 1F"],["Kanto","Route 11 East Gate 2F","22_1","Route 11","Route 11 · section 22_1","Route 11 · East entrance 2F"],["Kanto","Seven Island Harbor","31_6","Seven Island","Seven Island · section 31_6","Seven Island · Harbor"],["Kanto","Three Isle Port Harbor","38_0","Three Isle Port","Three Isle Port · section 38_0","Three Isle Port · Harbor"],["Johto","Route 29 Route 46 gatehouse","134","Route 29","Route 29 · section 134","Route 29 · Route 46 gatehouse"],["Johto","Route 34 Pokémon Day Care","331","Route 34","Route 34 · section 331","Route 34 · Pokémon Day Care"],["Johto","Violet City Pokémon School","159","Violet City","Violet City · section 159","Violet City · Pokémon School"],["Johto","Cianwood City Pharmacy","233","Cianwood City","Cianwood City · section 233","Cianwood City · Pharmacy"],["Johto","Goldenrod City Magnet Train station 2F","198","Goldenrod City","Goldenrod City · section 198","Goldenrod City · Magnet Train station 2F"],["Johto","Ecruteak City Bell Tower barrier station corridor","216","Ecruteak City","Ecruteak City · section 216","Ecruteak City · Bell Tower barrier station corridor"],["Johto","Mahogany Town Souvenir shop","116","Mahogany Town","Mahogany Town · section 116","Mahogany Town · Souvenir shop"],["Johto","Team Rocket HQ B3F","249","Team Rocket HQ","Team Rocket HQ · section 249","Team Rocket HQ · B3F"],["Johto","S.S. Aqua Captain’s room","308","S.S. Aqua","S.S. Aqua · section 308","S.S. Aqua · Captain’s room"],["Johto","S.S. Aqua B1F","329","S.S. Aqua","S.S. Aqua · section 329","S.S. Aqua · B1F"],["Johto","Embedded Tower Original Groudon room","524","Embedded Tower","Embedded Tower · section 524","Embedded Tower · Original Groudon room"],["Johto","Pokémon League Original wireless room","539","Pokémon League","Pokémon League · section 539","Pokémon League · Original wireless room"],["Johto","Goldenrod City Tunnel B2F","201","Goldenrod City","Goldenrod City · section 201","Goldenrod City · Tunnel B2F"]];
    let trainerSceneVariant=false;
    const trainerSceneSpecs=[{"region":"Hoenn","area":"Route 111","routeId":"hoenn:route-111","section":"0_26","group":"Route 111","label":"Route 111","room":"winstrate-family-scene","source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_111","names":["Winstrate Victoria","Winstrate Vivi","Winstrate Vicky"],"ids":["npc:hoenn:route-111:winstrate-victoria","npc:hoenn:route-111:winstrate-vivi","npc:hoenn:route-111:winstrate-vicky"],"message":"Start the consecutive Winstrate family encounter by speaking to Victor outside their house. Each battle retains its own completion record. The later members have no separate reviewed map positions; the indoor gift interaction is separate.","code":"BPEE"},{"region":"Kanto","area":"Icefall Cave","routeId":"kanto:icefall-cave","section":"1_113","group":"Icefall Cave","label":"Icefall Cave · Back chamber","room":"icefall-lorelei-scene","source":"https://pokemmo.shoutwiki.com/wiki/Icefall_Cave","names":["Team Rocket Grunt"],"ids":["npc:kanto:icefall-cave:team-rocket-grunt-1"],"message":"Use Waterfall to reach the back chamber and meet Lorelei confronting Team Rocket. Select the listed battle only after the encounter is actually available; the group’s individual sprite and exact battle tile are unverified.","code":"BPRE"},{"region":"Kanto","area":"Mt. Ember","routeId":"kanto:mt-ember","section":"1_97","group":"Mt. Ember","label":"Mt. Ember · section 1_97","room":"mt-ember-ruby-guards","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Ember","names":["Team Rocket Grunt","Team Rocket Grunt"],"ids":["npc:kanto:mt-ember:team-rocket-grunt-4","npc:kanto:mt-ember:team-rocket-grunt-5"],"message":"After speaking with Celio about the Ruby, approach the Team Rocket guards at the eastern cave entrance. They are two independent battles; the original scene does not establish which card belongs to either individual sprite or guarantee present access.","code":"BPRE"},{"region":"Sinnoh","area":"Stark Mountain","routeId":"sinnoh:stark-mountain","section":"263","group":"Stark Mountain","label":"Stark Mountain · Room 1","room":"stark-commanders-scene","source":"https://pokemmo.shoutwiki.com/wiki/Stark_Mountain","names":["Commander Mars","Commander Jupiter"],"ids":["npc:sinnoh:stark-mountain:commander-mars","npc:sinnoh:stark-mountain:commander-jupiter"],"message":"The supplied PokeMMO reference locates both post-story Commander battles in Interior 1. The original entrance chamber is shown. Current activation and exact battle tiles are unverified; confirm each battle only after it actually occurs.","code":"CPUE","floor":"Interior 1","trainerSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Stark_Mountain&oldid=65898"}];
    const tidalRoomSpecs=[{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","room":"high-tide-rare-candy","message":"At high tide, enter the inner room and look for the Rare Candy on the dry eastern ledge beyond the left staircase. Exact item tile is not reviewed.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"rare-candy","name":"Rare Candy","kind":"item","location":"Beyond left stair on east side","quantity":1,"note":"High Tide"},{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","room":"high-tide-shells","message":"At high tide, enter the inner room. The four documented shell pickups are in this room; collect each separately before confirming all four. Exact sites and reset behavior are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"shoal-shell","name":"Shoal Shell","kind":"item","location":"Four distinct sites","quantity":4,"note":"High Tide; exact individual positions and reset unverified"},{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_50","group":"Shoal Cave","label":"Shoal Cave · High tide entrance","room":"high-tide-stardust","message":"At high tide, return from the inner room to the entrance-room ledge for Stardust. The original high-tide entrance is shown, not a verified item tile or route.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"stardust","name":"Stardust","kind":"item","location":"First room above ledge, via second room","quantity":1,"note":"High Tide"},{"region":"Kanto","code":"BPRE","area":"Rock Tunnel","routeId":"kanto:rock-tunnel","section":"1_82","group":"Rock Tunnel","label":"Rock Tunnel · B1F","room":"rock-slide-b1f-room","message":"Look for the source-listed Rock Slide TM on the path south of Sofia on B1F. The original basement is shown; the exact PokeMMO pickup tile and method are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Rock_Tunnel","id":"slide","name":"TM - Rock Slide","kind":"item","location":"Path south of Sofia","quantity":null,"note":null,"floor":"B1F"},{"region":"Johto","code":"IPKE","area":"Team Rocket HQ","routeId":"johto:team-rocket-hq","section":"249","group":"Team Rocket HQ","label":"Team Rocket HQ · section 249","room":"rocket-hq-protein-room","message":"On B3F, search west of the X Special. The original room and X Special reference are reviewed; the Protein is hidden and its exact tile is not located.","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","id":"b3f-protein","name":"Protein","kind":"hidden","location":"West of X Special","quantity":null,"note":null,"floor":"B3F"},{"region":"Johto","code":"IPKE","area":"Whirl Islands","routeId":"johto:whirl-islands","section":"242","group":"Whirl Islands","label":"Whirl Islands · B1F","room":"whirl-islands-kings-rock-room","message":"On B1F, take the western branch and look southwest of the ladder. Surf and Whirlpool are needed to reach the island; exact item tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Whirl_Islands","id":"king-s-rock-west","name":"King’s Rock","kind":"item","location":"Westward branch southwest of ladder","quantity":1,"note":null,"floor":"B1F"},{"region":"Johto","area":"Mt. Mortar","routeId":"johto:mt-mortar","section":"250","group":"Mt. Mortar","label":"Mt. Mortar · section 250","room":"mortar-magmarizer-back-cave","message":"Find Super Nerd Markus in the back cave, then follow the lower Rock Climb route east. Strength and Rock Climb are needed. The original floor is shown; the exact current pickup tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","code":"IPKE","id":"lower-cave-south-magmarizer-5","name":"Magmarizer","kind":"item","location":"Lower Rock Climb path east of Markus","quantity":null,"note":null,"floor":"Lower Cave south","requires":["Strength","Rock Climb"]},{"region":"Johto","area":"Mt. Mortar","routeId":"johto:mt-mortar","section":"252","group":"Mt. Mortar","label":"Mt. Mortar · section 252","room":"mortar-pp-up-basement","message":"Look along the left side after entering the basement from the entrance cave. Surf is needed. The original basement layout is shown; the exact current pickup tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","code":"IPKE","id":"basement-south-pp-up-1","name":"PP Up","kind":"item","location":"Left side near entrance","quantity":null,"note":null,"floor":"Basement south","requires":["Surf"]}];
    const mmoTrainerAreaSpecs=[{"region":"Johto","area":"Union Cave","routeId":"johto:union-cave","section":"154","group":"Union Cave","label":"Union Cave · B2F","room":"mmo-trainer-area-154","message":"The PokeMMO trainer reference lists Union Cave B2F south. The original B2F layout is shown; the exact trainer tile and current access are not confirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Union_Cave","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"B2F south","trainers":[{"id":"npc:johto:union-cave:tyrone","name":"Super Nerd Tyrone","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Union_Cave&oldid=65869","floor":null,"rematchListed":false}],"code":"IPKE","ids":["npc:johto:union-cave:tyrone"]},{"region":"Johto","area":"Ilex Forest","routeId":"johto:ilex-forest","section":"117","group":"Ilex Forest","label":"Ilex Forest · section 117","room":"mmo-trainer-area-117","message":"The PokeMMO trainer reference places this encounter on Ilex Forest. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Ilex_Forest","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Ilex Forest","trainers":[{"id":"npc:johto:ilex-forest:dion","name":"Bug Catcher Dion","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:stacey","name":"Bug Catcher Stacey","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:rob","name":"Bug Catcher Rob","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:doug","name":"Bug Catcher Doug","source":null,"floor":null,"rematchListed":true}],"code":"IPKE","ids":["npc:johto:ilex-forest:dion"]},{"region":"Johto","area":"Route 48","routeId":"johto:route-48","section":"152","group":"Route 48","label":"Route 48","room":"mmo-trainer-area-152","message":"The PokeMMO trainer reference places this encounter on Route 48. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_48","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 48","trainers":[{"id":"npc:johto:route-48:pokefan-alex","name":"Pokéfan Alex","source":null,"floor":null,"rematchListed":false},{"id":"npc:johto:route-48:picknicker-heidi","name":"Picknicker Heidi","source":null,"floor":null,"rematchListed":false}],"code":"IPKE","ids":["npc:johto:route-48:pokefan-alex"]},{"region":"Hoenn","area":"Seafloor Cavern","routeId":"hoenn:seafloor-cavern","section":"24_30","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 3","room":"mmo-seafloor-24_30","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 3. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","communitySource":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern#Trainers","sourceArea":"Room 3","trainers":[{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-3","name":"Team Aqua Grunt","source":null,"floor":"Room 3","rematchListed":false,"levels":[35]},{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-4","name":"Team Aqua Grunt","source":null,"floor":"Room 3","rematchListed":false,"levels":[36]}],"code":"BPEE","ids":["npc:hoenn:seafloor-cavern:team-aqua-grunt-3"]},{"region":"Hoenn","area":"Seafloor Cavern","routeId":"hoenn:seafloor-cavern","section":"24_34","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 7","room":"mmo-seafloor-24_34","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 7. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","communitySource":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern#Trainers","sourceArea":"Room 7","trainers":[{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-5","name":"Team Aqua Grunt","source":null,"floor":"Room 7","rematchListed":false,"levels":[35,35]}],"code":"BPEE","ids":["npc:hoenn:seafloor-cavern:team-aqua-grunt-5"]}];
    mmoTrainerAreaSpecs.push(...[{"region":"Kanto","area":"Rocket Game Corner","routeId":"kanto:rocket-game-corner","section":"1_43","group":"Rocket Hideout","label":"Rocket Hideout · B2F","room":"mmo-floor-1_43","message":"The historical PokeMMO table places this encounter on B2F. The original Rocket Hideout basement is shown. The source lists two encounters on this floor but only one original trainer actor is present; no individual battle tile or walking path is inferred.","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","communitySource":"https://pokemmo.shoutwiki.com/w/index.php?title=Rocket_Game_Corner&oldid=61258","exactRecord":true,"trainers":[{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-8","name":"Team Rocket Grunt","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Rocket_Game_Corner&oldid=61258","floor":"B2F","rematchListed":false,"levels":[20,20,17],"location":null,"reward":640}],"code":"BPRE","ids":["npc:kanto:rocket-game-corner:team-rocket-grunt-8"]},{"region":"Johto","area":"Goldenrod Radio Tower","routeId":"johto:goldenrod-radio-tower","section":"112","group":"Radio Tower","label":"Radio Tower · 1F","room":"mmo-floor-112","message":"The PokeMMO community table lists this encounter on the Radio Tower ground floor during the takeover. The original floor is shown; the exact actor, current story state and walking path remain unconfirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","communitySource":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","exactRecord":true,"trainers":[{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-1f","name":"Team Rocket Grunt 1","source":null,"floor":"1F","rematchListed":false,"levels":[35,35],"location":null,"reward":960}],"code":"IPKE","ids":["npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-1f"]},{"region":"Hoenn","area":"Magma Hideout","routeId":"hoenn:magma-hideout","section":"24_87","group":"Magma Hideout","label":"Magma Hideout · 2F room 1","room":"mmo-floor-24_87","message":"The historical PokeMMO table calls this the 1F group after the entrance; the original map directory calls the matching four-trainer chamber 2F room 1. The room is a provisional reference only, not an individual trainer position, battle order or walking path.","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","communitySource":"https://pokemmo.shoutwiki.com/w/index.php?title=Magma_Hideout&oldid=65152","exactRecord":true,"trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-2","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[29],"location":null,"reward":580},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-3","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[29],"location":null,"reward":580},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-4","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[28,28],"location":null,"reward":560},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-5","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[28,28],"location":null,"reward":560}],"code":"BPEE","ids":["npc:hoenn:magma-hideout:team-magma-grunt-2","npc:hoenn:magma-hideout:team-magma-grunt-3","npc:hoenn:magma-hideout:team-magma-grunt-4","npc:hoenn:magma-hideout:team-magma-grunt-5"]}]);
    tidalRoomSpecs.push(...[{"region":"Kanto","code":"BPRE","area":"Berry Forest","routeId":"kanto:berry-forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","room":"mmo-item-1_109-full-heal","message":"Look along the northern edge of the north pond. The PokeMMO source describes a hidden item, while the original record is an object, so no individual pickup pin is shown.","source":"https://pokemmo.shoutwiki.com/wiki/Berry_Forest","communitySource":"https://pikammo.fr/Pokemmo/en/locations/berry-forest","exactRecord":true,"id":"full-heal","name":"Full Heal","kind":"hidden","location":"North bank of northern pond","quantity":null,"note":null,"floor":null,"requires":null,"itemSource":null,"requirementsUnknown":null},{"region":"Kanto","code":"BPRE","area":"Berry Forest","routeId":"kanto:berry-forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","room":"mmo-item-1_109-ether","message":"Look east of the northwestern corner for a hidden Max Ether. The original visible object is not used as a hidden-item pin.","source":"https://pokemmo.shoutwiki.com/wiki/Berry_Forest","communitySource":"https://pikammo.fr/Pokemmo/en/items/max-ether","exactRecord":true,"id":"ether","name":"Max Ether","kind":"hidden","location":"East of NW corner","quantity":null,"note":"Current community source lists Max Ether; earlier source used Ether. Keep a single pickup; hidden placement unverified, original visible marker not used.","floor":null,"requires":null,"itemSource":"https://pikammo.fr/Pokemmo/en/locations/berry-forest","requirementsUnknown":null},{"region":"Kanto","code":"BPRE","area":"Treasure Beach","routeId":"kanto:treasure-beach","section":"3_46","group":"Treasure Beach","label":"Treasure Beach","room":"mmo-item-3_46-stardust-se","message":"A PokeMMO item list reports a separate southeast Stardust. The original beach is shown; exact pickup position and repeatability remain unconfirmed.","source":"https://pokemmo.fandom.com/wiki/Treasure_Beach","communitySource":"https://pikammo.fr/Pokemmo/en/items/stardust","exactRecord":true,"id":"stardust-se","name":"Stardust","kind":"hidden","location":"Southeast corner","quantity":1,"note":"Source-listed reference; current exact placement and repeatability not confirmed.","floor":null,"requires":null,"itemSource":"https://www.pikammo.fr/Pokemmo/en/locations/treasure-beach","requirementsUnknown":true},{"region":"Johto","code":"IPKE","area":"Route 35","routeId":"johto:route-35","section":"39","group":"Route 35","label":"Route 35","room":"mmo-item-39-payback","message":"Look in the southern part of the grass patch on Route 35. The original outdoor area is shown; the current pickup tile and walk are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_35","communitySource":"https://pikammo.fr/Pokemmo/en/locations/johto-route-35","exactRecord":true,"id":"payback","name":"TM - Payback","kind":"item","location":"South grass","quantity":null,"note":null,"floor":null,"requires":null,"itemSource":null,"requirementsUnknown":null},{"region":"Johto","code":"IPKE","area":"Route 42","routeId":"johto:route-42","section":"44","group":"Route 42","label":"Route 42","room":"mmo-item-44-max-west","message":"Look in the recess by the western entrance of Mt. Mortar. This is separate from the hidden Max Potion near the eastern pond. Exact tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_42","communitySource":"https://www.pikammo.fr/Pokemmo/en/locations/johto-route-42","exactRecord":true,"id":"max-west","name":"Max Potion","kind":"item","location":"Recess by west cave mouth","quantity":null,"note":"Pickup kind unspecified in source.","floor":null,"requires":null,"itemSource":null,"requirementsUnknown":true},{"region":"Johto","code":"IPKE","area":"Lake of Rage","routeId":"johto:lake-of-rage","section":"88","group":"Lake of Rage","label":"Lake of Rage","room":"mmo-item-88-razor-claw","message":"Surf north of the red Gyarados location. The original Lake of Rage exterior is shown; exact item tile, story state and walking or surfing route are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Lake_of_Rage","communitySource":"https://www.pikammo.fr/Pokemmo/en/items/razor-claw","exactRecord":true,"id":"razor-claw","name":"Razor Claw","kind":"item","location":"North of red Gyarados","quantity":null,"note":null,"floor":null,"requires":["Surf"],"itemSource":null,"requirementsUnknown":null}]);
    mmoTrainerAreaSpecs.push({"region":"Sinnoh","area":"T.G. Eterna Building","mapArea":"T.G. Eterna Building","routeId":"sinnoh:eterna-city","section":"72","group":"T.G. Eterna Building","label":"T.G. Eterna Building · 1F","room":"eterna-jupiter-entrance-reference","message":"Enter the Team Galactic Eterna Building after Gardenia and field Cut. This is the complete original entrance floor only; the upper floors lack complete artwork. Continue upstairs to Commander Jupiter to free the Cycle Shop owner. No exact battle tile or walking route is available.","source":"https://pokemmo.shoutwiki.com/wiki/Eterna_City","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html","exactRecord":true,"trainers":[{"id":"npc:sinnoh:eterna-city:commander-jupiter","name":"Commander Jupiter","source":"https://www.youtube.com/watch?v=szc-4-JF2xg&t=4765s","floor":null,"levels":[],"rematchListed":false,"location":"Inside the Team Galactic Eterna Building. After defeating Gardenia, use Cut for access and defeat Jupiter to free the Cycle Shop owner. Collect the Bicycle at the Cycle Shop afterward; it is not a battle reward.","reward":null}],"code":"CPUE","ids":["npc:sinnoh:eterna-city:commander-jupiter"]});
    const sceneDirectory=code=>{
     const list=[...trainerSceneSpecs,...tidalRoomSpecs,...mmoTrainerAreaSpecs].filter(s=>s.code===code),base=code==='BPRE'?dir:code==='CPUE'?extraSinnoh:code==='IPKE'?parkDirectory:bDir;
     const groups={};for(const s of list){const g=groups[s.group]||=([]);if(!g.includes(s.section))g.push(s.section);}
     return {...base,names:Object.fromEntries(list.map(s=>[s.section,s.label])),groups};
    };
    await page.route(guideHost+'/**',route=>{
     const u=new URL(route.request().url());
     if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><script>addEventListener("message",e=>{if(e.origin===location.origin&&e.source===document.querySelector("iframe")?.contentWindow&&e.data?.type==="pokemmo:guide-map-presentation-v1")document.body.dataset.guidePresentation=e.data.state})</script><iframe title="Guide map" style="width:100%;height:700px" src="/unova-local-review.html?'+u.searchParams.toString().replace(/&/g,'&amp;')+'"></iframe>'});
     if(u.pathname==='/unova-local-review.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'../unova-local-review.html'),'utf8')});
     if(['/v5-native-map-landmark-data.js','/v5-map-wiki-reference-data.js','/v5-map-wiki-resolver.js','/v5-map-story-reference-data.js','/v5-map-crossing-reference-data.js','/v5-map-npc-card.js','/v5-map-request.js','/v5-guide-arrival-references.js','/v5-incremental-map-viewer.js','/v5-unova-map-refresh.js','/v5-raid-reference.js'].includes(u.pathname))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'..'+u.pathname),'utf8')});
     if(u.pathname==='/api/unova-map/v122/catalog')return route.fulfill({json:lateVariant?lateCatalog():dragonBroken?{...uCatalog,areas:uCatalog.areas.map(a=>a.name==='Dragonspiral Tower'?{...a,views:[dragonLower,{...dragonUpper,markers:[{...dragonBack,arrivalKey:'wrong'},dragonUpper.markers[1]]}]}:a)}:uCatalog});
     if(u.pathname==='/api/unova-map/v122/npc-references')return route.fulfill({json:lateVariant&&lateViews.has(u.searchParams.get('area'))?readFirst(u.searchParams.get('area'),'Unova'):Object.hasOwn(rescueRefs,u.searchParams.get('area'))?rescueRefs[u.searchParams.get('area')]:u.searchParams.get('area')==='Celestial Tower'?celestialRef:u.searchParams.get('area')==='Guidance Chamber'?chamberRef:u.searchParams.get('area')==='Marvelous Bridge'?orbRef:u.searchParams.get('area')==='Route 13'?route13Ref:u.searchParams.get('area')==='Shopping Mall'?mallRef:u.searchParams.get('area')==='Striaton City'?striatonRef:u.searchParams.get('area')==='Accumula Town'?introRef:u.searchParams.get('area')==='Nuvema Town'?homeRef:u.searchParams.get('area')==='Dragonspiral Tower'?dragonRef:u.searchParams.get('area')==='Relic Castle'?relicRef:u.searchParams.get('area')==='Cold Storage'?coldRef:u.searchParams.get('area')==='Victory Road'?unovaVictoryRef:u.searchParams.get('area')==='Giant Chasm'?giantRef:u.searchParams.get('area')==='Pinwheel Forest'?pfRef:u.searchParams.get('area')==='Route 5'?r5Ref:u.searchParams.get('area')==='Route 7'?r7Ref:storyFixtureRefs.get(u.searchParams.get('area'))||uref});
     if(u.pathname==='/api/unova-map/v122/image/2997')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="4096"><rect width="4096" height="4096" fill="#709b67"/></svg>'});
     if(u.pathname.startsWith('/api/unova-map/v122/image/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#709b67"/></svg>'});
     if(undergroundArrival){
      const s=undergroundArrival,f=undergroundArrivalFixture();
      if(u.pathname==='/api/map-npc-references'&&u.searchParams.get('region')==='Kanto'&&[s.fromArea,s.toArea].includes(u.searchParams.get('area')))return route.fulfill({json:u.searchParams.get('area')===s.fromArea?f.source:f.dest});
      if(u.pathname==='/api/incremental-map/v1/current/BPRE')return route.fulfill({json:{schema:1,release,region:'BPRE',payload:f.directory}});
      const id=u.pathname.split('/').at(-1);
      if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPRE/sections/')&&Object.hasOwn(f.rooms,id))return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:id,payload:{sectionId:id,region:'BPRE',section:f.rooms[id],images:{}}}});
     }
     if(u.pathname==='/api/map-npc-references')return route.fulfill({json:trainerSceneVariant&&[...trainerSceneSpecs,...tidalRoomSpecs,...mmoTrainerAreaSpecs].some(s=>s.area===u.searchParams.get('area')&&s.region===u.searchParams.get('region'))?readFirst(u.searchParams.get('area'),u.searchParams.get('region')):Object.hasOwn(heldRefs,u.searchParams.get('area'))&&u.searchParams.get('region')==='Johto'?heldRefs[u.searchParams.get('area')]:Object.hasOwn(groupedRocketRefs,u.searchParams.get('area'))?groupedRocketRefs[u.searchParams.get('area')]:u.searchParams.get('region')==='Kanto'&&Object.hasOwn(dungeonRefs,u.searchParams.get('area'))?dungeonRefs[u.searchParams.get('area')]:u.searchParams.get('region')==='Sinnoh'&&Object.hasOwn(hqRefs,u.searchParams.get('area'))?hqRefs[u.searchParams.get('area')]:u.searchParams.get('region')==='Sinnoh'&&u.searchParams.get('area')==='Oreburgh Gate'?gateRef:u.searchParams.get('region')==='Sinnoh'&&u.searchParams.get('area')==='Route 203'?gateSource:u.searchParams.get('region')==='Sinnoh'&&u.searchParams.get('area')==='Sandgem Town'?labRef:u.searchParams.get('region')==='Sinnoh'&&u.searchParams.get('area')==='Distortion World'?distortionRef:u.searchParams.get('region')==='Johto'?(u.searchParams.get('area')==='Ilex Forest'?ilexRef:u.searchParams.get('area')==='Azalea Town'?azaleaRef:u.searchParams.get('area')==='Union Cave'?arrivalSource:u.searchParams.get('area')==='Route 33'?arrivalDest:u.searchParams.get('area')==='Sprout Tower'?sproutRef:u.searchParams.get('area')==='Bell Tower'?bellRef:parkRef):u.searchParams.get('region')==='Hoenn'?(u.searchParams.get('area')==='Route 110'?rivalRef:u.searchParams.get('area')==='Seafloor Cavern'?seaRef:u.searchParams.get('area')==='Sky Pillar'?skyRef:u.searchParams.get('area')==='Aqua Hideout'?aquaRef:u.searchParams.get('area')==='Magma Hideout'?magmaRef:brineyRef):u.searchParams.get('area')==='Viridian Forest'?forestRef:u.searchParams.get('area')==='Pokémon Tower'?towerRef:kref});
     if(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(100|117)$/.test(u.pathname)){const id=u.pathname.split('/').at(-1);return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:id,payload:{sectionId:id,region:'IPKE',section:ilexSections()[id],images:{}}}});}
     if(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(99|37)$/.test(u.pathname)){const id=u.pathname.split('/').at(-1);return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:id,payload:{sectionId:id,region:'IPKE',section:arrivalSections()[id],images:{}}}});}
     const bellSectionId=u.pathname.split('/').at(-1);
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/IPKE/sections/')&&Object.hasOwn(heldSections,bellSectionId))return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:bellSectionId,payload:{sectionId:bellSectionId,region:'IPKE',section:heldSections[bellSectionId],images:{}}}});
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/IPKE/sections/')&&Object.hasOwn(bellRooms,bellSectionId))return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:bellSectionId,payload:{sectionId:bellSectionId,region:'IPKE',section:bellRooms[bellSectionId],images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/IPKE/sections/156')return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:'156',payload:{sectionId:'156',region:'IPKE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[sproutMarker]},images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/IPKE/sections/177')return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:'177',payload:{sectionId:'177',region:'IPKE',section:groupedWellRoom,images:{}}}});
     if(namedInteriorVariant){
      for(const [code,region,base] of [['BPRE','Kanto',dir],['BPEE','Hoenn',bDir],['IPKE','Johto',parkDirectory]])if(u.pathname==='/api/incremental-map/v1/current/'+code){
       const list=namedInteriors.filter(r=>r[0]===region),groups={};for(const [,name,id,group] of list)(groups[group] ||= []).push(id);
       const names=Object.fromEntries(list.map(r=>[r[2],r[4]]));
       if(region==='Johto'){Object.assign(names,{208:'Goldenrod City · section 208',209:'Goldenrod City · section 209',82:'Jubilife City · section 82'});groups['Goldenrod City'].push('208','209');groups['Jubilife City']=['82'];}
       return route.fulfill({json:{schema:1,release,region:code,payload:{...base,names,groups}}});
      }
      const row=namedInteriors.find(r=>u.pathname==='/api/incremental-map/v1/regions/'+({Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE'}[r[0]])+'/sections/'+r[2]);
      if(row){const code={Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE'}[row[0]],id=row[2];return route.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:{bounds:[0,0,2,1],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0}],markers:[]},images:{}}}});}
     }
     if(trainerSceneVariant){
      for(const code of ['BPRE','BPEE','CPUE','IPKE'])if(u.pathname==='/api/incremental-map/v1/current/'+code)return route.fulfill({json:{schema:1,release,region:code,payload:sceneDirectory(code)}});
      const spec=[...trainerSceneSpecs,...tidalRoomSpecs,...mmoTrainerAreaSpecs].find(s=>u.pathname==='/api/incremental-map/v1/regions/'+s.code+'/sections/'+s.section);
      if(spec)return route.fulfill({json:{schema:1,release,region:spec.code,sectionId:spec.section,payload:{sectionId:spec.section,region:spec.code,section:{bounds:[0,0,2,1],complete_terrain:true,cells:[{x:0,z:0},{x:1,z:0}],markers:[]},images:{}}}});
     }
     if(u.pathname==='/api/incremental-map/v1/current/IPKE')return route.fulfill({json:{schema:1,release,region:'IPKE',payload:parkDirectory}});
     if(/^\/api\/incremental-map\/v1\/regions\/IPKE\/sections\/(96|487)$/.test(u.pathname)){const id=u.pathname.split('/').at(-1);return route.fulfill({json:{schema:1,release,region:'IPKE',sectionId:id,payload:{sectionId:id,region:'IPKE',section:parkSection(id),images:{}}}})}
     const seaSectionId=u.pathname.split('/').at(-1);
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPEE/sections/')&&Object.hasOwn(seaRooms,seaSectionId))return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:seaSectionId,payload:{sectionId:seaSectionId,region:'BPEE',section:seaRooms[seaSectionId],images:{}}}});
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPEE/sections/')&&Object.hasOwn(skyRooms,seaSectionId))return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:seaSectionId,payload:{sectionId:seaSectionId,region:'BPEE',section:skyRooms[seaSectionId],images:{}}}});
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPEE/sections/')&&Object.hasOwn(aquaRooms,seaSectionId))return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:seaSectionId,payload:{sectionId:seaSectionId,region:'BPEE',section:aquaRooms[seaSectionId],images:{}}}});
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPEE/sections/')&&Object.hasOwn(magmaRooms,seaSectionId))return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:seaSectionId,payload:{sectionId:seaSectionId,region:'BPEE',section:magmaRooms[seaSectionId],images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/current/BPEE')return route.fulfill({json:{schema:1,release,region:'BPEE',payload:bDir}});
     if(u.pathname==='/api/incremental-map/v1/regions/BPEE/sections/0_25')return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:'0_25',payload:{sectionId:'0_25',region:'BPEE',section:rivalSection(),images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/BPEE/sections/17_0')return route.fulfill({json:{schema:1,release,region:'BPEE',sectionId:'17_0',payload:{sectionId:'17_0',region:'BPEE',section:bSection,images:{}}}});
     if(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(344|258|418|422)$/.test(u.pathname)){const id=u.pathname.split('/').at(-1);return route.fulfill({json:{schema:1,release,region:'CPUE',sectionId:id,payload:{sectionId:id,region:'CPUE',section:sinnohStaticSections()[id],images:{}}}})}
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/CPUE/sections/')&&Object.hasOwn(hqRooms,seaSectionId))return route.fulfill({json:{schema:1,release,region:'CPUE',sectionId:seaSectionId,payload:{sectionId:seaSectionId,region:'CPUE',section:hqRooms[seaSectionId],images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/current/CPUE')return route.fulfill({json:{schema:1,release,region:'CPUE',payload:extraSinnoh}});
     for(const [region,name,id] of [...extraEntryViews,...alternateEntryViews]){const code={Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'}[region];if(u.pathname==='/api/incremental-map/v1/regions/'+code+'/sections/'+id)return route.fulfill({json:{schema:1,release,region:code,sectionId:id,payload:{sectionId:id,region:code,section:{bounds:[0,0,2,2],complete_terrain:true,cells:[{x:0,z:0,w:2,h:2}],markers:[]},images:{}}}})}
     if(/^\/api\/incremental-map\/v1\/regions\/CPUE\/sections\/(581|582)$/.test(u.pathname)){const id=u.pathname.split('/').at(-1);return route.fulfill({json:{schema:1,release,region:'CPUE',sectionId:id,payload:{sectionId:id,region:'CPUE',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],markers:[]},images:{}}}});}
     if(u.pathname==='/api/incremental-map/v1/regions/CPUE/sections/262')return route.fulfill({json:{schema:1,release,region:'CPUE',sectionId:'262',payload:{sectionId:'262',region:'CPUE',section:{bounds:[0,0,1,1],cells:[],markers:[]},images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/current/BPRE')return route.fulfill({json:{schema:1,release,region:'BPRE',payload:dir}});
     if(u.pathname==='/api/incremental-map/v1/release')return route.fulfill({json:{schema:1,release,regions:['IPKE','CPUE','BPRE','BPEE']}});
     const forestMock={'1_97':{bounds:[0,0,8,8],complete_terrain:true,cells:[{x:0,z:0,w:8,h:8}],markers:[]},'1_96':{bounds:[0,0,4,4],complete_terrain:true,cells:[{x:0,z:0,w:4,h:4}],markers:[]},'3_10':{bounds:[0,0,4,4],complete_terrain:true,cells:[{x:0,z:0,w:4,h:4}],markers:[]},'3_11':{bounds:[0,0,4,4],complete_terrain:true,cells:[{x:0,z:0,w:4,h:4}],markers:[]},'1_1':{bounds:[0,0,4,4],complete_terrain:true,cells:[{x:0,z:0,w:4,h:4}],markers:[]},'1_2':{bounds:[0,0,4,4],complete_terrain:true,cells:[{x:0,z:0,w:4,h:4}],markers:[]},'1_0':forestSection,'15_0':inverseSection(crossing.entryReciprocal),'15_3':inverseSection(crossing.reciprocal),'1_88':towerSection,'3_4':townSection(),...towerFloors()};
     const kId=u.pathname.split('/').at(-1);
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPRE/sections/')&&Object.hasOwn(dungeonRooms,kId))return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:kId,payload:{sectionId:kId,region:'BPRE',section:dungeonRooms[kId],images:{}}}});
     if(silphMode&&u.pathname.startsWith('/api/incremental-map/v1/regions/BPRE/sections/')&&Object.hasOwn(silphRooms,kId))return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:kId,payload:{sectionId:kId,region:'BPRE',section:silphRooms[kId],images:{}}}});
     if(u.pathname.startsWith('/api/incremental-map/v1/regions/BPRE/sections/')&&Object.hasOwn(forestMock,kId))return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:kId,payload:{sectionId:kId,region:'BPRE',section:forestMock[kId],images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/BPRE/sections/1_50')return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:'1_50',payload:{sectionId:'1_50',region:'BPRE',section:crossMode==='off'?kSection:crossMode==='entry'?entryRoom:crossMode==='pickup'?pickupSection:crossMode==='partialSource'?{...crossLower,walkGrid:Buffer.alloc(15).toString('base64')}:crossLower,images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/BPRE/sections/1_51')return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:'1_51',payload:{sectionId:'1_51',region:'BPRE',section:crossMode==='bad'?{...crossUpper,markers:[{...downDoor,arrival:[3,2]},kMarker('5f-protein',4,2)]}:crossMode==='partialDestination'?{...crossUpper,walkGrid:Buffer.alloc(15).toString('base64')}:crossUpper,images:{}}}});
     if(u.pathname==='/api/incremental-map/v1/regions/BPRE/sections/1_47')return route.fulfill({json:{schema:1,release,region:'BPRE',sectionId:'1_47',payload:{sectionId:'1_47',region:'BPRE',section:crossMode==='entry'?entryMain:{bounds:[0,0,5,3],cells:[],markers:[]},images:{}}}});
     return route.fulfill({status:404,body:'fixture not found'});
    });
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 1',goal:ug}));
    const guideFrame=page.frameLocator('iframe');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'Sprout Tower',goal:sproutGoal,fromGoal:sproutPrior}));
    await guideFrame.locator('[data-guide-objective-pin][data-guide-same-interaction]').waitFor();
    await page.locator('body[data-guide-presentation="same-interaction"]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    for(const stale of [false,true]){
     staticFacingStale=stale;
     for(const [query,lineLabel] of [[{guide:'1',region:'Sinnoh',area:'Oreburgh Gate',goal:gateGoal,arrivalFrom:'Route 203',arrivalGoal:gateArrival},'documented arrival from Route 203'],[{guide:'1',region:'Sinnoh',area:'Sandgem Town',goal:labGoal},'documented entrance']]){
      await page.goto(guideHost+'/?'+new URLSearchParams(query));await guideFrame.locator('[data-guide-objective-pin]').waitFor();
      if(stale){
       assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
       if(query.area==='Sandgem Town'){
        // The known exterior door remains useful even when Rowan's current
        // facing/location cannot justify the interior walking segment.
        await page.locator('body[data-guide-presentation="doorway-pin"]').waitFor();
        assert.match(await guideFrame.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Sandgem Town/);
        await guideFrame.locator('[data-native-exit]').click();
        await guideFrame.locator('[data-guide-objective-pin]:not([data-guide-doorway-approach])').waitFor();
        assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-doorway-approach]').count(),0);
       }
       await page.locator('body[data-guide-presentation="pin"]').waitFor();
      }
      else {await guideFrame.locator('[data-guide-reference-path][aria-label*="'+lineLabel+'"] polyline').first().waitFor({state:'attached'});await page.locator('body[data-guide-presentation="walk"]').waitFor();}
     }
    }
    for(const s of undergroundArrivalSpecs){
     undergroundArrival=s;const g=s.goals[0];
     for(const stale of [false,true]){
      undergroundArrivalStale=stale;
      await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:s.toArea,goal:JSON.stringify([s.dest,g.kind,g.id]),arrivalFrom:s.fromArea,arrivalGoal:JSON.stringify([s.source,'exits',s.id])}));
      await guideFrame.locator('[data-guide-objective-pin]').waitFor();
      if(stale){assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);await page.locator('body[data-guide-presentation="pin"]').waitFor();}
      else {await guideFrame.locator('[data-guide-reference-path][aria-label*="documented arrival from '+s.fromArea+'"] polyline').first().waitFor({state:'attached'});await page.locator('body[data-guide-presentation="walk"]').waitFor();}
     }
    }
    undergroundArrival=null;undergroundArrivalStale=false;
    staticFacingStale=false;
    for(const stale of [false,true]){
     ilexStale=stale;
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'Ilex Forest',goal:ilexGoal,arrivalFrom:'Azalea Town',arrivalGoal:ilexArrival}));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     // Cut is awarded after the Farfetch’d puzzle. Even an otherwise
     // walkable source grid must not send the player straight to the giver.
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
     if(stale){assert.equal(await guideFrame.locator('[data-guide-navigation-arrival]').count(),0);await page.locator('body[data-guide-presentation="pin"]').waitFor();}
     else {await guideFrame.locator('[data-guide-navigation-arrival]').waitFor();await guideFrame.getByText(/Recover both Farfetch’d using the guide’s puzzle instructions/).waitFor();await page.locator('body[data-guide-presentation="pin"]').waitFor();}
    }
    ilexStale=false;
    const arrivalQuery={guide:'1',region:'Johto',area:'Route 33',goal:arrivalGoalKey,arrivalFrom:'Union Cave',arrivalGoal:arrivalKey};
    await page.goto(guideHost+'/?'+new URLSearchParams(arrivalQuery));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    const arrivalLine=guideFrame.locator('[data-guide-reference-path][aria-label*="documented arrival from Union Cave"] polyline').last();await arrivalLine.waitFor({state:'attached'});
    assert.equal(await arrivalLine.evaluate(e=>e.getTotalLength()>0&&parseFloat(getComputedStyle(e).strokeWidth)>0),true);
    await page.locator('body[data-guide-presentation="walk"]').waitFor();
    arrivalBlocked=true;
    await page.goto(guideHost+'/?'+new URLSearchParams(arrivalQuery));await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await page.locator('body[data-guide-presentation="pin"]').waitFor();
    arrivalBlocked=false;
    await page.goto(guideHost+'/?'+new URLSearchParams({...arrivalQuery,fromGoal:arrivalGoalKey}));await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 1',goal:ug}));

    await guideFrame.locator('#mapGuideFloor').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 1',goal:ug,fromGoal:upGoal}));
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="mesh reference walk"]').waitFor();
    await page.locator('body[data-guide-presentation="walk"]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').first().getAttribute('points'),'1.5,1.5 2.5,1.5 2.5,2.5 3.5,2.5');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 1',goal:upGoal,fromGoal:ug}));
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="mesh reference walk"]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').first().getAttribute('points'),'3.5,2.5 2.5,2.5 2.5,1.5 1.5,1.5');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Striaton City',goal:striatonGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),1);
    assert.equal(await guideFrame.locator('#hostedAreaViewport').isVisible(),true);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Striaton City',goal:roughPrior,fromGoal:roughGoal}));
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="mesh reference walk"]').waitFor();
    roughMarker.referenceMapOnly=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Striaton City',goal:roughPrior,fromGoal:roughGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    delete roughMarker.referenceMapOnly;
    for(const [goal,floor] of [[mallWorker,'0'],[mallPP,'1']]){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Shopping Mall',goal}));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),floor);
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Accumula Town',goal:introGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Accumula Town',nextExit:'Route 2'}));
    await guideFrame.locator('#guideNextMapPin[aria-label="Next exit: Accumula Gate"]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    await guideFrame.locator('[data-connection-pin="397:5"]').click();
    await guideFrame.locator('#guideNextMapPin[aria-label="Next exit: Route 2"]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    await guideFrame.locator('[data-connection-pin="320:1"]').click();
    await guideFrame.locator('h2').filter({hasText:'Route 2'}).waitFor({state:'attached'});
    await guideFrame.locator('[data-connection-pin="319:0"]').waitFor();
    assert.equal(await guideFrame.locator('#guideNextMapPin').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 2',nextExit:'Accumula Town'}));
    await guideFrame.locator('#guideNextMapPin[aria-label="Next exit: Accumula Gate"]').waitFor();
    await guideFrame.locator('[data-connection-pin="319:0"]').click();
    await guideFrame.locator('#guideNextMapPin[aria-label="Next exit: Accumula Town"]').waitFor();
    gateRouteOut.arrivalKey='stale';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Accumula Town',nextExit:'Route 2'}));
    await guideFrame.locator('[data-connection-pin="397:5"]').waitFor();
    assert.equal(await guideFrame.locator('#guideNextMapPin').count(),0);
    gateRouteOut.arrivalKey='319:0';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Hoenn',area:'Route 104',goal:brineyGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    await guideFrame.locator('h2').filter({hasText:'Route 104 · Mr. Briney’s house · 17_0'}).waitFor({state:'attached'});
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'17_0');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Hoenn',area:'Route 110',goal:rivalGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),1);
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    rivalStale=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Hoenn',area:'Route 110',goal:rivalGoal}));
    await guideFrame.locator('h2').filter({hasText:'Route 110 · 0_25'}).waitFor({state:'attached'});
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);
    rivalStale=false;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'National Park',goal:parkGoal,fromGoal:parkPrior,hasPrior:'1'}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    const parkPicker=guideFrame.getByLabel('Browse sections in this area');
    assert.match(await parkPicker.innerText(),/Reference view/);
    assert.equal(await parkPicker.inputValue(),'96');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await parkPicker.selectOption('487');
    await guideFrame.locator('h2').filter({hasText:'National Park · Contest reference · 487'}).waitFor({state:'attached'});
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    parkStale=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'National Park',goal:parkGoal}));
    await guideFrame.locator('h2').filter({hasText:'National Park · Regular park reference · 96'}).waitFor({state:'attached'});
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);
    parkStale=false;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:biancaGoal,approach:'bianca-house'}));
    await guideFrame.locator('#guideReferenceCorridor').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    await guideFrame.locator('#mapGuideFloor').selectOption('1');
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    // HD04 preserves door anchors but supplies different facade bounds.
    // Verify the actual Guide still selects the outdoor path and the full
    // source-supported polyline, then can enter the room.
    townView.cells[0].hd=true;
    playerHomeDoor.hitbox=[12.75,6.75,17.25,13].map(n=>n/32);
    biancaHomeDoor.hitbox=[6.75,15.75,11.25,22].map(n=>n/32);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:biancaGoal,approach:'bianca-house'}));
    await guideFrame.locator('#guideReferenceCorridor').waitFor();
    const hdWalk=await guideFrame.locator('#guideReferenceCorridor polyline').first().getAttribute('points');
    assert.equal(hdWalk.split(' ').length,18);
    assert.match(hdWalk,/^14\.5,13\.5 .* 8\.5,22\.5$/);
    await guideFrame.locator('#mapGuideFloor').selectOption('1');
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    // Real 4K source: the same world-coordinate route and map tap must
    // survive the backing-canvas density change on mobile and desktop.
    const before4kId=townView.cells[0].id;townView.cells[0].id=2997;
    for(const viewWidth of [width,1280]){
     await page.setViewportSize({width:viewWidth,height:844});
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:biancaGoal,approach:'bianca-house'}));
     await guideFrame.locator('#hostedMapCanvas[data-high-density][width="4096"]').waitFor({state:'attached'});
     const corridor4k=guideFrame.locator('#guideReferenceCorridor');
     await corridor4k.waitFor();
     assert.equal(await corridor4k.getAttribute('viewBox'),'0 0 32 32');
     assert.equal(await corridor4k.locator('polyline').first().getAttribute('points'),hdWalk);
     const entrance4k=guideFrame.locator('[data-connection-pin="389:1"]');
     await entrance4k.waitFor({state:'visible'});
     const geometry4k=await entrance4k.evaluate(e=>{const b=e.getBoundingClientRect(),c=document.querySelector('#hostedMapCanvas').getBoundingClientRect();return [(b.left-c.left)/c.width,(b.top-c.top)/c.height,b.width/c.width,b.height/c.height]});
     for(const [i,v] of [6.75/32,15.75/32,4.5/32,6.25/32].entries())assert.ok(Math.abs(geometry4k[i]-v)<.003,JSON.stringify(geometry4k));
     await entrance4k.click();
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
     assert.equal(await corridor4k.count(),0);
    }
    await page.setViewportSize({width,height:844});
    townView.cells[0].id=before4kId;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:cherenGoal,approach:'lab'}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    await guideFrame.locator('#guideReferenceCorridor').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',room:'bedroom',approach:'mom'}));
    await guideFrame.locator('#guideReferenceCorridor').waitFor();
    assert.match(await guideFrame.locator('#guideReferenceCorridor').getAttribute('aria-label'),/downstairs staircase/);
    await guideFrame.locator('[data-connection-pin="391:0"]').click();
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="stairs to Mom"]').waitFor();
    assert.match(await guideFrame.locator('#guideReferenceCorridor').getAttribute('aria-label'),/stairs to Mom/);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Dragonspiral Tower',goal:dragonGoal,fromGoal:dragonPrior}));
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="partial journey"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    assert.match(await guideFrame.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next room/);
    await guideFrame.locator('[data-connection-pin="212:1"]').click();
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    dragonBroken=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Dragonspiral Tower',goal:dragonGoal,fromGoal:dragonPrior}));
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    dragonBroken=false;
    for(const [area,ref,id,index] of [
      ['Dragonspiral Tower',dragonRef,'npc:unova:dragonspiral-tower:grunt-1','2'],
      ['Dragonspiral Tower',dragonRef,'npc:unova:dragonspiral-tower:grunt-6','0'],
      ['Relic Castle',relicRef,'npc:unova:relic-castle:team-plasma-grunt-3','1'],
      ['Relic Castle',relicRef,'npc:unova:relic-castle:team-plasma-grunt-4','2'],
      ['Relic Castle',relicRef,'npc:unova:relic-castle:team-plasma-grunt-6','3'],
      ['Relic Castle',relicRef,'npc:unova:relic-castle:team-plasma-grunt-8','4'],
      ['Cold Storage',coldRef,'npc:unova:cold-storage:grunt-4','1']
    ]){
      await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area,goal:JSON.stringify([ref.routeId,'trainers',id])}));
      await guideFrame.locator('[data-guide-room-reference]').waitFor();
      assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),index);
      assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    }

    for(const spec of rescueSpecs){for(const id of spec.trainerIds){await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:spec.area,goal:JSON.stringify([rescueRefs[spec.area].routeId,'trainers',id])}));await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),spec.area==='Pinwheel Forest'?'0':'1');assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);}}
    for(const [compound,s] of Object.entries(unovaVictorySpecs)){
     const id=compound.split('|')[1],goal=JSON.stringify([unovaVictoryRef.routeId,'exits',id]),area=uCatalog.areas.find(a=>a.name==='Victory Road');
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Victory Road',goal,hasPrior:'1'}));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(area.views.findIndex(v=>v.zone===s.view.zone)),id);
     assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
     await guideFrame.locator('[data-connection-pin="'+s.door.key+'"]').click();
     await guideFrame.locator('[data-guide-objective-pin]').waitFor({state:'detached'});
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(area.views.findIndex(v=>v.zone===s.reverseView.zone)),id);
    }

    const vrSummary=JSON.stringify([unovaVictoryRef.routeId,'rooms','unova-vr-ascent-reference']);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Victory Road',goal:vrSummary}));
    await guideFrame.locator('[data-guide-room-reference]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(uCatalog.areas.find(a=>a.name==='Victory Road').views.findIndex(v=>v.zone===228)));
    assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);

    lateVariant=true;
    for(const [compound,s] of Object.entries(lateSpecs)){
     const id=compound.split('|')[1],goal=JSON.stringify([s.routeId,'exits',id]),area=lateCatalog().areas.find(a=>a.name===s.area);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:s.area,goal,hasPrior:'1'}));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor().catch(async e=>{throw new Error('Late original passage '+id+' did not render: '+await guideFrame.locator('body').innerText().catch(()=>'(no map content)'),{cause:e});});
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(area.views.findIndex(v=>v.zone===s.view.zone)),id);
     assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
     await guideFrame.locator('[data-connection-pin="'+s.door.key+'"]').click();
     await guideFrame.locator('[data-guide-objective-pin]').waitFor({state:'detached'});
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(area.views.findIndex(v=>v.zone===s.reverseView.zone)),id);
    }
    for(const [compound,s] of Object.entries(lateRooms)){
     const [routeId,id]=compound.split('|'),area=lateCatalog().areas.find(a=>a.name===s.area);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:s.area,goal:JSON.stringify([routeId,'rooms',id])}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(area.views.findIndex(v=>String(v.zone)===s.section)),id);
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    }

    for(const s of [{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"shiny","kind":"item","name":"Shiny Stone","floor":"3F","location":"Raised platform on 3F ledge route","zone":209,"quantity":1,"room":"shiny-stone-3f-room","message":"The Shiny Stone was recorded on 3F. The reviewed original jumping-platform room is shown; exact item tile and current availability are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 209"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"stardust-5a","kind":"item","name":"Stardust","floor":"5F","location":"Inner route first ring","zone":211,"quantity":1,"room":"stardust-5f-first-room","message":"One of two independent Stardust pickups recorded on 5F. Exact item order, ring identity and tile are unverified; collect this only after finding the actual first pickup.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"revive","kind":"item","name":"Revive","floor":"5F","location":"Second ring","zone":211,"quantity":1,"room":"revive-5f-room","message":"The Revive was recorded on 5F. The reviewed original ring-shaped room is shown; exact pickup tile and ring identity are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"stardust-5b","kind":"item","name":"Stardust","floor":"5F","location":"Third ring","zone":211,"quantity":1,"room":"stardust-5f-second-room","message":"The second independent Stardust pickup was recorded on 5F. Earlier guide sources disagree over its ring or item name; do not mark it until you actually collect a separate Stardust.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:nimbasa-city","area":"Nimbasa City","mapArea":"Musical Theater","id":"prop","kind":"gift","name":"Prop Case","location":"Musical theater","zone":77,"quantity":null,"room":"theater-prop-case-room","npcId":"interaction:unova:nimbasa-city:prop-case-giver","npcName":"Musical Theater Prop Case giver","npcSource":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city","message":"Enter the main Musical Theater room for the first visit with Bianca. The source-listed Prop Case gift is separate from performances; the exact giver tile is not confirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","label":"Section 77"},{"routeId":"unova:nimbasa-city","area":"Nimbasa City","mapArea":"Musical Theater","id":"echo","kind":"gift","name":"TM - Echoed Voice","location":"Theater employee east of desk","zone":77,"quantity":null,"room":"theater-echoed-voice-room","npcId":"interaction:unova:nimbasa-city:echoed-voice-giver","npcName":"Musical Theater employee","npcSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","message":"Look for the employee northeast of the desk inside the Musical Theater. The source-listed TM gift is not an exact actor pin.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","label":"Section 77"}]){
     const area=s.mapArea||s.area,goal=JSON.stringify([s.routeId,'items',s.id]),fixture=lateCatalog().areas.find(a=>a.name===area);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area,goal}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(fixture.views.findIndex(v=>v.zone===s.zone)),s.id);
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    }
    for(const id of ["npc:unova:undella-town:lady-susan","npc:unova:undella-town:socialite-clairdonna","npc:unova:undella-town:gentleman-zillion","npc:unova:undella-town:veteran-trish","npc:unova:undella-town:rich-boy-miles"]){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Undella Town',goal:JSON.stringify(['unova:undella-town','trainers',id])}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    }
    for(const s of unovaTrainerAreaSpecs){
     const id=s.trainers[0].id,goal=JSON.stringify([s.routeId,'trainers',id]);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:s.area,goal}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(lateCatalog().areas.find(a=>a.name===s.area).views.findIndex(v=>v.zone===s.view.zone)));
    }
    for(const s of unovaGiftAreaSpecs){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:s.area,goal:JSON.stringify([s.routeId,'items',s.item.id])}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
     assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(lateCatalog().areas.find(a=>a.name===s.area).views.findIndex(v=>v.zone===s.view.zone)));
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Castelia Gate',goal:JSON.stringify([casteliaGateSpec.routeId,'trainers',casteliaGateSpec.trainer.id])}));
    await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    lateVariant=false;
    const coldExitGoal=JSON.stringify([coldRef.routeId,'exits','cold-storage-container-door']);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Cold Storage',goal:coldExitGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    await guideFrame.locator('[data-connection-pin="192:1"]').click();
    await guideFrame.locator('[data-guide-objective-pin]').waitFor({state:'detached'});
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Giant Chasm',goal:giantGoal}));
    // Start outside the cave instead of teleporting to the interior item.
    await guideFrame.locator('[data-guide-doorway-approach]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    await guideFrame.locator('[data-connection-pin="230:0"]').click();
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="documented room entrance"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('[data-guide-doorway-approach]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Giant Chasm',goal:giantGoal,hasPrior:'1'}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#guideReferenceCorridor').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Viridian Forest',goal:forestGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    const forestPoints=(await guideFrame.locator('[data-guide-reference-path] polyline').first().getAttribute('points')).split(' ');
    assert.equal(forestPoints[0],'29.5,61.5');assert.equal(forestPoints.at(-1),'5.5,10.5');assert.ok(forestPoints.length>70);
    assert.match(await guideFrame.locator('[data-guide-reference-path]').getAttribute('aria-label'),/documented entrance/);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Viridian Forest',goal:forestGoal,hasPrior:'1'}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);

    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:kg,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    await guideFrame.locator('h2').filter({hasText:'Silph Co. · 4F · 1_50'}).waitFor({state:'attached'});
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_50');
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path] polyline').first().getAttribute('points'),'1.5,1.5 2.5,1.5 2.5,2.5 3.5,2.5');
    crossMode='pickup';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:kg,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path] polyline').first().getAttribute('points'),'1.5,1.5 2.5,1.5 2.5,2.5 3.5,2.5');
    crossMode='off';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:kg}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    crossMode='entry';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:kg}));
    await guideFrame.locator('[data-guide-reference-path][aria-label*="documented entrance"]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_50');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:kg,hasPrior:'1'}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    crossMode='good';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:crossGoal,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_50');
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.match(await guideFrame.locator('[data-guide-objective-pin]').getAttribute('aria-label'),/Next room.*5F/);
    await guideFrame.getByRole('button',{name:'Open Silph Co. · 5F',exact:true}).click();
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_51');
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.match(await guideFrame.locator('[data-guide-reference-path]').getAttribute('aria-label'),/reciprocal door/);
    crossMode='partialDestination';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:crossGoal,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_50');
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.match(await guideFrame.locator('[data-guide-reference-path]').getAttribute('aria-label'),/partial journey/);
    await guideFrame.getByRole('button',{name:'Open Silph Co. · 5F',exact:true}).click();
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    assert.equal(await guideFrame.getByText(/Partial journey: no supported walking segment on this floor/).isVisible(),true);
    crossMode='partialSource';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:crossGoal,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_50');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await guideFrame.getByRole('button',{name:'Open Silph Co. · 5F',exact:true}).click();
    await guideFrame.locator('[data-guide-reference-path][aria-label*="partial journey"]').waitFor();
    assert.equal(await guideFrame.getByText(/Partial journey: other room’s walking segment unavailable/).isVisible(),true);
    crossMode='bad';
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Silph Co.',goal:crossGoal,fromGoal:kp}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_51');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    const celestialUrl=guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Celestial Tower',goal:celestialGoal});
    await page.goto(celestialUrl);
    await page.locator('body[data-guide-presentation="room"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.match(await guideFrame.locator('#mapGuideFloor').innerText(),/Rooftop/);
    assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    await guideFrame.locator('#mapGuideFloor').selectOption('0');
    await page.locator('body[data-guide-presentation="unavailable"]').waitFor();
    celestialArea.views.push({...celestialRoof});
    await page.goto(celestialUrl);await guideFrame.locator('#mapGuideFloor').waitFor();
    await page.locator('body[data-guide-presentation="unavailable"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    celestialArea.views.pop();
    const lookerGoal=JSON.stringify([homeRef.routeId,'items','super-rod']);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:lookerGoal}));
    await page.locator('body[data-guide-presentation="room"]').waitFor();
    const homeFloors=uCatalog.areas.find(a=>a.name==='Nuvema Town').views;
    const homeFinaleQuery=new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:lookerGoal,room:'bedroom',approach:'looker'});
    const homeFinaleUrl=guideHost+'/?'+homeFinaleQuery;
    await page.goto(homeFinaleUrl);
    const finaleStair=guideFrame.locator('[data-guide-finale-stair]');
    await finaleStair.waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(homeFloors.findIndex(v=>v.zone===391)));
    assert.equal(await guideFrame.locator('#guideReferenceCorridor,[data-guide-temporary-story-npc]').count(),0);
    await guideFrame.locator('[data-connection-pin="391:0"]').click();
    await guideFrame.locator('[data-guide-finale-landing]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(homeFloors.findIndex(v=>v.zone===390)));
    assert.equal(await guideFrame.locator('#guideReferenceCorridor,[data-guide-temporary-story-npc]').count(),0);
    const stairUp=homeFloors.find(v=>v.zone===390).markers.find(m=>m.key==='390:1'),finaleArrivalKey=stairUp.arrivalKey;
    stairUp.arrivalKey='stale';
    await page.goto(homeFinaleUrl);
    await guideFrame.getByText(/rendered pixels/).waitFor({state:'attached'});
    assert.equal(await guideFrame.locator('[data-guide-finale-stair],[data-guide-finale-landing],#guideReferenceCorridor').count(),0);
    stairUp.arrivalKey=finaleArrivalKey;
    const downstairsMarkers=homeFloors.find(v=>v.zone===390).markers;
    downstairsMarkers.push({...stairUp,key:'390:ambiguous'});
    await page.goto(homeFinaleUrl);
    await guideFrame.getByText(/rendered pixels/).waitFor({state:'attached'});
    assert.equal(await guideFrame.locator('[data-guide-finale-stair],[data-guide-finale-landing],#guideReferenceCorridor').count(),0);
    downstairsMarkers.pop();
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Nuvema Town',goal:lookerGoal}));
    await page.locator('body[data-guide-presentation="room"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),String(homeFloors.findIndex(v=>v.zone===390)));
    assert.equal(await guideFrame.locator('[data-guide-objective-pin],#guideReferenceCorridor').count(),0);
    await guideFrame.locator('#mapGuideFloor').selectOption(String(homeFloors.findIndex(v=>v.zone===391)));
    await page.locator('body[data-guide-presentation="unavailable"]').waitFor();
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Pinwheel Forest',goal:pfNet,fromGoal:pfEther}));
    await guideFrame.locator('#guideReferenceCorridor[aria-label*="mesh reference walk"]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').first().getAttribute('points'),'1.5,1.5 2.5,1.5 2.5,2.5 3.5,2.5');
    for(const row of storyFixtureCases){
     const url=guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:row.area,goal:row.goal});
     await page.goto(url);const pin=guideFrame.locator('[data-guide-objective-pin]');await pin.waitFor();
     assert.equal(await pin.getAttribute('aria-label'),'Original story landmark; exact battle tile unverified');
     await page.locator('body[data-guide-presentation="landmark"]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
     const fixture=uCatalog.areas.find(a=>a.name===row.area);
     if(row.spec.type==='door'){const back=fixture.views[1].markers[0],key=back.arrivalKey;back.arrivalKey='wrong';
      await page.goto(url);await guideFrame.getByText(/rendered pixels/).waitFor({state:'attached'});await page.locator('body[data-guide-presentation="unavailable"]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);back.arrivalKey=key;
     }else{const actor=fixture.views[0].markers.pop();await page.goto(url);await guideFrame.getByText(/rendered pixels/).waitFor({state:'attached'});await page.locator('body[data-guide-presentation="unavailable"]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);fixture.views[0].markers.push(actor);}
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Twist Mountain',goal:twistGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'1');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Pinwheel Forest',goal:skullGoal}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.equal(await guideFrame.locator('#mapGuideFloor').inputValue(),'0');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Pinwheel Forest',goal:pfRemoved}));
    await guideFrame.locator('#mapGuideFloor').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Pokémon Tower',goal:towerHandoff}));
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next exit · Lavender Town"]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    towerStale=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Pokémon Tower',goal:towerHandoff}));
    await guideFrame.locator('[data-guide-area-ready="1_88"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:'Pokémon Tower · 1_88',exact:true,includeHidden:true}).count(),1);
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    towerStale=false;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Pokémon Tower',goal:towerGoal,fromGoal:towerPrior}));
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next room · Pokémon Tower · 4F"]').waitFor();
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_90');
    await guideFrame.getByRole('button',{name:'Open Pokémon Tower · 4F',exact:true}).click();
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next room · Pokémon Tower · 5F"]').waitFor();
    // A straight horizontal SVG path has a zero-height geometric bbox in
    // Playwright even when its nonzero stroke is painted. Assert the actual
    // polyline, positive path length, stroke and visibility instead.
    const middleWalk=guideFrame.locator('[data-guide-reference-path][aria-label*="between reviewed stairways"]');
    await middleWalk.waitFor({state:'attached'});
    assert.equal(await middleWalk.locator('polyline').count(),2);
    assert.equal(await middleWalk.locator('polyline').last().evaluate(line=>{
     const css=getComputedStyle(line);
     return line.getTotalLength()>0&&parseFloat(css.strokeWidth)>0&&css.stroke!=='none'&&css.visibility==='visible'&&css.display!=='none'&&line.closest('svg').getBoundingClientRect().width>0;
    }),true);
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_91');
    await guideFrame.getByRole('button',{name:'Open Pokémon Tower · 5F',exact:true}).click();
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    await guideFrame.locator('[data-guide-reference-path]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_92');
    towerMiddleStale=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Pokémon Tower',goal:towerGoal,fromGoal:towerPrior}));
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'1_92');
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    towerMiddleStale=false;towerPartial=true;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Pokémon Tower',goal:towerPartialGoal,fromGoal:towerPrior}));
    await guideFrame.locator('[data-guide-reference-path][aria-label*="partial journey"]').waitFor({state:'attached'});
    await guideFrame.getByRole('button',{name:'Open Pokémon Tower · 4F',exact:true}).click();
    await guideFrame.locator('[data-guide-reference-path][aria-label*="partial journey"]').waitFor({state:'attached'});
    await guideFrame.getByRole('button',{name:'Open Pokémon Tower · 5F',exact:true}).click();
    await guideFrame.locator('[data-guide-objective-pin][aria-label*="Next objective"]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    towerPartial=false;
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 5',goal:r5Potion}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    const potionStyle=await guideFrame.locator('[data-guide-objective-pin]').getAttribute('style');
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Route 5',goal:r5Ball}));
    await guideFrame.locator('[data-guide-objective-pin]').waitFor();
    assert.notEqual(await guideFrame.locator('[data-guide-objective-pin]').getAttribute('style'),potionStyle);
    assert.equal(await guideFrame.locator('#guideReferenceCorridor polyline').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Route 13'}));
    await guideFrame.getByRole('heading',{name:'Route 13',exact:true}).waitFor();
    for(const [index,zone] of [[0,370],[1,371],[2,373]]){
     if(index)await guideFrame.getByRole('combobox',{name:'Map section'}).selectOption(String(index));
     for(const r of route13Rows.filter(r=>Number(r.key.split(':')[0])===zone)){
      const button=guideFrame.getByRole('button',{name:r.name+' · reference',exact:true});
      // Changing sections asynchronously replaces the landmark list after image
      // loading. Wait for the exact new record to exist before opening details;
      // testing visibility on the previous section could toggle an open list shut.
      await guideFrame.getByText(r.name+' · reference',{exact:true}).waitFor({state:'attached'});
      if(!await button.isVisible())await guideFrame.getByText(/Map landmarks \(/).click();
      await button.click();
      const card=guideFrame.getByRole('dialog',{name:'NPC card'});
      await card.getByText(r.name,{exact:true}).waitFor();
      const role=route13Ref.npcs.find(n=>n.id===r.id);
      await card.locator('p').filter({hasText:role.role}).waitFor();
      assert.match(await card.innerText(),/Current placement and behavior are unverified/);
      assert.doesNotMatch(await card.innerText(),/Other area references/);
      await card.getByRole('button',{name:'Close NPC card'}).click();
     }
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Pinwheel Forest'}));
    await guideFrame.getByRole('heading',{name:'Pinwheel Forest',exact:true}).waitFor();
    await guideFrame.getByRole('combobox',{name:'Map section'}).selectOption('1');
    await guideFrame.getByText(/Map landmarks \(/).click();
    const rockButton=guideFrame.getByRole('button',{name:'Challenge Rock · reference',exact:true});
    await rockButton.waitFor();assert.equal(await rockButton.count(),1);await rockButton.click();
    const rockCard=guideFrame.getByRole('dialog',{name:'NPC card'});
    await rockCard.getByRole('heading',{name:'Hard Stone',exact:true}).waitFor();
    await rockCard.getByRole('button',{name:'Close NPC card'}).click();
    // Every member of the physical rock stays clickable, not merely its one visible label.
    const rockCanvas=guideFrame.locator('#hostedMapCanvas');const dimensions=await rockCanvas.boundingBox();
    await rockCanvas.click({position:{x:17.5/32*dimensions.width,y:14.5/32*dimensions.height}});
    await rockCard.getByRole('heading',{name:'Hard Stone',exact:true}).waitFor();
    await rockCard.getByRole('button',{name:'Close NPC card'}).click();
    await guideFrame.getByRole('combobox',{name:'Map section'}).selectOption('0');
    const mossButton=guideFrame.getByRole('button',{name:'Moss Rock · reference',exact:true});
    await mossButton.waitFor();assert.equal(await mossButton.count(),1);await mossButton.click();
    await rockCard.getByText(/Level up Eevee near the Moss Rock/).waitFor();
    await rockCard.getByRole('button',{name:'Close NPC card'}).click();
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Route 7'}));
    await guideFrame.getByRole('heading',{name:'Route 7',exact:true}).waitFor();
    await guideFrame.getByText(/Map landmarks \(/).click();
    const elmerButton=guideFrame.getByRole('button',{name:'Ace Trainer Elmer · reference',exact:true});
    await elmerButton.waitFor();assert.equal(await elmerButton.count(),1);await elmerButton.click();
    await guideFrame.getByRole('dialog',{name:'NPC card'}).getByRole('heading',{name:'Ace Trainer Elmer',exact:true}).waitFor();
    await guideFrame.getByRole('dialog',{name:'NPC card'}).getByRole('button',{name:'Close NPC card'}).click();
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Guidance Chamber'}));
    await guideFrame.getByRole('heading',{name:'Guidance Chamber',exact:true}).waitFor();
    await guideFrame.getByText(/Map landmarks \(/).click();
    for(const r of chamberRows){
     await guideFrame.getByRole('button',{name:r.name+' · reference',exact:true}).click();
     const popup=guideFrame.getByRole('dialog',{name:'NPC card'});
     await popup.getByText('PokeMMO item reference matches the original map marker. Current tile placement is unverified.',{exact:true}).waitFor();
     assert.equal(await popup.getByRole('heading',{name:r.name,exact:true}).count(),1);
     await popup.getByRole('button',{name:'Close NPC card'}).click();
    }
    for(const r of chamberRows){
     const goal=JSON.stringify([chamberRef.routeId,'items',r.id]);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Guidance Chamber',goal,hasPrior:'1'}));
     // Guide deliberately hides the ordinary map heading; verify its actual room identity and visible pin.
     await guideFrame.getByRole('heading',{name:'Guidance Chamber',exact:true,includeHidden:true}).waitFor({state:'attached'});
     const pin=guideFrame.locator('[data-guide-objective-pin]');await pin.waitFor();
     const coords=await pin.evaluate(p=>[parseFloat(p.style.left),parseFloat(p.style.top)]);
     assert.deepEqual(coords,[(r.anchor[2]+.5)/32*100,(r.anchor[3]+.5)/32*100],r.id);
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Anville Town'}));
    await guideFrame.getByRole('heading',{name:'Anville Town',exact:true}).waitFor();
    await guideFrame.getByText('Map layers',{exact:true}).click();
    await guideFrame.getByRole('button',{name:'PokeMMO area references (2)'}).click();
    const featureModal=guideFrame.getByRole('dialog',{name:'PokeMMO area references'});
    await featureModal.waitFor();
    assert.match(await featureModal.innerText(),/Meloetta legendary raid/);
    assert.equal(await featureModal.getByText('Past event fixture',{exact:true}).isVisible(),false);
    await featureModal.getByText('Past events (1)',{exact:true}).click();
    assert.equal(await featureModal.getByText('Past event fixture',{exact:true}).isVisible(),true);
    await featureModal.getByRole('button',{name:'Close',exact:true}).click();
    await guideFrame.getByText(/Map landmarks \(/).click();
    await guideFrame.getByRole('button',{name:'Raid den staircase bottom',exact:true}).click();
    await featureModal.waitFor();assert.match(await featureModal.innerText(),/Registered approach; interaction tile unverified/);
    assert.doesNotMatch(await featureModal.innerText(),/Past event fixture/);
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Unova',area:'Mistralton City'}));
    await guideFrame.getByRole('heading',{name:'Mistralton City',exact:true}).waitFor();
    await guideFrame.getByText('Map layers',{exact:true}).click();
    await guideFrame.getByRole('button',{name:'PokeMMO area references (1)'}).click();
    await featureModal.waitFor();
    assert.match(await featureModal.innerText(),/72.*77/);
    assert.match(await featureModal.innerText(),/plot occupancy, exact tiles and crop state are unverified/);
    await featureModal.getByRole('button',{name:'Close',exact:true}).click();
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Sinnoh',area:'Stark Mountain'}));
    await guideFrame.locator('summary').filter({hasText:'PokeMMO references'}).click();
    await guideFrame.getByRole('button',{name:'PokeMMO area references (1)'}).click();
    const regionalFeatureModal=guideFrame.getByRole('dialog',{name:'PokeMMO area references'});
    await regionalFeatureModal.waitFor();
    assert.match(await regionalFeatureModal.innerText(),/Heatran permanent raid/);
    assert.doesNotMatch(await regionalFeatureModal.innerText(),/Cresselia|Meloetta/);
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);
    for(const i of [1,8,10,11]){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'Bell Tower',goal:bellRaw(bellIds[i]),fromGoal:bellRaw(bellIds[i-1]),hasPrior:'1'}));
     await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').first().waitFor();
     await guideFrame.locator('[data-guide-reference-path]').waitFor();
     assert.match(await guideFrame.locator('[data-guide-reference-path]').getAttribute('aria-label'),/previous objective/);
    }
    for(const [i,prior] of [[1,null],[1,0],[2,1]]){
     // Missing prior, explicitly wrong prior and a ramp floor never imply a walk.
     const opts={guide:'1',region:'Johto',area:'Bell Tower',goal:bellRaw(bellIds[i]),hasPrior:'1'};
     if(prior!==null)opts.fromGoal=bellRaw(bellIds[i===1?3:prior]);
     await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);
    }
    for(const [i,prior,walk] of [[4,3,true],[4,null,false],[4,1,false],[3,2,false],[5,4,false]]){
     const opts={guide:'1',region:'Hoenn',area:'Seafloor Cavern',goal:seaRaw(seaIds[i]),hasPrior:'1'};
     if(prior!==null)opts.fromGoal=seaRaw(seaIds[prior]);await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0);
     if(walk)assert.match(await guideFrame.locator('[data-guide-reference-path]').getAttribute('aria-label'),/previous objective/);
    }
    for(const [i,prior,walk] of [[1,0,true],[2,1,true],[4,3,true],[7,6,true],[8,7,true],[1,null,false],[4,1,false],[3,2,false],[5,4,false],[6,5,false]]){
     const opts={guide:'1',region:'Hoenn',area:'Sky Pillar',goal:skyRaw(skyIds[i]),hasPrior:'1'};
     if(prior!==null)opts.fromGoal=skyRaw(skyIds[prior]);await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     if(i===5){await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'24_82');}
     else{await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0);}
    }
    for(const [i,prior,walk] of [[1,0,true],[2,1,true],[3,2,true],[4,3,true],[5,4,true],[6,5,true],[7,6,true],[1,null,false],[4,1,false]]){
     const opts={guide:'1',region:'Hoenn',area:'Aqua Hideout',goal:aquaRaw(aquaIds[i]),hasPrior:'1'};
     if(prior!==null)opts.fromGoal=aquaRaw(aquaIds[prior]);await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0);
    }

    for(const [i,prior,walk] of [[1,0,true],[2,1,true],[3,2,true],[4,3,true],[5,4,true],[6,5,true],[7,6,true],[11,10,true],[13,12,true],[1,null,false],[2,0,false],[9,8,false],[12,11,false],[15,14,false]]){
     const [id,area]=hqRows[i],opts={guide:'1',region:'Sinnoh',area,goal:hqRaw(area,id),hasPrior:'1'};
     if(prior!==null)opts.fromGoal=hqRaw(hqRows[prior][1],hqRows[prior][0]);await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     await guideFrame.locator('[data-guide-objective-pin]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0,id);
    }

    silphMode=true;
    for(const [goal,prior,walk] of [[silphRaw(silphIds[0]),null,false],[silphRaw(silphIds[1]),silphRaw(silphIds[0]),false],[cardKeyGoal,silphRaw(silphIds[1]),true],[cardKeyGoal,silphRaw(silphIds[0]),false],[cardKeyGoal,null,false],[silphRaw(silphIds[2]),cardKeyGoal,true],[silphRaw(silphIds[4]),silphRaw(silphIds[3]),false],[silphRaw(silphIds[5]),null,false]]){
     const opts={guide:'1',region:'Kanto',area:'Silph Co.',goal,hasPrior:'1'};if(prior)opts.fromGoal=prior;await page.goto(guideHost+'/?'+new URLSearchParams(opts));await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0,goal);
    }
    silphMode=false;
    for(let i=0;i<magmaIds.length;i++){const opts={guide:'1',region:'Hoenn',area:'Magma Hideout',goal:magmaRaw(magmaIds[i]),hasPrior:'1'};if(i)opts.fromGoal=magmaRaw(magmaIds[i-1]);await page.goto(guideHost+'/?'+new URLSearchParams(opts));await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),0);}

    for(const [i,prev,hasPrior,walk] of [[0,null,false,true],[0,null,true,false],[1,0,true,true],[1,null,true,false],[2,1,true,false],[3,2,true,false],[4,null,false,false],[5,4,true,false],[6,5,true,false],[7,6,true,false],[8,7,true,false],[9,8,true,true],[9,7,true,false],[9,null,true,false]]){
     const [id,area,kind,section]=dungeonRows[i],opts={guide:'1',region:'Kanto',area,goal:dungeonRaw(area,kind,id)};
     if(hasPrior)opts.hasPrior='1';if(prev!==null){const [prior,priorArea,priorKind]=dungeonRows[prev];opts.fromGoal=dungeonRaw(priorArea,priorKind,prior);}
     await page.goto(guideHost+'/?'+new URLSearchParams(opts));
     if(kind==='rooms'){await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),section);}
     else{await guideFrame.locator('[data-guide-objective-pin]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path]').count(),walk?1:0,id);}
    }

    for(const spec of groupedRocketSpecs){for(const id of spec.trainerIds){
     const expectedSection=spec.region==='Kanto'?'1_3':'177',code=spec.region==='Kanto'?'BPRE':'IPKE';
     const sectionResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/incremental-map/v1/regions/'+code+'/sections/'+expectedSection&&r.status()===200);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:spec.region,area:spec.area,goal:JSON.stringify([groupedRocketRefs[spec.area].routeId,'trainers',id])}));
     await sectionResponse;await guideFrame.locator('[data-guide-room-reference]').waitFor();
     const browse=guideFrame.getByLabel('Browse sections in this area');if(await browse.isVisible())assert.equal(await browse.inputValue(),expectedSection);
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
    }}
    trainerSceneVariant=true;
    for(const spec of trainerSceneSpecs)for(const id of spec.ids){
     const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/incremental-map/v1/regions/'+spec.code+'/sections/'+spec.section&&r.status()===200);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:spec.region,area:spec.area,goal:JSON.stringify([spec.routeId,'trainers',id])}));
     await response;await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
    }
    for(const s of tidalRoomSpecs){
     const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/incremental-map/v1/regions/'+s.code+'/sections/'+s.section&&r.status()===200);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:s.region,area:s.area,goal:JSON.stringify([s.routeId,'items',s.id])}));
     await response;await guideFrame.locator('[data-guide-room-reference]').waitFor();
     const select=guideFrame.getByLabel('Browse sections in this area');if(await select.isVisible())assert.equal(await select.inputValue(),s.section);
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
    }
    for(const s of mmoTrainerAreaSpecs){
     const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/incremental-map/v1/regions/'+s.code+'/sections/'+s.section&&r.status()===200);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:s.region,area:s.area,goal:JSON.stringify([s.routeId,'trainers',s.ids[0]])}));
     await response;await guideFrame.locator('[data-guide-room-reference]').waitFor();
     assert.equal(await guideFrame.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);
    }
    trainerSceneVariant=false;
    for(const id of ['adamant-orb','lustrous-orb','griseous-orb']){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Unova',area:'Marvelous Bridge',goal:JSON.stringify([orbRef.routeId,'items',id])}));
     await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.getByRole('combobox',{name:'Map section'}).inputValue(),'1');assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    }
    for(const [area,item,section] of heldSpecs){
     const sectionResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/incremental-map/v1/regions/IPKE/sections/'+section&&r.status()===200);
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area,goal:JSON.stringify([heldRefs[area].routeId,'items',item])}));
     await sectionResponse;await guideFrame.locator('[data-guide-room-reference]').waitFor();assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Sinnoh',area:'Distortion World',goal:distortionGoal}));
    await guideFrame.locator('[data-guide-room-reference]').waitFor();
    await page.locator('body[data-guide-presentation="room"]').waitFor();
    assert.equal(await guideFrame.getByLabel('Browse sections in this area').inputValue(),'582');
    assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin],[data-guide-scene-appearance]').count(),0);
    await guideFrame.getByLabel('Browse sections in this area').selectOption('581');
    await page.locator('body[data-guide-presentation="unavailable"]').waitFor();
    assert.equal(await guideFrame.locator('[data-guide-room-reference]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Mt. Moon'}));
    await guideFrame.locator('[data-guide-area-ready="1_1"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:'Mt. Moon · 1F · 1_1',exact:true,includeHidden:true}).count(),1);
    assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Saffron City'}));
    await guideFrame.locator('[data-guide-area-ready="3_10"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:'Saffron City · Detailed city map · 3_10',exact:true,includeHidden:true}).count(),1);
    const saffronFloors=guideFrame.getByLabel('Browse sections in this area');
    assert.equal(await saffronFloors.locator('option[value="3_10"]').textContent(),'Saffron City · Detailed city map [3_10]');
    assert.equal(await saffronFloors.locator('option[value="3_11"]').textContent(),'Saffron City · Regional outline [3_11]');
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Kanto',area:'Mt. Ember'}));
    await guideFrame.locator('[data-guide-area-ready="1_97"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:'Mt. Ember · Exterior · 1_97',exact:true,includeHidden:true}).count(),1);
    namedInteriorVariant=true;
    for(const [region,name,id,group,label,display] of namedInteriors){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region,area:name}));
     await guideFrame.locator('[data-guide-area-ready="'+id+'"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:display+' · '+id,exact:true,includeHidden:true}).count(),1);
     assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    }
    await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region:'Johto',area:'Goldenrod City Magnet Train station 2F'}));
    await guideFrame.locator('[data-guide-area-ready="198"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:'Goldenrod City · Magnet Train station 2F · 198',exact:true,includeHidden:true}).count(),1);
    const goldenrodSections=guideFrame.getByLabel('Browse sections in this area');
    await goldenrodSections.locator('option[value="201"]').waitFor({state:'attached'});assert.equal(await goldenrodSections.locator('option[value="208"],option[value="209"]').count(),0);
    namedInteriorVariant=false;
    for(const [region,name,id,group,label,display] of extraEntryViews){
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region,area:name}));
     await guideFrame.locator('[data-guide-area-ready="'+id+'"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:display+' · '+id,exact:true,includeHidden:true}).count(),1);
     assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    }
    for(const [name,id,alternate,display] of [['Battle Frontier','26_4','26_14','Battle Frontier · East plaza'],['Lake Verity','312','311','Lake Verity · Low-water reference'],['Lake Valor','315','314','Lake Valor · Drained reference']]){
     const region=name==='Battle Frontier'?'Hoenn':'Sinnoh';
     await page.goto(guideHost+'/?'+new URLSearchParams({guide:'1',region,area:name}));
     const options=guideFrame.getByLabel('Browse sections in this area');
     await options.locator('option[value="'+id+'"]').waitFor({state:'attached'});
     await options.selectOption(alternate);
     await guideFrame.locator('[data-guide-area-ready="'+alternate+'"]').waitFor();assert.equal(await guideFrame.getByRole('heading',{name:display+' · '+alternate,exact:true,includeHidden:true}).count(),1);
     assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    }
    assert.equal(await guideFrame.locator('[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
    await page.goto(guideHost+'/?'+new URLSearchParams({region:'Kanto',area:'Viridian Forest'}));
    await guideFrame.locator('summary').filter({hasText:'PokeMMO references'}).click();
    await guideFrame.getByRole('button',{name:'PokeMMO area references (3)'}).click();
    await regionalFeatureModal.waitFor();
    assert.equal(await regionalFeatureModal.getByText('Raid den',{exact:true}).isVisible(),true);
    assert.equal(await regionalFeatureModal.getByText('Mossy Rock',{exact:true}).isVisible(),true);
    assert.equal(await regionalFeatureModal.getByText('Galvantula · Past Halloween raid',{exact:true}).isVisible(),false);
    await regionalFeatureModal.getByText('Past events (1)',{exact:true}).click();
    assert.equal(await regionalFeatureModal.getByText('Galvantula · Past Halloween raid',{exact:true}).isVisible(),true);
    assert.equal(await guideFrame.locator('[data-guide-objective-pin]').count(),0);












   }finally{await page.close()}
  }
  console.log('Marker-only dialog passed at '+widths.map(w=>w+'px').join(' and ')+'.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
