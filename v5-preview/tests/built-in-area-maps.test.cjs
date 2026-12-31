const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const id='unova:striaton-city';
test('built-in map is exact area only and distinguishes unverified geometry',()=>{
 a.equal(M.available(id),true);a.equal(M.available('unova:route-2'),false);a.equal(M.render('unova:route-2'),'');a.equal(M.room('kanto:striaton-city','entry'),null);
 const h=M.render(id);a.match(h,/post-progression/);a.match(h,/Not to scale/);a.match(h,/not mapped/);a.match(h,/Reception &amp; entrance/);a.match(h,/Leader platform/);a.doesNotMatch(h,/<img|blob:|https?:/);
});
test('selected room and separate layers change only the diagram presentation',()=>{
 const h=M.render(id,{selected:'leaders',symbols:false,landmarks:true});a.match(h,/data-builtin-room="leaders" aria-pressed="true"/);a.match(h,/Type symbols off/);a.match(h,/Landmarks on/);a.match(h,/Raised central platform/);a.doesNotMatch(h,/#70bc6c/);
 const k=M.render(id,{selected:'invalid',symbols:true,landmarks:false});a.match(k,/data-builtin-room="entry" aria-pressed="true"/);a.match(k,/#70bc6c/);a.doesNotMatch(k,/#bd9660/);
});
test('route library loader and view expose built-in maps without imports',()=>{
 const fs=require('node:fs'),p=require('node:path'),read=f=>fs.readFileSync(p.join(__dirname,'..',f),'utf8'),index=read('index.html'),ui=read('v5-route-library-ui.js');
 a.ok(index.indexOf('src="v5-built-in-area-maps.js"')>=0);a.ok(index.indexOf('src="v5-built-in-area-maps.js"')<index.indexOf('src="v5-route-library-ui.js"'));const start=ui.indexOf('function panel(){const focus='),end=ui.indexOf("if(area&&['overview','battle','collect','travel']",start);
 a.ok(start>=0&&end>start);
 const area={id},focus={id,focusMode:'map'},atlas={areaDestination:null};
 const panel=new Function('prefs','rs','V','esc','focusBar','builtInMapPanel',ui.slice(start,end)+'} return panel;')(()=>focus,[area],()=>({ui:{atlasV5:atlas}}),String,r=>'WORKSPACE:'+r.id,r=>'DIAGRAM:'+r.id);
 a.equal(panel(),'WORKSPACE:'+id+'DIAGRAM:'+id);
 focus.builtInAtlasReturn=id;atlas.areaDestination={id,returnMode:'map-search'};
 a.match(panel(),/Return to map search/);a.match(panel(),/Return to requested map/);a.ok(panel().endsWith('WORKSPACE:'+id+'DIAGRAM:'+id));
 atlas.areaDestination={id:'unova:route-2',returnMode:'map-search'};a.equal(panel(),'WORKSPACE:'+id+'DIAGRAM:'+id);a.match(ui,/No built-in area map available yet/);
});

const Atlas=require('../v5-atlas.js'),relic='unova:relic-castle';
test('Relic Castle exposes all recorded floors without claiming complete tile geometry',()=>{
 a.equal(M.available(relic,Atlas),true);a.equal(M.available('unova:desert-resort',Atlas),false);
 a.equal(M.room(relic,'rc-c-1f-fossil',Atlas).floor,'1F');a.equal(M.room(id,'rc-c-1f-fossil',Atlas),null);
 const h=M.render(relic,{},Atlas);a.match(h,/11 recorded chamber views across 6 floors/);a.match(h,/1F · Entrance floor/);a.match(h,/not full floors or a walkable grid/);
 for(const floor of ['1F','B1F','B2F','B3F','B4F','B5F'])a.ok(h.includes('>'+floor+'</button>'));
 a.equal((h.match(/data-builtin-view=/g)||[]).length,2);
 a.equal(M.render('unova:desert-resort',{},Atlas),'');
});
test('Relic views isolate chamber and floor, switch projection, and hide landmarks',()=>{
 const h=M.render(relic,{selected:'rc-c-b1-revive'},Atlas);
 a.match(h,/B1F · Revive chamber/);a.match(h,/data-builtin-view="rc-c-b1-revive-ground"/);a.doesNotMatch(h,/data-builtin-view="rc-b5-story-ground"/);a.match(h,/Approximate top-down/);
 const k=M.render(relic,{selected:'rc-c-b1-revive',perspective:true,landmarks:false},Atlas);
 a.match(k,/data-builtin-view="rc-c-b1-revive"/);a.match(k,/Original screen-perspective trace/);a.doesNotMatch(k,/<circle/);a.match(k,/Landmarks off/);
 const f=M.render(relic,{selected:'rc-b3-landing'},Atlas);a.match(f,/No ground projection for this view/);
 a.match(M.render(relic,{selected:'leaders'},Atlas),/1F · Entrance floor/);
});
test('new area preferences preserve the existing gym state and isolate selections',()=>{
 const fs=require('node:fs'),p=require('node:path'),vm=require('node:vm');
 const ui=fs.readFileSync(p.join(__dirname,'../v5-route-library-ui.js'),'utf8');
 const fn=vm.runInNewContext(ui.slice(ui.indexOf('function builtInMapPrefs('),ui.indexOf('function mapPassageEvidence('))+'\nbuiltInMapPrefs;');
 const u={builtInMapV5:{selected:'leaders',landmarks:false}};
 fn(u,relic).selected='rc-b5-story';fn(u,relic).perspective=true;
 a.equal(fn(u,id).selected,'leaders');a.equal(fn(u,id).landmarks,false);
 a.equal(fn(u,relic).selected,'rc-b5-story');a.equal(fn(u,id).perspective,undefined);
});

const tower='unova:dragonspiral-tower',record=require('../routes/unova-dragonspiral-tower.json');
test('Dragonspiral built-in map uses exact recorded route and separate local 3F surfaces',()=>{
 a.equal(M.available(tower,Atlas,record),true);a.equal(M.available(tower,Atlas),false);a.equal(M.available('unova:route-8',Atlas,record),false);
 a.equal(M.room(tower,'3f-shiny-platform',Atlas,record).cols,6);
 const h=M.render(tower,{},Atlas,record);a.match(h,/5 separate observed local surfaces/);a.match(h,/not complete floors or a walkable grid/);a.match(h,/Shiny Stone pickup message/);a.match(h,/Requires Surf/);a.match(h,/not an ordinary stair or reversible link/);a.match(h,/5F ring path landmarks/);a.equal((h.match(/data-builtin-view=/g)||[]).length,1);
 const k=M.render(tower,{selected:'3f-lower-central-strip',landmarks:false},Atlas,record);a.match(k,/data-builtin-view="3f-lower-central-strip"/);a.doesNotMatch(k,/<circle/);a.match(k,/Landmarks off/);
 a.equal(M.render(tower,{},Atlas,{...record,id:'unova:route-8'}),'');
});

const celestial='unova:celestial-tower',ct=require('../routes/unova-celestial-tower.json');
test('Celestial Tower uses exact recorded floor links and separate rooftop references',()=>{
 a.equal(M.available(celestial,Atlas,ct),true);a.equal(M.available(celestial,Atlas),false);
 a.equal(M.available(tower,Atlas,ct),false);a.equal(M.room(celestial,'ct-roof',Atlas,ct).floor,'Rooftop');
 a.equal(M.room(tower,'ct-roof',Atlas,record),null);
 const h=M.render(celestial,{},Atlas,ct);
 a.match(h,/data-celestial-floor-map/);a.match(h,/data-builtin-room="ct-1f" aria-pressed="true"/);
 a.match(h,/Directions to the rooftop bell/);a.match(h,/1F:<\/b>.*circular staircase/);
 a.match(h,/Rooftop · HM Defog/);a.match(h,/exact tile not mapped/);
 a.doesNotMatch(h,/<img|data:image|U-video-2|live tracking/);
 const k=M.render(celestial,{selected:'ct-3f',landmarks:false},Atlas,ct);
 a.match(k,/data-builtin-room="ct-3f" aria-pressed="true"/);a.doesNotMatch(k,/<li><b>2F:/);
 a.match(k,/<li><b>3F:/);a.match(k,/<li><b>Rooftop:/);a.doesNotMatch(k,/HM Defog/);
 const roof=M.render(celestial,{selected:'ct-roof'},Atlas,ct);
 a.equal((roof.match(/<li>/g)||[]).length,1);a.match(roof,/<li><b>Rooftop:/);
});
test('Celestial Tower directions stop before an unreviewed forward connection',()=>{
 const interrupted={...ct,gameplayEvidence:{...ct.gameplayEvidence,transitions:ct.gameplayEvidence.transitions.filter(t=>t.from!=='2F')}};
 const h=M.render(celestial,{landmarks:false},Atlas,interrupted);
 a.match(h,/Next connection unverified/);a.match(h,/<li><b>2F:/);a.doesNotMatch(h,/<li><b>3F:/);
 const fromAbove=M.render(celestial,{selected:'ct-3f'},Atlas,interrupted);
 a.match(fromAbove,/<li><b>Rooftop:/);a.doesNotMatch(fromAbove,/<li><b>2F:/);
 const reversed={...ct,gameplayEvidence:{...ct.gameplayEvidence,transitions:ct.gameplayEvidence.transitions.map(t=>({...t,from:t.to,to:t.from}))}};
 a.doesNotMatch(M.render(celestial,{},Atlas,reversed),/<li><b>2F:/);
});

test('historical Route 8 winter traces are separate views, not a shared grid',()=>{
 const r=require('../routes/unova-route-8.json');
 a.equal(M.available(r.id,Atlas,r),true);a.equal(M.available(r.id,Atlas,record),false);
 for(const selected of ['r8-sign','r8-pond','r8-gate']){
  a.equal(M.room(r.id,selected,Atlas,r).id,selected);
  const html=M.render(r.id,{selected},Atlas,r);
  a.match(html,new RegExp('data-builtin-view="'+selected+'"'));a.match(html,/no shared tile origin/);
  a.equal((html.match(/data-builtin-view=/g)||[]).length,1);
 }
 a.doesNotMatch(M.render(r.id,{landmarks:false},Atlas,r),/<ol>/);
});
test('historical Icirrus Gym diagram preserves five observed sections and switch disclosure',()=>{
 const r=require('../routes/unova-icirrus-city.json');
 a.equal(M.available(r.id,Atlas,r),true);a.equal(M.available(r.id,Atlas,record),false);
 for(let n=0;n<5;n++){const selected='ice-'+n,html=M.render(r.id,{selected},Atlas,r);a.match(html,new RegExp('data-builtin-view="'+selected+'"'));a.match(html,/not a calibrated ice puzzle tile map/)}
 a.match(M.render(r.id,{selected:'ice-2'},Atlas,r),/Observed guide rotation/);
 a.doesNotMatch(M.render(r.id,{selected:'ice-2',symbols:false},Atlas,r),/Observed guide rotation/);
});

test('active map room reports only the actual displayed reference floor',()=>{
 const atlas=require('../v5-atlas.js'),relic=require('../routes/unova-relic-castle.json'),tower=require('../routes/unova-dragonspiral-tower.json'),celestial=require('../routes/unova-celestial-tower.json'),r8=require('../routes/unova-route-8.json'),ice=require('../routes/unova-icirrus-city.json');
 for(const [route,selected,floor] of [[relic,'invalid','1F'],[relic,'rc-c-b1-revive','B1F'],[tower,'invalid','3F'],[celestial,'invalid','1F'],[celestial,'ct-roof','Rooftop']])a.equal(M.activeRoom(route.id,selected,atlas,route).floor,floor);
 a.equal(M.activeRoom(r8.id,'r8-sign',atlas,r8).floor,undefined);
 a.equal(M.activeRoom(ice.id,'ice-2',atlas,ice).floor,undefined);
});
test('map layers lazily calculate only selected references and retain unknown floors',()=>{
 const atlas=require('../v5-atlas.js'),relic=require('../routes/unova-relic-castle.json'),r8=require('../routes/unova-route-8.json'),R=require('../v5-route-tools.js'),challenge=require('../v5-challenge.js'),map=require('../v5-area-map.js');
 let indexes=0,reads=0,statusReads=0;
 const render=require('../v5-atlas-reference-view.js').mapReferenceLayers({card:(t,b)=>b,esc:String,checks:()=>{reads++;return{}},getClassifications:()=>[],activeRoom:(r,selected)=>M.activeRoom(r.id,selected,atlas,r),referenceStatus:(r,k,x,c,records)=>{statusReads++;return map.referenceStatus(r,k,x,c,R,challenge,records)},alphaRows:r=>{indexes++;return r.id===r8.id?[{row:{species:'Jynx',zone:'Route 8'}}]:[]}}).mapReferenceLayers;
 a.match(render(relic,{}),/Map only/);a.equal(indexes,0);a.equal(reads,0);
 const h=render(relic,{referenceLayer:'both',floorOnly:true,selected:'rc-c-b1-revive'});
 a.match(h,/Trainer references/);a.match(h,/Collectible references/);a.match(h,/Other listed floors/);a.match(h,/Requirement unknown|Story required|Optional/);a.match(h,/Show all floors/);a.equal(indexes,0);
 a.doesNotMatch(render(r8,{referenceLayer:'items',floorOnly:true}),/data-map-reference-floor/);
 const total=relic.trainers.length+relic.items.length,selected=relic.trainers.concat(relic.items).filter(x=>x.floor?.trim().toLowerCase()==='b1f').length;statusReads=0;
 const explicit=render(relic,{referenceLayer:'both',listedFloor:'floor:b1f'});a.ok(selected<total);a.equal(statusReads,selected);a.doesNotMatch(explicit,/Other listed floors/);
 const before=reads,alpha=render(r8,{referenceLayer:'alpha',floorOnly:true});
 a.match(alpha,/Jynx/);a.match(alpha,/Not live sightings/);a.doesNotMatch(alpha,/data-map-reference-key|data-map-reference-floor/);a.equal(indexes,1);a.equal(reads,before);
});


test('recorded internal passages remain directional reference evidence, including Relic Castle floor changes',()=>{
 const atlas=require('../v5-atlas.js'),relic=require('../routes/unova-relic-castle.json'),tower=require('../routes/unova-dragonspiral-tower.json'),r8=require('../routes/unova-route-8.json');
 const h=M.sectionOverview(relic,atlas),windows=atlas.groundPassageWindows(relic.id);
 a.ok(windows.length>0);a.match(h,/Exact endpoints, repeat access and reverse movement remain unverified/);
 a.equal((h.match(/<li>/g)||[]).length,windows.length);
 for(const w of windows){a.ok(h.includes(w.from+' → '+w.to));a.ok(h.includes(w.clip+' '+w.start+'–'+w.end+'s'))}
 const q=M.sectionOverview(tower,atlas),g=atlas.gameplaySections(tower);
 a.match(q,/not tile coordinates or inferred reverse passages/);a.equal((q.match(/<li>/g)||[]).length,g.edges.length);
 a.equal(M.sectionOverview(r8,atlas),'');a.equal(M.sectionOverview(null,atlas),'');
});



test('same-frame platform and ground-patch outlines preserve source boundaries',()=>{
 const atlas=require('../v5-atlas.js'),tower=require('../routes/unova-dragonspiral-tower.json');
 for(const selected of ['3f-upper-central-strip','3f-middle-central-strip','3f-lower-central-strip','3f-lower-west-platform']){
  const h=M.render(tower.id,{selected},atlas,tower);a.match(h,/data-tower-frame-overview/);a.equal((h.match(/data-frame-surface=/g)||[]).length,4);a.match(h,/no jumps, adjacency or common tile origin established/);a.equal((h.match(/data-builtin-view=/g)||[]).length,1);
 }
 a.doesNotMatch(M.render(tower.id,{selected:'3f-shiny-platform'},atlas,tower),/data-tower-frame-overview/);
 const id='unova:relic-castle',h=M.render(id,{selected:'rc-c-1f-fossil'},atlas);
 a.match(h,/data-relic-patch-overview/);a.equal((h.match(/data-relic-patch-outline=/g)||[]).length,2);a.match(h,/scale and connectivity remain unknown/);
 a.doesNotMatch(M.render(id,{selected:'rc-c-1f-fossil',perspective:true},atlas),/data-relic-patch-overview/);
});


test('three starter town directional diagrams are available only for exact canonical areas, without invented tile paths',()=>{
 for(const [id,file,count] of [['kanto:pallet-town','kanto-pallet-town',3],['johto:new-bark-town','johto-new-bark-town',3],['unova:nuvema-town','unova-nuvema-town',5]]){
  const route=require('../routes/'+file+'.json');
  a.equal(M.available(id,Atlas,route),true);a.equal(M.available(id,Atlas),false);
  const h=M.render(id,{},Atlas,route);
  a.match(h,/data-starter-map/);a.match(h,/Not to scale/);a.match(h,/no building footprint, collision grid, exact doors/);
  a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);
  a.doesNotMatch(h,/<img|blob:|data:image/);
  a.match(M.render(id,{selected:'starter-lab'},Atlas,route),/data-builtin-room="starter-lab" aria-pressed="true"/);
  a.doesNotMatch(M.render(id,{landmarks:false},Atlas,route),/data-starter-landmark=/);
  a.equal(M.room(id,'starter-lab',Atlas,route).id,'starter-lab');
  a.equal(M.activeRoom(id,'invalid',Atlas,route).id,M.activeRoom(id,undefined,Atlas,route).id);
 }
});

test('Hoenn and Sinnoh starter routes use sourced directions and keep unlocated story landmarks off the diagram',()=>{
 for(const [file,placed,unplaced] of [['hoenn-littleroot-town',1,'starter-lab'],['sinnoh-twinleaf-town',2,'starter-home'],['hoenn-route-101',2,'starter-rescue'],['sinnoh-route-201',3,'starter-rival']]){
  const route=require('../routes/'+file+'.json'),id=route.id;
  a.equal(M.available(id,Atlas,route),true);a.equal(M.available(id,Atlas),false);
  const h=M.render(id,{selected:unplaced},Atlas,route);
  a.equal((h.match(/data-starter-landmark=/g)||[]).length,placed);
  a.ok(h.includes('data-builtin-room="'+unplaced+'" aria-pressed="true"'));
  a.ok(!h.includes('data-starter-landmark="'+unplaced+'"'));
  a.match(h,/position unverified/);a.match(h,/Not to scale/);
  a.equal(M.room(id,unplaced,Atlas,route).x,null);
  a.equal(M.room(id,unplaced,Atlas,route).y,null);
  a.doesNotMatch(M.render(id,{landmarks:false},Atlas,route),/data-starter-landmark=/);
 }
});

test('early Kanto Johto Unova connections are selectable without inventing encounter positions',()=>{
 for(const [file,count,unknown] of [["kanto-route-1",2,"starter-potion"],["johto-route-29",5,"starter-tutorial"],["unova-route-1",3,"starter-juniper"],["kanto-viridian-city",4,"starter-gym"],["johto-cherrygrove-city",2,"starter-guide"],["unova-accumula-town",2,"starter-n"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;
  a.equal(M.available(id,Atlas,route),true);
  const h=M.render(id,{selected:unknown},Atlas,route);
  a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);
  a.ok(h.includes('data-builtin-room="'+unknown+'" aria-pressed="true"'));
  a.ok(!h.includes('data-starter-landmark="'+unknown+'"'));
  a.equal(M.room(id,unknown,Atlas,route).x,null);
  a.match(h,/position unverified/);a.match(h,/Not to scale/);
 }
});

test('first-gym directional corridors preserve separate exits and unlocated objectives',()=>{
 for(const [file,count,unknown] of [["kanto-route-2",4,"starter-flash"],["kanto-viridian-forest",3,"starter-trainers"],["kanto-pewter-city",3,"starter-gym"],["johto-route-30",4,"starter-egg"],["johto-route-31",3,"starter-wade"],["johto-violet-city",3,"starter-tower"],["unova-route-2",3,"starter-bianca"]]){
  const route=require('../routes/'+file+'.json'),id=route.id; a.equal(M.available(id,Atlas,route),true);
  const h=M.render(id,{selected:unknown},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+unknown+'" aria-pressed="true"'));a.ok(!h.includes('data-starter-landmark="'+unknown+'"'));a.equal(M.room(id,unknown,Atlas,route).x,null);a.match(h,/position unverified/);
 }
 const forest=require('../routes/kanto-viridian-forest.json');a.notEqual(M.room(forest.id,'starter-north',Atlas,forest).y,M.room(forest.id,'starter-south',Atlas,forest).y);
});

test('Hoenn and Sinnoh first-gym corridors retain source directions and unresolved landmark positions',()=>{
 for(const [file,count,selected] of [["hoenn-oldale-town",3,"starter-north"],["hoenn-route-102",2,"starter-trainers"],["hoenn-petalburg-city",2,"starter-gym"],["hoenn-route-104",3,"starter-woods"],["hoenn-petalburg-woods",3,"starter-aqua"],["hoenn-rustboro-city",3,"starter-gym"],["sinnoh-sandgem-town",3,"starter-lab"],["sinnoh-route-202",2,"starter-tutorial"],["sinnoh-jubilife-city",4,"starter-coupons"],["sinnoh-route-203",2,"starter-barry"],["sinnoh-oreburgh-gate",2,"starter-rock-smash"],["sinnoh-oreburgh-city",3,"starter-gym"],["sinnoh-oreburgh-mine",3,"starter-entrance"]]){
 const route=require('../routes/'+file+'.json'),id=route.id; a.equal(M.available(id,Atlas,route),true);const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));a.match(h,/Not to scale/);
 const v=M.room(id,selected,Atlas,route);if(v.x===null){a.ok(!h.includes('data-starter-landmark="'+selected+'"'));a.match(h,/position unverified/);}
 }
});

