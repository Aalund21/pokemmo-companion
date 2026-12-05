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
 a.ok(index.indexOf('src="v5-built-in-area-maps.js"')>=0);a.ok(index.indexOf('src="v5-built-in-area-maps.js"')<index.indexOf('src="v5-route-library-ui.js"'));a.match(ui,/mode==='map'\)return focusBar\(area\)\+builtInMapPanel\(area\)/);a.match(ui,/No built-in area map available yet/);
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
 const fn=vm.runInNewContext(ui.slice(ui.indexOf('function builtInMapPrefs('),ui.indexOf('function mapReferenceLayers('))+'\nbuiltInMapPrefs;');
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

const ice='unova:icirrus-city',iceRecord=require('../routes/unova-icirrus-city.json');
test('Icirrus original gym schematic exposes observed sections, switch rotation and movement evidence without claiming tiles',()=>{
 a.equal(M.available(ice,Atlas,iceRecord),true);a.equal(M.available(ice,Atlas,{...iceRecord,id:'unova:other'}),false);
 const h=M.render(ice,{selected:'ice-2'},Atlas,iceRecord);
 a.match(h,/five observed sections/);a.match(h,/Ice section B/);a.match(h,/Observed guide rotation/);a.match(h,/Approach observed; rotation not established/);a.match(h,/Sampled movement landmarks/);a.match(h,/not a calibrated ice puzzle tile map/);
 a.match(h,/data-builtin-view="ice-2"/);a.doesNotMatch(M.render(ice,{selected:'ice-2',landmarks:false,symbols:false},Atlas,iceRecord),/Observed guide rotation/);
});

test('map reference layers isolate exact floor and do not fabricate markers',()=>{
 const route={trainers:[{id:'a',name:'Trainer A',floor:'1F'},{id:'b',name:'Trainer B',floor:'2F'},{id:'c',name:'Trainer C'}],items:[{id:'i',name:'Item',floor:'1f',location:'Listed only'}]};
 const x=M.referenceLayers(route,'1F');a.deepEqual(x.trainers.matching.map(x=>x.id),['a']);a.deepEqual(x.trainers.elsewhere.map(x=>x.id),['b']);a.deepEqual(x.trainers.unplaced.map(x=>x.id),['c']);a.equal(x.items.matching[0].positionVerified,false);a.equal(M.referenceLayers(route).trainers.matching.length,3);
});
test('Celestial Tower internal passage overview is evidence, not a walkable map',()=>{
 const route=require('../routes/unova-celestial-tower.json'),html=M.sectionOverview(route,Atlas);
 a.match(html,/1F → 2F/);a.match(html,/4F → Rooftop/);a.match(html,/not tile coordinates/);a.equal(M.available(route.id,Atlas,route),false);
});

test('active evidence frame follows the displayed floor and rejects cross-area selections',()=>{
 a.equal(M.activeRoom(relic,undefined,Atlas).floor,'1F');
 a.equal(M.activeRoom(relic,'rc-c-b1-revive',Atlas).floor,'B1F');
 a.equal(M.activeRoom(relic,'leaders',Atlas).floor,'1F');
 a.equal(M.activeRoom(tower,undefined,Atlas,record).floor,'3F');
 a.equal(M.activeRoom(id,undefined).id,'entry');
 a.equal(M.activeRoom('unova:route-2','entry'),null);
});

test('Dragonspiral same-frame geometry preserves four separate surfaces and never joins different frames',()=>{
 const groups=M.towerFrameGroups(tower,Atlas,record);a.equal(groups.length,2);a.equal(groups[0].seconds,24);a.equal(groups[0].surfaces.length,4);a.equal(groups[1].seconds,36);a.equal(groups[1].surfaces.length,1);
 const h=M.render(tower,{selected:'3f-upper-central-strip'},Atlas,record);
 a.match(h,/Same-frame platform layout/);a.equal((h.match(/data-frame-surface=/g)||[]).length,4);a.doesNotMatch(h,/data-frame-surface="3f-shiny-platform"/);a.match(h,/Blank space is unreviewed/);
 a.doesNotMatch(M.render(tower,{selected:'3f-shiny-platform'},Atlas,record),/data-tower-frame-overview/);
});
test('calibration queue ranks observed local item surface and field-move passages before general passages',()=>{
 const rows=M.calibrationQueue([record,iceRecord],Atlas);
 a.equal(rows[0].kind,'Local surface');a.match(rows[0].label,/Shiny Stone/);a.ok(rows.some(x=>x.priority===2&&x.kind==='Passage'));a.ok(rows.some(x=>x.kind==='Puzzle state'));a.ok(rows.every(x=>x.verified===false));a.ok(rows.every((x,i)=>i===0||rows[i-1].priority<=x.priority));
});