test('second-gym Kanto and Johto corridors keep unresolved cave sections distinct and unplaced',()=>{
 for(const [file,count,selected] of [["kanto-route-3",2,"starter-center"],["kanto-route-4",2,"starter-west-mouth"],["kanto-mt-moon",2,"starter-ladders"],["kanto-cerulean-city",4,"starter-gym"],["johto-sprout-tower",0,"starter-entrance"],["johto-route-32",3,"starter-paths"],["johto-union-cave",0,"starter-main"],["johto-route-33",2,"starter-weather"],["johto-azalea-town",3,"starter-kurt"],["johto-slowpoke-well",0,"starter-entrance"]]){
 const route=require('../routes/'+file+'.json'),id=route.id; a.equal(M.available(id,Atlas,route),true);const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));a.match(h,/Not to scale/);if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});

test('Hoenn Sinnoh Unova second-gym reference corridors retain known directions and unplaced sections',()=>{
 for(const [file,count,selected] of [["hoenn-route-116",2,"starter-grass"],["hoenn-rusturf-tunnel",0,"starter-rustboro"],["hoenn-dewford-town",2,"starter-boat"],["hoenn-route-106",3,"starter-beach"],["hoenn-granite-cave",0,"starter-entrance"],["sinnoh-route-204",2,"starter-cave"],["sinnoh-ravaged-path",0,"starter-south-mouth"],["sinnoh-floaroma-town",2,"starter-shop"],["sinnoh-floaroma-meadow",2,"starter-key"],["sinnoh-valley-windworks",1,"starter-plant"],["sinnoh-route-205",3,"starter-forest"],["sinnoh-eterna-forest",2,"starter-gates"],["sinnoh-eterna-city",3,"starter-gym"],["unova-dreamyard",1,"starter-gift"],["unova-route-3",3,"starter-rival"],["unova-wellspring-cave",0,"starter-entrance"],["unova-nacrene-city",2,"starter-gym"]]){
 const route=require('../routes/'+file+'.json'),id=route.id; a.equal(M.available(id,Atlas,route),true);const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));a.match(h,/Not to scale/);if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});

test('Kanto and Johto third-gym references distinguish gates, bypasses and unplaced interiors',()=>{
 for(const [file,count,selected] of [["kanto-route-24",2,"starter-bridge"],["kanto-route-25",2,"starter-maze"],["kanto-route-5",3,"starter-ledges"],["kanto-underground-route-5-6",2,"starter-trade"],["kanto-route-6",2,"starter-underground"],["kanto-vermilion-city",2,"starter-harbor"],["kanto-s-s-anne",0,"starter-harbor"],["johto-ilex-forest",1,"starter-route34"],["johto-route-34",2,"starter-daycare"],["johto-goldenrod-city",2,"starter-gym"]]){
 const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.available(id,Atlas,route),true);const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('reference kinds distinguish section-only coverage from diagrams and suppress empty landmark controls',()=>{
 for(const file of ['johto-sprout-tower','johto-union-cave','johto-slowpoke-well','hoenn-rusturf-tunnel','hoenn-granite-cave','sinnoh-ravaged-path','unova-wellspring-cave','kanto-s-s-anne']){
  const route=require('../routes/'+file+'.json');a.equal(M.referenceKind(route.id,Atlas,route),'section');a.equal(M.available(route.id,Atlas,route),true);const h=M.render(route.id,{},Atlas,route);a.match(h,/Original section reference/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);
 }
 const route=require('../routes/kanto-route-3.json');a.equal(M.referenceKind(route.id,Atlas,route),'diagram');a.match(M.render(route.id,{},Atlas,route),/data-builtin-layer="landmarks"/);a.equal(M.referenceKind('unknown:missing',Atlas,{}),null);
});


test('Hoenn Sinnoh and Unova third-gym references retain directed gates and honest unplaced sections',()=>{
 for(const [file,count,selected] of [["hoenn-route-109",2,"starter-house"],["hoenn-slateport-city",2,"starter-market"],["hoenn-route-110",3,"starter-rival"],["hoenn-mauville-city",4,"starter-rock"],["sinnoh-route-206",2,"starter-exp"],["sinnoh-route-207",3,"starter-gift"],["sinnoh-mt-coronet",2,"starter-fog"],["sinnoh-route-208",2,"starter-berry"],["sinnoh-hearthome-city",4,"starter-gym"],["unova-pinwheel-forest",0,"starter-bridge"],["unova-skyarrow-bridge",0,"starter-gift"],["unova-castelia-city",2,"starter-company"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
 const route=require('../routes/hoenn-route-110.json');a.match(M.render(route.id,{selected:'starter-cycle'},Atlas,route),/not a mandatory story requirement/);
});


test('fourth-gym regional references preserve directed access and distinguish unplaced sections',()=>{
 for(const [file,count,selected] of [["kanto-route-9",0,"starter-west"],["kanto-route-10",2,"starter-plant"],["kanto-rock-tunnel",0,"starter-ladder"],["kanto-lavender-town",3,"starter-tower"],["kanto-route-8",3,"starter-grass"],["kanto-underground-route-7-8",2,"starter-east"],["kanto-route-7",3,"starter-terraces"],["kanto-celadon-city",2,"starter-store"],["johto-route-35",3,"starter-cut"],["johto-national-park",1,"starter-dome"],["johto-route-36",4,"starter-tree"],["johto-route-37",2,"starter-ledges"],["johto-ecruteak-city",5,"starter-gym"],["hoenn-route-111",3,"starter-hill"],["hoenn-route-112",1,"starter-cable"],["hoenn-fiery-path",2,"starter-strength"],["hoenn-route-113",2,"starter-ash"],["hoenn-fallarbor-town",2,"starter-cozmo"],["hoenn-route-114",2,"starter-houses"],["hoenn-meteor-falls",0,"starter-rooms"],["hoenn-mt-chimney",1,"starter-maxie"],["hoenn-jagged-pass",2,"starter-hideout"],["hoenn-lavaridge-town",2,"starter-goggles"],["sinnoh-route-209",2,"starter-rival"],["sinnoh-solaceon-town",3,"starter-daycare"],["sinnoh-route-210",3,"starter-psyduck"],["sinnoh-route-215",2,"starter-bridges"],["sinnoh-veilstone-city",2,"starter-store"],["unova-route-4",3,"starter-sand"],["unova-nimbasa-city",3,"starter-stadium"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('fifth-gym regional references distinguish optional detours and separate story gates',()=>{
 for(const [file,count,selected] of [["kanto-route-16",2,"starter-snorlax"],["kanto-route-17",2,"starter-grass"],["kanto-route-18",2,"starter-grass"],["kanto-fuchsia-city",4,"starter-warden"],["kanto-route-12",3,"starter-fish"],["kanto-route-13",0,"starter-14"],["kanto-route-14",2,"starter-cut"],["kanto-route-15",2,"starter-lower"],["kanto-safari-zone",0,"starter-surf"],["johto-route-38",2,"starter-southpath"],["johto-route-39",2,"starter-farm"],["johto-olivine-city",2,"starter-gym"],["johto-route-40",3,"starter-beach"],["johto-route-41",2,"starter-islands"],["johto-cianwood-city",2,"starter-gym"],["johto-glitter-lighthouse",0,"starter-medicine"],["sinnoh-route-214",4,"starter-paths"],["sinnoh-valor-lakefront",3,"starter-hotel"],["sinnoh-route-213",2,"starter-beach"],["sinnoh-pastoria-city",3,"starter-services"],["unova-route-5",2,"starter-trailer"],["unova-driftveil-drawbridge",2,"starter-shadows"],["unova-driftveil-city",3,"starter-market"],["unova-cold-storage",0,"starter-container"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
 const petalburg=require('../routes/hoenn-petalburg-city.json');a.match(M.render(petalburg.id,{selected:'starter-gym'},Atlas,petalburg),/Post-Balance Badge trainer-room puzzle can be skipped/);
});


test('sixth-gym references retain story gates and distinguish unplaced interiors',()=>{
 for(const [file,count,selected] of [["kanto-saffron-city",4,"starter-gym"],["kanto-silph-co",0,"starter-warps"],["kanto-pokemon-tower",0,"starter-fuji"],["kanto-route-11",3,"starter-gate"],["johto-route-42",2,"starter-suicune"],["johto-mt-mortar",0,"starter-basement"],["johto-mahogany-town",3,"starter-gym"],["johto-whirl-islands",0,"starter-lugia"],["johto-burned-tower",0,"starter-basement"],["hoenn-route-118",3,"starter-water"],["hoenn-route-119",2,"starter-terrain"],["hoenn-weather-institute",0,"starter-upper"],["hoenn-fortree-city",2,"starter-bridges"],["hoenn-route-120",2,"starter-kecleon"],["sinnoh-route-212",2,"starter-marsh"],["sinnoh-route-218",2,"starter-tree"],["sinnoh-canalave-city",1,"starter-library"],["sinnoh-iron-island",0,"starter-riley"],["unova-route-6",2,"starter-foongus"],["unova-chargestone-cave",2,"starter-plasma"],["unova-mistralton-city",2,"starter-cargo"],["unova-route-7",3,"starter-houses"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('seventh-gym references preserve distinct story gates and seasonal approaches',()=>{
 for(const [file,count,selected] of [["kanto-route-19",2,"starter-beach"],["kanto-route-20",2,"starter-islands"],["kanto-seafoam-islands",0,"starter-puzzle"],["kanto-cinnabar-island",2,"starter-lab"],["kanto-route-21",2,"starter-sectors"],["kanto-pokemon-mansion",0,"starter-exit"],["johto-route-43",2,"starter-toll"],["johto-lake-of-rage",1,"starter-fisher"],["johto-team-rocket-hq",0,"starter-signal"],["hoenn-route-121",4,"starter-south"],["hoenn-lilycove-city",2,"starter-services"],["hoenn-route-124",3,"starter-shards"],["hoenn-mossdeep-city",3,"starter-space"],["hoenn-route-122",2,"starter-pyre"],["hoenn-route-123",1,"starter-berries"],["hoenn-aqua-hideout",0,"starter-electrode"],["hoenn-magma-hideout",0,"starter-guard"],["sinnoh-route-216",2,"starter-snow"],["sinnoh-route-217",2,"starter-snow"],["sinnoh-acuity-lakefront",3,"starter-north"],["sinnoh-snowpoint-city",2,"starter-port"],["sinnoh-lake-valor",0,"starter-cave"],["sinnoh-lake-verity",0,"starter-water"],["unova-twist-mountain",2,"starter-fossil"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('eighth-gym and final story references distinguish separate badge and access requirements',()=>{
 for(const [file,count,selected] of [["kanto-route-22",1,"starter-gate"],["kanto-route-23",2,"starter-cave"],["kanto-victory-road",0,"starter-exit"],["kanto-indigo-plateau",0,"starter-league"],["johto-route-44",2,"starter-pond"],["johto-ice-path",0,"starter-exit"],["johto-blackthorn-city",2,"starter-den"],["johto-dragon-s-den",0,"starter-gift"],["johto-goldenrod-radio-tower",0,"starter-rocket"],["johto-route-45",1,"starter-ledges"],["johto-route-46",2,"starter-upper"],["hoenn-route-127",3,"starter-dive"],["hoenn-route-128",3,"starter-cavern"],["hoenn-route-126",2,"starter-city"],["hoenn-sootopolis-city",1,"starter-stairs"],["hoenn-seafloor-cavern",0,"starter-deepest"],["hoenn-cave-of-origin",0,"starter-wallace"],["hoenn-route-129",2,"starter-west"],["hoenn-route-130",2,"starter-west"],["hoenn-route-131",3,"starter-north"],["hoenn-sky-pillar",0,"starter-summit"],["sinnoh-lake-acuity",0,"starter-cavern"],["sinnoh-spear-pillar",0,"starter-battle"],["sinnoh-distortion-world",0,"starter-review"],["sinnoh-route-222",2,"starter-lower"],["sinnoh-sunyshore-city",2,"starter-gym"],["unova-tubeline-bridge",2,"starter-story"],["unova-route-9",4,"starter-south"],["unova-opelucid-city",3,"starter-gym"],["unova-route-10",2,"starter-mimics"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('league and postgame references retain separate approaches and story access',()=>{
 for(const [file,count,selected] of [["johto-route-27",3,"starter-land"],["johto-route-26",2,"starter-trainers"],["johto-tohjo-falls",0,"starter-hidden"],["johto-victory-road",0,"starter-exit"],["johto-indigo-plateau",1,"starter-league"],["hoenn-ever-grande-city",1,"starter-north"],["hoenn-victory-road",2,"starter-wally"],["sinnoh-route-223",2,"starter-islands"],["sinnoh-victory-road",2,"starter-postgame"],["sinnoh-pokemon-league",1,"starter-league"],["unova-victory-road",1,"starter-cheren"],["unova-pokemon-league",0,"starter-castle"],["unova-n-s-castle",0,"starter-final"],["sinnoh-route-224",2,"starter-rock"],["johto-route-47",2,"starter-tower"],["johto-route-48",2,"starter-bridges"],["johto-cliff-edge-gate",0,"starter-exit"],["johto-safari-zone",0,"starter-biomes"],["hoenn-pacifidlog-town",2,"starter-trade"],["hoenn-route-132",1,"starter-current"],["hoenn-route-133",1,"starter-branches"],["hoenn-route-134",1,"starter-dive"],["unova-route-11",2,"starter-water"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('Hoenn and Unova optional references preserve current, tide and access distinctions',()=>{
 for(const [file,count,selected] of [["hoenn-route-103",2,"starter-cave"],["unova-mistralton-cave",0,"starter-floors"],["hoenn-route-115",2,"starter-north"],["hoenn-route-117",2,"starter-service"],["hoenn-verdanturf-town",0,"starter-tunnel"],["unova-route-16",3,"starter-north"],["unova-route-18",1,"starter-house"],["unova-village-bridge",2,"starter-houses"],["unova-route-13",3,"starter-shortcut"],["unova-route-12",2,"starter-grass"],["hoenn-route-125",2,"starter-north"],["unova-route-14",3,"starter-west"],["unova-route-15",2,"starter-trade"],["unova-lacunosa-town",2,"starter-house"],["unova-undella-bay",1,"starter-water"],["unova-undella-town",3,"starter-cynthia"],["unova-route-17",3,"starter-current"],["hoenn-route-105",2,"starter-cave"],["hoenn-route-107",2,"starter-east"],["hoenn-route-108",2,"starter-ship"],["unova-marvelous-bridge",2,"starter-phenomena"],["unova-black-city",2,"starter-mart"],["unova-lostlorn-forest",1,"starter-northlands"],["hoenn-scorched-slab",0,"starter-cave"],["unova-moor-of-icirrus",1,"starter-west"],["unova-shopping-mall-nine",0,"starter-third"],["unova-challenger-s-cave",0,"starter-b2"],["hoenn-trainer-hill",0,"starter-challenge"],["unova-desert-resort",2,"starter-sand"],["hoenn-shoal-cave",0,"starter-shell"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('remaining Hoenn and Unova references preserve separate underwater sectors and optional access',()=>{
 for(const [file,count,selected] of [["hoenn-abandoned-ship",0,"starter-captain"],["unova-giant-chasm",0,"starter-field"],["unova-abundant-shrine",1,"starter-items"],["hoenn-new-mauville",0,"starter-return"],["hoenn-desert-underpass",0,"starter-fossil"],["hoenn-sealed-chamber",0,"starter-chamber"],["hoenn-artisan-cave",0,"starter-floors"],["hoenn-battle-frontier",0,"starter-cave"],["hoenn-altering-cave-hoenn",0,"starter-rotation"],["unova-p2-laboratory",0,"starter-lab"],["hoenn-safari-zone",0,"starter-south"],["hoenn-underwater",0,"starter-ship"],["unova-poke-transfer-lab",0,"starter-transfer"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('Kanto and Johto optional references preserve directional gates and historical limits',()=>{
 for(const [file,count,selected] of [["kanto-diglett-s-cave",2,"starter-tunnel"],["johto-dark-cave",0,"starter-dark"],["johto-cliff-cave",0,"starter-floors"],["johto-route-28",2,"starter-east"],["johto-safari-zone-gate",2,"starter-bazaar"],["johto-ruins-of-alph",3,"starter-puzzles"],["kanto-power-plant",0,"starter-mimics"],["johto-pokeathlon-dome",1,"starter-competition"],["johto-frontier-access",2,"starter-shops"],["kanto-cerulean-cave",1,"starter-floors"],["johto-bell-tower",0,"starter-boss"],["johto-bellchime-trail",0,"starter-tower"],["kanto-rocket-game-corner",0,"starter-office"],["johto-goldenrod-tunnel",0,"starter-switch"],["johto-global-terminal",0,"starter-floors"],["johto-moomoo-farm",0,"starter-farmhouse"],["johto-battle-frontier",0,"starter-facilities"],["johto-mt-silver",0,"starter-cave"],["kanto-four-island",1,"starter-town"],["kanto-icefall-cave",0,"starter-story"],["kanto-rocket-warehouse",0,"starter-gideon"],["kanto-altering-cave",0,"starter-rotation"],["kanto-berry-forest",0,"starter-silver"],["kanto-six-island",1,"starter-town"],["kanto-seven-island",2,"starter-town"],["johto-mt-silver-cave",0,"starter-red"],["johto-embedded-tower",0,"starter-tower"],["kanto-mt-ember",1,"starter-ruby"],["kanto-kindle-road",1,"starter-rocks"],["kanto-water-path",3,"starter-south"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('remaining Kanto and Sinnoh optional references preserve source-only and directional distinctions',()=>{
 for(const [file,count,selected] of [["kanto-treasure-beach",0,"starter-beach"],["kanto-cape-brink",0,"starter-approach"],["kanto-ruin-valley",1,"starter-rewards"],["kanto-memorial-pillar",0,"starter-site"],["kanto-sevault-canyon",0,"starter-site"],["kanto-three-isle-port",0,"starter-port"],["kanto-outcast-island",0,"starter-cave"],["kanto-tanoby-ruins",0,"starter-ruins"],["sinnoh-route-211",2,"starter-mountain"],["sinnoh-lost-tower",0,"starter-review"],["sinnoh-snowpoint-temple",0,"starter-regigigas"],["sinnoh-route-219",2,"starter-beach"],["sinnoh-route-220",2,"starter-lanes"],["sinnoh-route-221",2,"starter-gift"],["sinnoh-resort-area",1,"starter-villa"],["sinnoh-route-225",2,"starter-terrain"],["sinnoh-route-227",2,"starter-heal"],["sinnoh-route-228",2,"starter-tutor"],["sinnoh-route-230",2,"starter-island"],["sinnoh-celestic-town",2,"starter-ruins"],["sinnoh-route-226",3,"starter-water"],["sinnoh-route-229",3,"starter-pond"],["sinnoh-fight-area",2,"starter-frontier"],["sinnoh-survival-area",2,"starter-barry"],["sinnoh-fuego-ironworks",0,"starter-fuego"],["sinnoh-stark-mountain",1,"starter-story"],["sinnoh-old-chateau",0,"starter-tv"],["sinnoh-solaceon-ruins",1,"starter-upper"],["sinnoh-amity-square",0,"starter-walk"],["sinnoh-maniac-tunnel",0,"starter-upper"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('final Sinnoh references preserve unavailable features and unverified maze routes',()=>{
 for(const [file,count,selected] of [["sinnoh-hallowed-tower",0,"starter-site"],["sinnoh-wayward-cave",0,"starter-b1"],["sinnoh-spring-path",0,"starter-lake"],["sinnoh-great-marsh",0,"starter-terrain"],["sinnoh-verity-lakefront",2,"starter-north"],["sinnoh-pokemon-mansion",0,"starter-garden"],["sinnoh-trophy-garden",0,"starter-encounters"],["sinnoh-sendoff-spring",0,"starter-cave"],["sinnoh-pal-park",0,"starter-site"],["sinnoh-turnback-cave",0,"starter-maze"],["sinnoh-battle-frontier",0,"starter-site"]]){
  const route=require('../routes/'+file+'.json'),id=route.id;a.equal(M.referenceKind(id,Atlas,route),count?'diagram':'section');const h=M.render(id,{selected},Atlas,route);a.equal((h.match(/data-starter-landmark=/g)||[]).length,count);a.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));if(!count){a.match(h,/data-starter-unplaced/);a.doesNotMatch(h,/data-starter-map|data-builtin-layer="landmarks"/);}const v=M.room(id,selected,Atlas,route);if(v.x===null)a.ok(!h.includes('data-starter-landmark="'+selected+'"'));
 }
});


test('every bundled area has a classified reference without claiming missing geometry',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 a.equal(routes.length,398);a.equal(new Set(routes.map(r=>r.id)).size,routes.length);
 const counts={diagram:0,section:0};
 for(const route of routes){const kind=M.referenceKind(route.id,Atlas,route);a.ok(kind==='diagram'||kind==='section',route.id);a.equal(M.available(route.id,Atlas,route),true,route.id);counts[kind]++;}
 a.deepEqual(counts,{diagram:251,section:147});
 for(const id of ['sinnoh:pal-park','sinnoh:battle-frontier','sinnoh:distortion-world','kanto:tanoby-ruins']){const route=routes.find(r=>r.id===id);a.equal(M.referenceKind(id,Atlas,route),'section');a.doesNotMatch(M.render(id,{},Atlas,route),/data-starter-map|data-builtin-layer="landmarks"/);}
 a.equal(M.referenceKind('sinnoh:unknown-fixture',Atlas,null),null);
});

test('Anville embedded overview puts actual map before controls while legacy layout is unchanged',()=>{
 const route=require('../routes/unova-anville-town.json'),id=route.id;
 const normal=M.render(id,{},null,route),compact=M.render(id,{overviewFirst:true},null,route);
 const map='data-builtin-view="anville-exterior"',controls='aria-label="Inspect Anville Town"',zoom='data-anville-viewport-controls';
 a.ok(normal.indexOf(controls)<normal.indexOf(map));a.ok(compact.indexOf(map)>=0&&compact.indexOf(map)<compact.indexOf(zoom)&&compact.indexOf(zoom)<compact.indexOf(controls));
 a.match(compact,/viewBox="0 0 339 344"/);a.match(compact,/Exact collision and entry tiles unverified/);
 a.match(M.render(id,{overviewFirst:true,selected:'interior-se'},null,route),/data-anville-interior="interior-se"/);
});

test('Embedded Anville map actions stay scoped to the current character and map root',()=>{
 const ui=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-library-ui.js'),'utf8'),route=require('../routes/unova-anville-town.json'),aAssert=a;

 const slice=(start,end)=>{const a=ui.indexOf(start),b=ui.indexOf(end,a+start.length);aAssert.ok(a>=0&&b>a);return ui.slice(a,b)};
 const context=slice('const embeddedMapPrefs=','// The controller owns saved state, active map selection and UI actions.');
 const prefsFn=slice('function builtInMapPrefs(','function mapPassageEvidence(');
 const handler=slice("document.addEventListener('click',e=>{\n const b=e.target.closest('[data-builtin-room]","// Source-listed neighbors");
 const pilot=id=>({id,focusMode:'map'}),character=()=>({ui:{mapEmbeddedAreaV5:pilot(route.id),routeLibraryV5:pilot('unova:striaton-city')},routeChecksV5:{}});
 const first=character(),second=character();let current=first,click,updates=0,saves=0,scrolls=0;
 const document={addEventListener:(kind,fn)=>{aAssert.equal(kind,'click');click=fn},querySelector:selector=>selector.startsWith('[data-map-embedded-area]')?{scrollIntoView:()=>scrolls++}:null,querySelectorAll:()=>[]};
 const env=new Function('V','prefs','rs','V5BuiltInAreaMaps','V5Atlas','document','save','rerender',"let sub='Map research';"+context+prefsFn+handler+'return {setTab:x=>sub=x};')(()=>current,()=>current.ui.routeLibraryV5,[route],M,null,document,()=>saves++,()=>updates++);
 const action=(dataset,rootId=route.id,keyScope=true)=>{const b={dataset,closest:selector=>selector==='[data-map-embedded-area]'?(rootId?{dataset:{mapEmbeddedArea:rootId}}:null):selector==='[data-anville-overview-key]'?(keyScope?b:null):b};click({target:b})};
 const view=c=>c.ui.mapEmbeddedAreaV5.builtInMapByAreaV5?.[route.id];
 action({anvilleViewport:'in'});aAssert.equal(view(first).anvilleViewport.zoom,1.5);aAssert.equal(scrolls,0);
 action({builtinRoom:'interior-se'});aAssert.equal(view(first).selected,'interior-se');aAssert.equal(scrolls,1);aAssert.deepEqual(view(first).anvilleViewport,{zoom:1,x:169.5,y:172});
 const count=updates;action({anvilleViewport:'in'});aAssert.equal(updates,count);
 action({builtinRoom:'town'});action({anvilleDestinationAction:'choose',anvilleDestinationId:'rare-candy'});aAssert.equal(view(first).destination,'rare-candy');
 action({anvilleDestinationAction:'inspect'});aAssert.equal(view(first).selected,'interior-se');aAssert.equal(scrolls,3);
 action({anvilleDestinationAction:'clear'});aAssert.equal(view(first).destination,null);
 action({builtinLayer:'landmarks'});aAssert.equal(view(first).landmarks,false);
 current=second;action({anvilleViewport:'in'});aAssert.equal(view(second).anvilleViewport.zoom,1.5);aAssert.equal(view(second).selected,undefined);aAssert.equal(view(first).selected,'interior-se');
 action({anvilleKeyView:'north-grass'});aAssert.equal(view(second).selected,'north-grass');aAssert.deepEqual(view(second).anvilleViewport,{zoom:1,x:169.5,y:172});
 action({anvilleViewport:'in'});action({anvilleViewport:'right'});const zoomed=JSON.stringify(view(second).anvilleViewport);action({builtinLayer:'landmarks'});action({anvilleKeyView:'north-grass'});aAssert.equal(JSON.stringify(view(second).anvilleViewport),zoomed);
 const keyCount=updates;action({anvilleKeyView:'interior-se'},route.id,false);action({anvilleKeyView:'town'});action({anvilleKeyView:'interior-se'},null);aAssert.equal(updates,keyCount);
 action({anvilleKeyView:'interior-se'});aAssert.equal(view(second).selected,'interior-se');aAssert.deepEqual(view(second).anvilleViewport,{zoom:1,x:169.5,y:172});action({anvilleKeyView:'station'});aAssert.equal(view(second).selected,'interior-se');
 const before=JSON.stringify(second),n=updates;action({builtinRoom:'interior-sw'},'unova:route-4');action({builtinRoom:'interior-sw'},null);env.setTab('Route library');action({builtinRoom:'interior-sw'});aAssert.equal(JSON.stringify(second),before);aAssert.equal(updates,n);
 aAssert.equal(first.ui.routeLibraryV5.id,'unova:striaton-city');aAssert.equal(second.ui.routeLibraryV5.id,'unova:striaton-city');aAssert.deepEqual(first.routeChecksV5,{});aAssert.deepEqual(second.routeChecksV5,{});aAssert.equal(updates,saves);

});

test('Embedded Anville map key matches the seven existing approximate section markers and landmark toggle',()=>{
 const route=require('../routes/unova-anville-town.json'),id=route.id;
 for(const selected of ['town','rail-yard','station','north-grass','south-edge']){
  const h=M.render(id,{overviewFirst:true,selected},null,route);
  const markers=[...h.matchAll(/data-anville-section-label="([^"]+)"/g)].map(m=>m[1]);
  const keys=[...h.matchAll(/data-anville-key="([^"]+)"/g)].map(m=>m[1]);
  a.equal(markers.length,7);a.deepEqual(keys,markers);a.match(h,/Approximate areas, not exact interaction tiles/);
 }
 for(const opts of [{overviewFirst:true,landmarks:false},{overviewFirst:true,selected:'interior-se'},{}])a.doesNotMatch(M.render(id,opts,null,route),/data-anville-overview-key/);
});

test('Anville key links the observed den approach without asserting an exact entrance',()=>{
 const route=require('../routes/unova-anville-town.json'),h=M.render(route.id,{overviewFirst:true},null,route);
 a.deepEqual([...h.matchAll(/data-anville-key-view="([^"]+)"/g)].map(m=>m[1]),['north-grass','north-grass','station','rail-yard','interior-n','interior-sw','interior-se']);
 a.match(h,/data-anville-key-view="north-grass" aria-label="Inspect Raid den area"/);a.doesNotMatch(h,/data-anville-key-view="den-area"/);
});

test('Embedded Anville puts each interior drawing before section controls, preserving legacy order',()=>{
 const route=require('../routes/unova-anville-town.json'),id=route.id;
 for(const selected of ['interior-n','interior-sw','interior-se']){
  const marker='data-anville-room-drawing="'+selected+'"',controls='aria-label="Inspect Anville Town"';
  const compact=M.render(id,{overviewFirst:true,selected},null,route),legacy=M.render(id,{selected},null,route);
  a.ok(compact.indexOf(marker)>=0&&compact.indexOf(marker)<compact.indexOf(controls));
  a.ok(legacy.indexOf(controls)>=0&&legacy.indexOf(controls)<legacy.indexOf(marker));
  a.match(compact,/Exit to exterior/);a.match(compact,/Exact trigger and collision unknown/);
 }
});

test('Explicit map-search returns clear only the current character stale embedded map',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-area-browser.js'),'utf8'),aAssert=a;
 const start=source.indexOf('window.v5ReturnMapSearch=function('),end=source.indexOf('window.v5MapAreaSearch=',start);aAssert.ok(start>=0&&end>start);
 const first={ui:{mapEmbeddedAreaV5:{id:'unova:anville-town'},atlasV5:{areaDestination:{id:'johto:route-30'}},routeLibraryV5:{id:'johto:route-30'}},routeChecksV5:{}},second={ui:{mapEmbeddedAreaV5:{id:'unova:anville-town'}}};
 let current=first,saves=0;const calls=[],focus=[],window={};
 const result={dataset:{abAction:'search-map',abValue:'johto:route-30'},focus:opts=>focus.push(['result',opts])},fallback={focus:opts=>focus.push(['query',opts])};
 const root={querySelectorAll:()=>[result],querySelector:()=>fallback};
 new Function('window','byId','V','save','go','document',source.slice(start,end))(window,new Set(['johto:route-30','unova:anville-town']),()=>current,()=>saves++,(...args)=>{aAssert.equal(current.ui.mapEmbeddedAreaV5,undefined);calls.push(args)}, {querySelector:()=>root});
 aAssert.equal(window.v5ReturnMapSearch('invalid'),false);aAssert.ok(first.ui.mapEmbeddedAreaV5);aAssert.equal(saves,0);aAssert.equal(calls.length,0);
 aAssert.equal(window.v5ReturnMapSearch('johto:route-30'),true);aAssert.equal(first.ui.mapEmbeddedAreaV5,undefined);aAssert.equal(saves,1);aAssert.deepEqual(calls,[['Settings','Map research']]);aAssert.deepEqual(focus,[['result',{preventScroll:true}]]);
 aAssert.deepEqual(first.ui.atlasV5,{areaDestination:{id:'johto:route-30'}});aAssert.deepEqual(first.ui.routeLibraryV5,{id:'johto:route-30'});aAssert.deepEqual(first.routeChecksV5,{});
 aAssert.ok(second.ui.mapEmbeddedAreaV5);aAssert.equal(window.v5ReturnMapSearch('unova:anville-town','open'),true);aAssert.equal(saves,1);aAssert.deepEqual(focus[1],['query',{preventScroll:true}]);
 current=second;aAssert.equal(window.v5ReturnMapSearch('unova:anville-town'),true);aAssert.equal(second.ui.mapEmbeddedAreaV5,undefined);aAssert.equal(saves,2);
});

test('Direct map pilot expands only to established diagrams and isolates characters and fallback navigation',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-library-ui.js'),'utf8'),aAssert=a;
 const rows=['unova-anville-town','unova-route-8','unova-celestial-tower','hoenn-mirage-tower','hoenn-mt-pyre','unova-relic-castle','unova-dragonspiral-tower'].map(id=>require('../routes/'+id+'.json'));
 const start=source.indexOf('const embeddedMapPrefs='),end=source.indexOf('// The controller owns saved state, active map selection and UI actions.',start);
 const openStart=source.indexOf('window.v5OpenEmbeddedAreaMap='),openEnd=source.indexOf("document.addEventListener('click'",openStart);
 aAssert.ok(start>=0&&end>start&&openStart>=0&&openEnd>openStart);
 const first={ui:{routeLibraryV5:{id:'unova:striaton-city'}},routeChecksV5:{}},second={ui:{}};
 let current=first,saves=0,renders=0,focus=0,scroll=0;const window={scrollTo:()=>scroll++},document={querySelector:()=>({focus:()=>focus++})};
 const env=new Function('V','prefs','rs','V5BuiltInAreaMaps','V5Atlas','window','document','save','rerender','esc','builtInMapPanel',"let sub='Map research';"+source.slice(start,end)+source.slice(openStart,openEnd)+'return {mapActionContext,setTab:x=>sub=x};')(()=>current,()=>current.ui.routeLibraryV5,rows,M,Atlas,window,document,()=>saves++,()=>renders++,String,r=>M.render(r.id,{},Atlas,r));
 for(const r of rows.filter(r=>!r.referenceOnly)){
  aAssert.equal(window.v5OpenEmbeddedAreaMap(r.id),true);aAssert.equal(current.ui.mapEmbeddedAreaV5.id,r.id);
  aAssert.ok(window.v5EmbeddedAreaMapPanel().includes('data-map-embedded-area="'+r.id+'"'));aAssert.ok(window.v5EmbeddedAreaMapPanel().includes('<svg'));
  aAssert.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:r.id}})}),current.ui.mapEmbeddedAreaV5);
  aAssert.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:'unova:striaton-city'}})}),null);
 }
 const prior=JSON.stringify(first);aAssert.equal(window.v5OpenEmbeddedAreaMap('unova:striaton-city'),false);aAssert.equal(window.v5OpenEmbeddedAreaMap('unova:route-2'),false);aAssert.equal(JSON.stringify(first),prior);
 current=second;aAssert.equal(window.v5EmbeddedAreaMapPanel(),'');aAssert.equal(window.v5OpenEmbeddedAreaMap('unova:route-8'),true);aAssert.equal(JSON.stringify(first),prior);
 env.setTab('Map');aAssert.equal(window.v5OpenEmbeddedAreaMap('unova:anville-town'),false);
 env.setTab('Route library');aAssert.equal(window.v5OpenEmbeddedAreaMap('unova:anville-town'),false);aAssert.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:'unova:route-8'}})}),null);
 aAssert.equal(first.ui.routeLibraryV5.id,'unova:striaton-city');aAssert.deepEqual(first.routeChecksV5,{});aAssert.equal(saves,renders);aAssert.equal(focus,scroll);
});


test('Catalog direct inspection covers every canonical diagram without promoting section-only references',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 const source=read('v5-route-library-ui.js'),rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const start=source.indexOf('const embeddedMapPrefs='),end=source.indexOf('// The controller owns saved state, active map selection and UI actions.',start),openStart=source.indexOf('window.v5OpenEmbeddedAreaMap='),openEnd=source.indexOf("document.addEventListener('click'",openStart);
 const first={ui:{routeLibraryV5:{id:'unova:striaton-city'},atlasV5:{zoom:125}},routeChecksV5:{}},second={ui:{}};
 let current=first,saves=0,renders=0,focus=0,scroll=0;const window={scrollTo:()=>scroll++},document={querySelector:()=>({focus:()=>focus++})};
 const env=new Function('V','prefs','rs','V5BuiltInAreaMaps','V5Atlas','window','document','save','rerender','esc','builtInMapPanel',"let sub='Map research';"+source.slice(start,end)+source.slice(openStart,openEnd)+'return {mapActionContext,setTab:x=>sub=x};')(()=>current,()=>current.ui.routeLibraryV5,rows,M,Atlas,window,document,()=>saves++,()=>renders++,String,r=>M.render(r.id,{},Atlas,r));
 const counts={diagram:0,section:0};
 for(const r of rows){
  const kind=M.referenceKind(r.id,Atlas,r),before=JSON.stringify(current);
  if(kind==='diagram'){
   a.equal(window.v5OpenEmbeddedAreaMap(r.id,true),true,r.id);const html=window.v5EmbeddedAreaMapPanel();
   a.ok(html.includes('data-map-embedded-area="'+r.id+'"'),r.id);a.match(html,/<svg/,r.id);a.match(html,/data-map-embedded-atlas/,r.id);
   a.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:r.id}})}),current.ui.mapEmbeddedAreaV5,r.id);
   a.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:'invalid:foreign'}})}),null,r.id);
  }else{
   a.equal(window.v5OpenEmbeddedAreaMap(r.id,true),false,r.id);a.equal(JSON.stringify(current),before,r.id);
  }
  counts[kind]++;
 }
 a.deepEqual(counts,{diagram:251,section:147});
 a.equal(window.v5OpenEmbeddedAreaMap('invalid:unknown',true),false);
 a.equal(window.v5OpenEmbeddedAreaMap('kanto:pallet-town'),false,'Unfiltered atlas flow remains intact');
 const prior=JSON.stringify(first);current=second;a.equal(window.v5EmbeddedAreaMapPanel(),'');a.equal(window.v5OpenEmbeddedAreaMap('kanto:pallet-town',true),true);a.equal(JSON.stringify(first),prior);
 env.setTab('Route library');a.equal(window.v5OpenEmbeddedAreaMap('kanto:pallet-town',true),false);
 a.deepEqual(first.ui.routeLibraryV5,{id:'unova:striaton-city'});a.deepEqual(first.ui.atlasV5,{zoom:125});a.deepEqual(first.routeChecksV5,{});a.equal(saves,renders);a.equal(focus,scroll);
});


test('Every directional sketch has readable source-backed selectable landmarks without adding geometry',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 let sketches=0,markers=0;
 for(const r of rows){
  const h=M.render(r.id,{},Atlas,r);if(!h.includes('data-starter-map'))continue;sketches++;
  const groups=[...h.matchAll(/<g data-starter-landmark="([^"]+)" data-starter-map-select="([^"]+)"[^>]*>(.*?)<\/g>/g)];
  a.ok(groups.length>0,r.id);const bounds=[];
  for(const [,id,select,body] of groups){
   a.equal(id,select);const point=M.room(r.id,id,Atlas,r);a.ok(Number.isFinite(point.x)&&Number.isFinite(point.y),r.id);
   const lines=[...body.matchAll(/<tspan x="([^"]+)" y="([^"]+)">([^<]*)<\/tspan>/g)];
   a.ok(lines.length>0&&lines.length<=3,r.id);a.ok(lines.every(l=>Number(l[1])===point.x),r.id);
   const rect=body.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);a.ok(rect,r.id);
   const [x,y,w,height]=rect.slice(1).map(Number);a.ok(x>=0&&y>=0&&x+w<=300&&y+height<=245,r.id);
   a.ok(lines.every(l=>Number(l[2])>=y&&Number(l[2])<=y+height),r.id);bounds.push({x,y,w,height});
   a.match(body,/<title>/);a.match(body,/<text pointer-events="none"/);markers++;
  }
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const p=bounds[i],q=bounds[j];a.ok(p.x+p.w<=q.x||q.x+q.w<=p.x||p.y+p.height<=q.y||q.y+q.height<=p.y,r.id);}
  a.doesNotMatch(M.render(r.id,{landmarks:false},Atlas,r),/data-starter-map-select/);
 }
 a.equal(sketches,242);a.equal(markers,544);
});

test('Map reference scope filters derive floor choices from exact records across the catalog',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-route-library-ui.js');
 const rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const api=require('../v5-atlas-reference-view.js').mapReferenceLayers({});
 a.match(source,/V5AtlasReferenceView\.mapReferenceLayers\(/);
 let areas=0,floorAreas=0,multi=0,records=0;
 for(const r of rows){
  const all=[...api.mapReferenceRows(r,'trainers'),...api.mapReferenceRows(r,'items')],options=api.mapReferenceFloorOptions(r,'both'),expected=new Set(all.map(x=>typeof x.floor==='string'&&x.floor.trim()?'floor:'+x.floor.trim().toLowerCase():'unknown'));
  a.deepEqual(new Set(options.map(x=>x[0])),expected,r.id);a.equal(options.length,expected.size,r.id);
  a.ok(options.every(x=>typeof x[1]==='string'&&x[1].length),r.id);a.deepEqual(api.mapReferenceFloorOptions(r,'alpha'),[],r.id);
  if(all.length)areas++;const known=options.filter(x=>x[0]!=='unknown');if(known.length)floorAreas++;if(known.length>1)multi++;records+=all.length;
 }
 a.equal(areas,335);a.equal(floorAreas,134);a.equal(multi,97);a.equal(records,4299); // Goldenrod Earth Power has a new identity; preserve the historical Sleep Talk record.
 const warehouse=rows.find(r=>r.id==='johto:goldenrod-tunnel'),warehouseItems=api.mapReferenceRows(warehouse,'items');a.equal(warehouseItems.filter(x=>x.id==='tm-earth-power-warehouse').length,1);a.equal(warehouseItems.filter(x=>x.id==='tm-sleep-talk-7').length,1);
 const ice=rows.find(r=>r.id==='unova:icirrus-city');a.deepEqual(api.mapReferenceRows(ice,'items').filter(x=>x.name==='TinyMushroom').map(x=>x.id),['tiny','tiny-east']);
 const lake=rows.find(r=>r.id==='sinnoh:lake-verity');a.equal(api.mapReferenceRows(lake,'items').find(x=>x.id==='tinymushroom-area').identityUnknown,true);
 const S=api.mapReferenceScopeMatches;
 a.equal(S('required',{classification:'Story required',progress:'Not marked complete'}),true);
 a.equal(S('complete',{classification:'Optional',progress:'Previously collected'}),true);
 a.equal(S('complete',{classification:'Optional',progress:'Alternative excluded'}),false);
 a.equal(S('review',{classification:'Requirement unknown',progress:'Marked complete'}),true);
 a.equal(S('pending',{classification:'Optional',progress:'Identity needs review'}),false);
});

test('All section-only locations open explicitly without becoming diagrams or tile maps',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-route-library-ui.js');
 const rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const start=source.indexOf('const embeddedMapPrefs='),end=source.indexOf('// The controller owns saved state, active map selection and UI actions.',start),openStart=source.indexOf('window.v5OpenEmbeddedAreaMap='),openEnd=source.indexOf("document.addEventListener('click'",openStart);
 const character={ui:{},routeChecksV5:{}},window={scrollTo(){}},document={querySelector:()=>({focus(){}})};let writes=0;
 const env=new Function('V','prefs','rs','V5BuiltInAreaMaps','V5Atlas','window','document','save','rerender','esc','builtInMapPanel',"let sub='Map research';"+source.slice(start,end)+source.slice(openStart,openEnd)+'return {mapActionContext};')(()=>character,()=>({}),rows,M,Atlas,window,document,()=>writes++,()=>{},String,r=>M.render(r.id,{},Atlas,r));
 let sections=0;
 for(const r of rows){
  const k=M.referenceKind(r.id,Atlas,r),prior=writes;
  if(k==='section'){
   a.equal(window.v5OpenEmbeddedAreaMap(r.id,true,'section'),true,r.id);a.equal(character.ui.mapEmbeddedAreaV5.referenceKind,'section');const html=window.v5EmbeddedAreaMapPanel();
   a.match(html,/Original section reference/);a.match(html,/data-map-embedded-atlas/);a.doesNotMatch(html,/data-starter-map|<svg/);
   a.equal(env.mapActionContext({closest:()=>({dataset:{mapEmbeddedArea:r.id}})}),character.ui.mapEmbeddedAreaV5);sections++;
  }else{a.equal(window.v5OpenEmbeddedAreaMap(r.id,true,'section'),false,r.id);a.equal(writes,prior);}
 }
 a.equal(sections,147);a.deepEqual(character.routeChecksV5,{});
});
test('Reviewed source panel metadata is visible from map inspection without publishing images',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-route-library-ui.js');
 const rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
 const details=(title,body)=>title+body,view=require('../v5-atlas-reference-view.js').routeEvidence({esc:String,details});
 const render=new Function('details','visualEvidence',slice('function mapSourceEvidencePanel','function builtInMapPanel')+'return mapSourceEvidencePanel;')(details,view.visualEvidence);
 let reviewed=0,panels=0;
 for(const r of rows){const html=render(r),v=r.visualMapEvidence;if(!v&&!r.layoutReferences?.length){a.equal(html,'');continue;}
  a.match(html,/Source panel observations/);a.doesNotMatch(html,/<img|data:image|<iframe/);
  if(v?.panelDetails?.length){reviewed++;panels+=v.panelDetails.length;for(const p of v.panelDetails){a.ok(html.includes(p.label),r.id);a.ok(html.includes(p.observation),r.id);}a.match(html,/not game tiles/);}
 }
 a.equal(reviewed,50);a.equal(panels,154);
});

test('Map exit references preserve every source-listed direction and access requirement without inventing links',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-route-library-ui.js'),A=require('../v5-route-tools.js');
 const rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
 const render=new Function('rs','A','esc','details',slice('let areaIndexConnectionCache;','function areaIndexRow')+slice('function mapExitReferencePanel','function mapSourceEvidencePanel')+'return mapExitReferencePanel;')(rows,A,String,(title,body)=>title+body);
 let total=0,linked=0,missing=0,areas=0;
 for(const r of rows){
  const edges=A.connections(rows).edges.filter(e=>e.from===r.id),h=render(r);
  a.equal((h.match(/data-map-exit-row/g)||[]).length,edges.length,r.id);
  a.equal((h.match(/data-map-exit-target=/g)||[]).length,edges.filter(e=>e.to||e.referenceTargetId).length,r.id);
  a.match(h,/No exact exit tiles, reverse passage, or current traversability inferred/);
  for(const e of edges){a.ok(h.includes(e.direction),r.id);a.ok(h.includes(e.status),r.id);if(e.requires===null)a.match(h,/Requirements unknown/);else if(e.requires.length)a.ok(h.includes(e.requires.join(', ')),r.id);}
  if(edges.length)areas++;total+=edges.length;linked+=edges.filter(e=>e.to).length;missing+=edges.filter(e=>!e.to).length;
 }
 a.deepEqual([areas,total,linked,missing],[397,849,827,22]);
});

test('Route library map exits inspect all resolved neighbors without changing progress or accepting unrelated targets',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-route-library-ui.js'),A=require('../v5-route-tools.js');
 const rows=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
 const start=source.indexOf("document.addEventListener('click',e=>{",source.indexOf('window.v5EmbeddedAreaMapPanel=function'));
 const end=source.indexOf("document.addEventListener('click',e=>{",start+1);
 let handler,opened,focused=0;const u={id:'',focusMode:'map'},document={addEventListener:(type,fn)=>{handler=fn},querySelector:()=>({focus(){focused++}})};
 new Function('rs','A','document','mapActionContext','openArea','sub',slice('let areaIndexConnectionCache;','function areaIndexRow')+source.slice(start,end))(rows,A,document,()=>u,(id,opts)=>{opened=[id,opts]},'Route library');
 const click=(target,attr='data-map-exit-target')=>{opened=null;handler({target:{closest:()=>({dataset:{mapExitTarget:target},hasAttribute:x=>x===attr})}});return opened};
 const graph=A.connections(rows);let n=0;
 for(const e of graph.edges){u.id=e.from;if(e.to||e.referenceTargetId){const id=e.to??e.referenceTargetId;a.deepEqual(click(id),[id,{focusMode:'map'}]);n++;}else a.equal(click('not-a-real-area'),null);}
 for(const r of rows){u.id=r.id;a.equal(click(r.id),null);a.equal(click('not-a-real-area'),null);const unrelated=rows.find(x=>x.id!==r.id&&!graph.edges.some(e=>e.from===r.id&&(e.to??e.referenceTargetId)===x.id));if(unrelated)a.equal(click(unrelated.id),null);a.equal(click(r.id,'data-map-embedded-back'),null);}
 a.equal(n,838);a.equal(focused,n);
});

test('Directional sketch viewport controls cover every positioned starter diagram and never create section geometry',()=>{
 const fs=require('node:fs'),path=require('node:path'),rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 let count=0,markers=0;
 for(const r of rows){
  const h=M.render(r.id,{},Atlas,r);
  if(!h.includes('data-starter-map aria-label')){a.doesNotMatch(h,/data-starter-viewport=/);continue;}
  count++;markers+=(h.match(/data-starter-landmark=/g)||[]).length;
  const zoom=M.starterViewport(null,'in'),z=M.render(r.id,{starterViewport:zoom},Atlas,r);
  a.match(h,/viewBox="0 0 300 245"/);a.match(z,/150% · directional sketch only/);
  a.equal((z.match(/data-starter-viewport=/g)||[]).length,7+(Number.isFinite(M.activeRoom(r.id,undefined,Atlas,r)?.x)?1:0));
  a.deepEqual([...h.matchAll(/data-starter-landmark="([^"]+)"/g)].map(x=>x[1]),[...z.matchAll(/data-starter-landmark="([^"]+)"/g)].map(x=>x[1]));
  const pan=M.starterViewport(zoom,'right');a.ok(pan.x>zoom.x);
  a.deepEqual(M.starterViewport(pan,'reset'),{zoom:1,x:150,y:122.5});
  a.equal((M.render(r.id,{starterViewport:zoom,landmarks:false},Atlas,r).match(/data-starter-landmark=/g)||[]).length,0);
 }
 a.equal(count,242);a.equal(markers,544);
 for(const zoom of [1,1.5,2,3])for(const action of ['in','out','left','right','up','down','reset']){
  const v=M.starterViewport({zoom,x:-1000,y:1000},action);
  a.ok(v.x>=150/v.zoom&&v.x<=300-150/v.zoom);a.ok(v.y>=122.5/v.zoom&&v.y<=245-122.5/v.zoom);
 }
});

test('Zoomed directional sketches show an accurate overview window without adding positions',()=>{
 const fs=require('node:fs'),path=require('node:path'),rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 let count=0,markers=0;
 for(const r of rows){
  const full=M.render(r.id,{},Atlas,r);
  a.doesNotMatch(full,/data-starter-viewport-overview/);
  if(!full.includes('data-starter-map aria-label'))continue;
  count++;
  const expected=[...full.matchAll(/data-starter-landmark="([^"]+)"[^>]*><title>[^<]*<\/title><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(m=>[m[1],Number(m[2])+Number(m[4])/2,Number(m[3])+Number(m[5])/2]);
  markers+=expected.length;
  const vp=M.starterViewport(M.starterViewport(null,'in'),'right'),z=M.render(r.id,{starterViewport:vp},Atlas,r);
  const window=z.match(/data-starter-overview-window x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);
  a.ok(window);a.deepEqual(window.slice(1).map(Number),[vp.x-150/vp.zoom,vp.y-122.5/vp.zoom,300/vp.zoom,245/vp.zoom]);
  a.deepEqual([...z.matchAll(/data-starter-overview-landmark="([^"]+)" cx="([^"]+)" cy="([^"]+)"/g)].map(m=>[m[1],Number(m[2]),Number(m[3])]),expected);
  const hidden=M.render(r.id,{starterViewport:vp,landmarks:false},Atlas,r);a.match(hidden,/data-starter-overview-window/);a.doesNotMatch(hidden,/data-starter-overview-landmark=/);
 }
 a.equal(count,242);a.equal(markers,544);
});

test('Center selected landmark keeps every positioned marker in the zoomed viewport and never locates an unknown section',()=>{
 const fs=require('node:fs'),path=require('node:path'),rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 let count=0;
 for(const r of rows){
  const full=M.render(r.id,{},Atlas,r);
  if(!full.includes('data-starter-map aria-label'))continue;
  const ids=[...full.matchAll(/data-starter-landmark="([^"]+)"/g)].map(m=>m[1]);
  for(const id of ids){
   const room=M.room(r.id,id,Atlas,r);count++;
   for(const zoom of [1.5,2,3]){
    const vp=M.starterViewportCenter({zoom,x:150,y:122.5},room);
    a.equal(vp.zoom,zoom);a.ok(Math.abs(vp.x-room.x)<=150/zoom);a.ok(Math.abs(vp.y-room.y)<=122.5/zoom);
    const html=M.render(r.id,{selected:id,starterViewport:vp},Atlas,r);
    a.match(html,/data-starter-viewport="center"/);
    a.doesNotMatch(M.render(r.id,{selected:id,starterViewport:vp,landmarks:false},Atlas,r),/data-starter-viewport="center"/);
   }
  }
 }
 a.equal(count,544);
 const vp=M.starterViewport({zoom:2,x:100,y:90});a.deepEqual(M.starterViewportCenter(vp,{x:null,y:null}),vp);
});

test('Embedded map artwork accepts only exact, current-profile local images and does not choose between floors',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8'),source=read('v5-atlas-ui.js'),nav=require('../v5-wiki-navigation.js');
 const routes=[{id:'unova:route-8',region:'Unova',name:'Route 8'},{id:'johto:route-8',region:'Johto',name:'Route 8'}],name='owner-a',state={current:name},window={},u={ui:{mapEmbeddedAreaV5:{id:routes[0].id}}};
 const start=source.indexOf('window.v5LocalAreaArtwork=function'),end=source.indexOf('let crossResult=',start);
 class LocalBlob{};let requests=0,urls=0;
 const factory=new Function('window','state','globalThis','V5WikiNavigation','V5Routes','sub','V','owner','maps','Blob','queueMicrotask','load','esc','mapImageSource',source.slice(start,end));
 const good={id:'map-a',owner:name,region:'Unova',title:'Route 8 image',floor:'1F',visualReference:{routeId:routes[0].id},blob:new LocalBlob()};
 const render=(maps,owner=name,sub='Map research')=>{factory(window,state,{V5WikiNavigation:nav},nav,routes,sub,()=>u,owner,maps,LocalBlob,fn=>fn(),()=>requests++,String,()=>{urls++;return 'blob:local-only'});return window.v5LocalAreaArtwork(routes[0].id)};
 a.match(render([good]),/data-local-area-artwork><h3>Private map image · 1F/);a.equal(urls,1);
 a.match(render([{...good,id:'other',owner:'owner-b'}]),/No exact linked local artwork/);
 a.match(render([{...good,region:'Johto'}]),/No exact linked local artwork/);
 a.match(render([{...good,visualReference:null}]),/No exact linked local artwork/);
 a.match(render([{...good,candidateEvidence:{routeId:'other'}}]),/No exact linked local artwork/);
 a.match(render([{...good,blob:null}]),/No exact linked local artwork/);
 const other={...good,id:'map-b',floor:'2F'},foreign={...good,id:'foreign',owner:'owner-b'},conflict={...good,id:'conflict',candidateEvidence:{routeId:'other'}};
 const choices=render([good,other,foreign,conflict]);a.match(choices,/2 exact linked local images/);a.match(choices,/data-local-artwork-select="map-b"/);a.doesNotMatch(choices,/data-local-area-artwork>/);a.doesNotMatch(choices,/data-local-artwork-select="foreign"/);a.equal(urls,1);
 a.equal(window.v5SelectLocalAreaArtwork(routes[0].id,'foreign'),false);a.equal(window.v5SelectLocalAreaArtwork(routes[0].id,'conflict'),false);a.equal(window.v5SelectLocalAreaArtwork(routes[1].id,'map-b'),false);
 a.equal(window.v5SelectLocalAreaArtwork(routes[0].id,'map-b'),true);
 a.match(render([good,other]),/data-local-area-artwork><h3>Private map image · 2F/);a.equal(urls,2);
 a.match(render([good,other]),/data-local-artwork-select="map-b" aria-pressed="true"/);a.equal(urls,3);
 u.ui.mapEmbeddedAreaV5.localArtworkId='missing';a.doesNotMatch(render([good,other]),/data-local-area-artwork>/);a.equal(urls,3);
 a.match(render([good],'owner-b'),/Checking private map images/);a.equal(requests,1);
 a.equal(render([good],name,'Map'),'');
 a.equal(render([good],name,'Route library'),'');
 u.ui.mapEmbeddedAreaV5.id='different';a.equal(render([good]),'');a.equal(urls,3);
});