test('Relic entrance shows both separate patches in original frame context; B4F fit remains diagnostic',()=>{
 const h=M.render(relic,{selected:'rc-c-1f-fossil'},Atlas);a.match(h,/Shared source-frame context/);a.equal((h.match(/data-relic-patch-outline=/g)||[]).length,2);a.match(h,/rc-c-1f-west-ground/);a.match(h,/rc-c-1f-east-ground/);a.doesNotMatch(h,/data-relic-overlap/);
 const b=M.render(relic,{selected:'rc-b4-landing'},Atlas);a.match(b,/B4F candidate overlap/);a.match(b,/0 independent checks/);a.match(b,/Do not use for navigation/);a.doesNotMatch(b,/data-relic-patch-overview/);
 const q=M.calibrationQueue([{id:relic,name:'Relic Castle',region:'Unova'}],Atlas);a.equal(q.filter(x=>x.kind==='Local surface').length,Atlas.recordedGroundGeometry(relic).length);a.equal(q.filter(x=>x.kind==='Passage').length,Atlas.groundPassageWindows(relic).length);a.ok(q.every(x=>x.verified===false));
});

test('B1F motion diagnostics keep all nine hypotheses unselected until explicitly inspected',()=>{
 const h=M.render(relic,{selected:'rc-b1-platform'},Atlas);a.match(h,/nine unverified hypotheses/);a.equal((h.match(/data-relic-lattice="[1-3]:[1-3]"/g)||[]).length,9);a.doesNotMatch(h,/data-relic-lattice-preview/);
 const selected=M.render(relic,{selected:'rc-b1-platform',hypothesis:'2:1'},Atlas);a.match(selected,/data-relic-lattice-preview="2:1"/);a.match(selected,/not a measured error bound/);a.match(selected,/data-relic-motion open/);
 a.doesNotMatch(M.render(relic,{selected:'rc-b1-platform',hypothesis:'invalid'},Atlas),/data-relic-lattice-preview/);
 a.doesNotMatch(M.render(relic,{selected:'rc-c-b1-revive',hypothesis:'2:1'},Atlas),/data-relic-motion/);
 a.doesNotMatch(M.render(relic,{selected:'rc-b1-platform',landmarks:false,hypothesis:'2:1'},Atlas),/data-relic-motion/);
});

test('Relic recording corroborates exact item and floor without claiming current completion or coordinates',()=>{
 const route=require('../routes/unova-relic-castle.json'),rows=M.itemEvidence(route,Atlas);
 a.equal(rows.filter(x=>x.observedAcquisition).length,4);
 a.equal(rows.find(x=>x.id==='revive-4').observedAcquisition,true);
 a.ok(!rows.some(x=>x.id==='revive-8'));
 a.equal(rows.find(x=>x.id==='cover-fossil-1').observedAcquisition,false);
 a.equal(rows.find(x=>x.id==='plume-fossil-2').observedAcquisition,true);
 a.ok(rows.every(x=>!x.positionVerified&&!x.profileCompleted));
 a.deepEqual(M.itemEvidence({...route,id:'unova:other'},Atlas),[]);
 const h=M.sectionOverview(route,Atlas);
 a.match(h,/1F → B1F/);a.match(h,/Observed sand-trap descent/);a.match(h,/reverse movement remain unverified/);
});

test('Route 8 adds three exact-area winter views with historical marks and no shared tile origin',()=>{
 const route=require('../routes/unova-route-8.json'),id8=route.id;
 a.equal(M.available(id8,Atlas,route),true);a.equal(M.available(id8,Atlas,{...route,id:'unova:route-9'}),false);
 a.equal(M.activeRoom(id8,undefined,Atlas,route).id,'r8-sign');
 const h=M.render(id8,{selected:'r8-pond'},Atlas,route);a.match(h,/data-builtin-view="r8-pond"/);a.match(h,/no shared tile origin/);a.match(h,/exact identity unconfirmed/);a.doesNotMatch(h,/<img|blob:|https?:/);
 const gate=M.render(id8,{selected:'r8-gate'},Atlas,route);a.match(gate,/Bianca confirmed by following battle/);a.match(gate,/post-battle traversal not observed/);
 a.doesNotMatch(M.render(id8,{selected:'r8-gate',landmarks:false},Atlas,route),/historical\)|Green-clothed figure/);
 a.equal(M.calibrationQueue([route],Atlas).filter(x=>x.kind==='Local surface').length,3);
});
