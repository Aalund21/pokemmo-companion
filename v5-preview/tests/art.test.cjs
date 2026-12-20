const test=require('node:test');const A=require('../v5-art.js');
function tests(A){const ok=x=>{if(!x)throw Error('Assertion failed')},bad=f=>{let b=false;try{f()}catch{b=true}ok(b)},p={id:42,forms:[{form_id:0}]},k=['sprites/monstericons/42-0.png','sprites/monstericons/42-0-s.png','sprites/battlesprites/42-front-s-f.png','sprites/monstericons/420-0.png','sprites/itemicons/42.png'];ok(A.itemPath({icon_id:-1})==='sprites/itemicons/-1.png');ok(A.itemPath({icon_id:null})===null);ok(A.speciesPaths(k,42).length===3);ok(A.mapping(p,0,'shiny',k[1],k).path===k[1]);bad(()=>A.mapping(p,1,'shiny',k[1],k));bad(()=>A.mapping(p,0,'normal',k[3],k));bad(()=>A.mapping(p,0,'normal',k[0],[]));ok(A.key(42,0,'normal')!==A.key(42,0,'shiny'));return 8}
test('item icon IDs and explicit species form associations',()=>tests(A));

test('indexed artwork includes bare numeric filenames without assigning forms',()=>{const a=require('node:assert/strict'),paths=['sprites/monstericons/42.png','sprites/battlesprites/42-front-s.png','sprites/monstericons/420-0.png','sprites/itemicons/9.png'];a.equal(A.index(paths).get(42).length,2);const r=A.coverage([{id:42,name:'Test'},{id:43,name:'Missing'}],[{id:1,icon_id:9},{id:2,icon_id:10}],paths);a.deepEqual(r.species.map(x=>x.candidates),[2,0]);a.deepEqual(r.items.map(x=>x.available),[true,false]);a.equal(A.mapping({id:42,forms:[{form_id:0}]},0,'normal',paths[0],paths).path,paths[0])});

test('recording candidates retain reviewed artwork evidence and reject stale form or key',()=>{
 const a=require('node:assert/strict'),p={id:42,name:'Test',forms:[{form_id:0}]},paths=['sprites/monstericons/42.png','sprites/monstericons/42-0-s.png'];
 const m=A.mapping(p,0,'normal',paths[0],paths),args={kind:'catalog-pokemon',query:'Test',species:[p],paths};
 const run=artLinks=>A.recordingCandidates({...args,artLinks});
 const byPath=rows=>Object.fromEntries(rows.map(x=>[x.path,x.evidence]));
 a.equal(run({[A.key(42,0,'normal')]:m}).length,2);
 a.equal(byPath(run({[A.key(42,0,'normal')]:m}))[paths[0]],'Reviewed form artwork');
 a.equal(byPath(run({[A.key(42,0,'normal')]:m}))[paths[1]],'Filename species candidate; variant unconfirmed');
 for(const links of [{wrong:m},{[A.key(42,9,'normal')]:{...m,form:9}},{[A.key(42,0,'other')]:{...m,variant:'other'}}]){
  a.equal(byPath(run(links))[paths[0]],'Filename species candidate; variant unconfirmed');
 }
 a.equal(A.recordingCandidates({...args,paths:[paths[1]],artLinks:{[A.key(42,0,'normal')]:m}}).length,1);
});
test('NPC sprite candidates require matching area, trainer, evidence and available file',()=>{
 const a=require('node:assert/strict'),t={id:'trainer',name:'Trainer'},route={id:'area',trainers:[t]},path='sprites/trainersprites/42.png',paths=[path],k=JSON.stringify([route.id,t.id]);
 const m=A.npcSpriteLink(route,t,path,paths,'Observed appearance',true),args={kind:'npc',route,paths};
 const run=link=>A.recordingCandidates({...args,npcLinks:{[k]:link}});
 a.equal(run(m).length,1);
 for(const link of [{...m,routeId:'other'},{...m,trainerId:'other'},{...m,evidence:''},{...m,verification:'unconfirmed'},{...m,path:'sprites/trainersprites/99.png'}])a.equal(run(link).length,0);
 a.equal(A.recordingCandidates({...args,paths:[],npcLinks:{[k]:m}}).length,0);
});

test('display associations require exact form, appearance and species file identity',()=>{
 const a=require('node:assert/strict'),p={id:42,forms:[{form_id:0},{form_id:1}]},path='sprites/monstericons/42.png',k=A.key(42,0,'normal'),m=A.mapping(p,0,'normal',path,[path]);
 a.equal(A.reviewedSpeciesPath(p,0,'normal',{[k]:m}),path);
 for(const change of [{speciesId:420},{form:1},{variant:'shiny'},{path:'sprites/monstericons/420.png'},{path:'sprites/itemicons/42.png'},{verification:'unknown'}])a.equal(A.reviewedSpeciesPath(p,0,'normal',{[k]:{...m,...change}}),null);
 a.equal(A.reviewedSpeciesPath(p,1,'normal',{[k]:m}),null);
 a.equal(A.reviewedSpeciesPath(p,0,'shiny',{[k]:m}),null);
 a.equal(A.reviewedSpeciesPath({...p,forms:[]},0,'normal',{[k]:m}),null);
});
test('display NPC associations reject copied, duplicated or malformed identity',()=>{
 const a=require('node:assert/strict'),t={id:'t'},r={id:'r',trainers:[t]},path='sprites/trainersprites/42.png',k=JSON.stringify(['r','t']),m=A.npcSpriteLink(r,t,path,[path],'Observed',true);
 a.equal(A.reviewedNpcPath(r,t,{[k]:m}),path);
 for(const change of [{routeId:'other'},{trainerId:'other'},{evidence:' '},{path:'sprites/itemicons/42.png'}])a.equal(A.reviewedNpcPath(r,t,{[k]:{...m,...change}}),null);
 a.equal(A.reviewedNpcPath({...r,trainers:[t,t]},t,{[k]:m}),null);
});

test('automatic preview is species-only, unique, and never selects battle or wrong species art',()=>{
 const a=require('node:assert/strict'),one='sprites/monstericons/42.png',two='sprites/monstericons/42-0-s.png',battle='sprites/battlesprites/42-front.png',other='sprites/monstericons/420.png';
 const run=paths=>A.speciesIconPreview(42,A.index(paths));
 a.deepEqual(run([one,one,battle,other]),{status:'candidate',count:1,path:one});
 a.deepEqual(run([one,two,battle]),{status:'ambiguous',count:2,path:null});
 a.deepEqual(run([battle,other]),{status:'none',count:0,path:null});
 a.deepEqual(A.speciesIconPreview(42,new Map([[42,[other,'sprites/monstericons/../42.png']]])),{status:'none',count:0,path:null});
 a.deepEqual(A.speciesIconPreview(null,A.index([one])),{status:'none',count:0,path:null});
});

test('form coverage separates normal, shiny, missing files, invalid links and missing metadata',()=>{
 const a=require('node:assert/strict'),p={id:42,name:'Test',forms:[{form_id:0},{form_id:1},{form_id:1}]},icon='sprites/monstericons/42.png',battle='sprites/battlesprites/42-front.png';
 const m=A.mapping(p,0,'normal',icon,[icon]),s=A.mapping(p,0,'shiny',battle,[battle]);
 const links={[A.key(42,0,'normal')]:m,[A.key(42,0,'shiny')]:s,[A.key(42,1,'normal')]:{...m,form:9}};
 const q=A.formCoverage([p,{id:43,name:'No files',forms:[{form_id:0}]},{id:44,name:'Unknown forms'}],[icon,icon],links);
 a.deepEqual(q.counts,{reviewed:1,'missing-file':1,'invalid-link':1,'needs-review':1,'no-candidates':2});
 a.equal(q.rows.length,6);a.equal(q.rows[0].iconCandidates,1);a.equal(q.rows[0].battleCandidates,0);
 a.deepEqual(q.missingMetadata,[{id:44,name:'Unknown forms'}]);
 a.equal(JSON.stringify(q).includes('sprites/'),false);
});
test('filename candidates never count as reviewed normal or shiny artwork',()=>{
 const a=require('node:assert/strict'),q=A.formCoverage([{id:7,name:'Test',forms:[{form_id:0}]}],['sprites/monstericons/7-0.png','sprites/battlesprites/7-front-s.png']);
 a.equal(q.counts.reviewed,0);a.equal(q.counts['needs-review'],2);a.equal(q.rows[1].battleCandidates,1);
});

test('reviewed frame selection rejects stale grids, empty cells, and invalid indexes',()=>{
 const a=require('node:assert/strict'),path='sprites/overworldsprites/2/35-down.png',layout=A.sheetLayout(path,[path],8,4,2,1,true),pixels=new Uint8Array(8*4*4);
 pixels[(1*8+5)*4+3]=255;pixels[(2*8+6)*4+3]=255;
 a.deepEqual(A.displayFrame(path,8,4,pixels,layout,1),{x:5,y:1,w:2,h:2});
 for(const l of [{...layout,confirmed:false},{...layout,path:'different'},{...layout,width:9},{...layout,columns:3}])a.throws(()=>A.displayFrame(path,8,4,pixels,l,1));
 for(const i of [-1,0,2,1.5])a.throws(()=>A.displayFrame(path,8,4,pixels,layout,i));
});
test('frame display keeps original aspect ratio inside compact and large artwork limits',()=>{
 const a=require('node:assert/strict');
 a.deepEqual(A.fitFrame(20,40,42),{width:21,height:42});
 a.deepEqual(A.fitFrame(64,32,144),{width:144,height:72});
 a.deepEqual(A.fitFrame(1,400,42),{width:1,height:42});
 a.throws(()=>A.fitFrame(0,20,42));a.throws(()=>A.fitFrame(20,20,513));
});

test('sprite animation uses explicitly ordered nonempty cells with stable full-cell geometry',()=>{
 const a=require('node:assert/strict'),path='sprites/battlesprites/42-front.png',layout=A.sheetLayout(path,[path],12,4,3,1,true),pixels=new Uint8Array(12*4*4);
 pixels[(1*12+1)*4+3]=255;pixels[(2*12+9)*4+3]=255;
 const input=A.animationInput('3, 1, 3',250),plan=A.animationPlan(path,12,4,pixels,layout,input);
 a.deepEqual(input.frames,[2,0,2]);a.deepEqual(plan.frames.map(x=>x.x),[8,0,8]);a.equal(plan.width,4);a.equal(plan.height,4);a.equal(plan.intervalMs,250);
 for(const bad of [{...input,frames:[0,1]},{...input,frames:[0,3]},{...input,frames:[0,0]},{...input,confirmed:false},{...input,intervalMs:50},{...input,intervalMs:1001}])a.throws(()=>A.animationPlan(path,12,4,pixels,layout,bad));
 a.throws(()=>A.animationPlan(path,12,4,pixels,{...layout,confirmed:false},input));
 for(const s of ['1','1,1','0,2','1,,3','1.5,2','65,1'])a.throws(()=>A.animationInput(s,250));
});

test('workshop item artwork uses a unique exported item ID, not a name or assumed icon ID',()=>{
 const a=require('node:assert/strict'),items=[{id:5,name:'Berry',icon_id:9},{id:6,name:'Berry',icon_id:10}];
 a.equal(A.exactItemIcon(5,items),'sprites/itemicons/9.png');a.equal(A.exactItemIcon(9,items),null);
 a.equal(A.exactItemIcon('5',items),null);a.equal(A.exactItemIcon(5,[...items,{...items[0]}]),null);
});
test('owned Pokémon artwork does not silently substitute a normal form or secret shiny variant',()=>{
 const a=require('node:assert/strict'),p={id:42,forms:[{form_id:0},{form_id:1}]},normal='sprites/monstericons/42-0.png',shiny='sprites/monstericons/42-1-s.png',links={[A.key(42,0,'normal')]:A.mapping(p,0,'normal',normal,[normal]),[A.key(42,1,'shiny')]:A.mapping(p,1,'shiny',shiny,[shiny])};
 a.equal(A.ownedArtwork(p,{species_id:42,form_id:1,appearance:'shiny'},links),shiny);
 for(const record of [{species_id:42,form_id:0,appearance:'shiny'},{species_id:42,form_id:1,appearance:'secret'},{species_id:42,appearance:'normal'},{species_id:43,form_id:0,appearance:'normal'}])a.equal(A.ownedArtwork(p,record,links),null);
});

test('named reference artwork requires a unique exact species and never interprets encounter labels',()=>{
 const a=require('node:assert/strict'),p={id:25,name:'Pikachu'},rows=[p,{id:26,name:'Raichu'}];
 a.equal(A.speciesReference(' pikachu ',rows),p);
 for(const name of ['Pika','Alpha Pikachu','Pikachu / Raichu',''])a.equal(A.speciesReference(name,rows),null);
 a.equal(A.speciesReference('Pikachu',[...rows,{id:99,name:'Pikachu'}]),null);
 a.equal(A.speciesReference('Pikachu',[...rows,{id:25,name:'Other'}]),null);
});
test('imported appearance flags preserve unknown and secret shiny without normal fallback',()=>{
 const a=require('node:assert/strict');
 a.equal(A.observedAppearance({shiny:false}),'normal');a.equal(A.observedAppearance({shiny:true}),'shiny');a.equal(A.observedAppearance({shiny:true,secret_shiny:true}),'secret');a.equal(A.observedAppearance({}),null);
});

test('untyped market quote artwork refuses cross-category collisions and ambiguous names',()=>{
 const a=require('node:assert/strict'),sp=[{id:25,name:'Pikachu'}],items=[{id:3,name:'Potion',icon_id:8}];
 a.deepEqual(A.quoteArtwork(' Potion ',sp,items),{kind:'item',path:'sprites/itemicons/8.png'});
 a.deepEqual(A.quoteArtwork('Pikachu',sp,items),{kind:'species',id:25});
 a.equal(A.quoteArtwork('Pikachu',sp,[...items,{id:4,name:'Pikachu'}]),null);
 a.equal(A.quoteArtwork('Potion',sp,[...items,{id:4,name:'Potion'}]),null);
 a.equal(A.quoteArtwork('Pikachu 31/31',sp,items),null);
});
test('inventory held artwork refuses conflicting IDs and names',()=>{
 const a=require('node:assert/strict'),items=[{id:3,name:'Potion',icon_id:8},{id:4,name:'Berry',icon_id:9}];
 a.equal(A.heldArtwork({held_item_id:3,held_item_name:'Potion'},items),'sprites/itemicons/8.png');
 a.equal(A.heldArtwork({held_item_name:'Berry'},items),'sprites/itemicons/9.png');
 a.equal(A.heldArtwork({held_item_id:3,held_item_name:'Berry'},items),null);
 a.equal(A.heldArtwork({held_item_id:99,held_item_name:'Berry'},items),null);
 a.equal(A.heldArtwork({},items),null);
 a.equal(A.heldArtwork({held_item_id:3,held_item_name:'Other'},[...items,{id:5,name:'Other',icon_id:8}]),null);
});

test('artwork review shortcut requires exact unique species, form and appearance',()=>{
 const a=require('node:assert/strict'),p={id:42,forms:[{form_id:0},{form_id:1}]};
 a.deepEqual(A.reviewTarget([p],42,1,'shiny'),{id:42,form:1,variant:'shiny'});
 for(const args of [[42,2,'shiny'],[42,1,'secret'],[43,1,'normal'],['42',1,'normal']])a.equal(A.reviewTarget([p],...args),null);
 a.equal(A.reviewTarget([p,p],42,1,'shiny'),null);a.equal(A.reviewTarget([{...p,forms:[{form_id:1},{form_id:1}]}],42,1,'shiny'),null);
});
test('league trainer artwork requires canonical area and exact trainer ID',()=>{
 const a=require('node:assert/strict'),t={id:'one',name:'Leader'},r={id:'area',trainers:[t]},other={id:'other',trainers:[{id:'two',name:'Leader'}]};
 a.deepEqual(A.trainerReference([r,other],'area','one'),{route:r,trainer:t});
 a.equal(A.trainerReference([r,other],'other','one'),null);a.equal(A.trainerReference([r,r],'area','one'),null);a.equal(A.trainerReference([{...r,trainers:[t,t]}],'area','one'),null);
});

test('artwork candidate pages deduplicate, filter exact species ID and retain unverified suffixes',()=>{
 const a=require('node:assert/strict'),paths=['sprites/monstericons/25-1.png','sprites/monstericons/25-1.png','sprites/battlesprites/25-s.png','sprites/monstericons/250.png','sprites/monstericons/25.png'];
 const page=A.candidatePage(paths,25,{kind:'icon',size:1,page:99});a.equal(page.total,2);a.equal(page.page,1);a.equal(page.paths.length,1);
 a.deepEqual(A.candidatePage(paths,25,{kind:'battle'}).paths,['sprites/battlesprites/25-s.png']);
 a.throws(()=>A.candidatePage(paths,25,{size:25}));
});
test('bulk artwork mappings are atomic, manually reviewed, non-overwriting and reject reused paths',()=>{
 const a=require('node:assert/strict'),species=[{id:25,forms:[{form_id:0},{form_id:1}]}],paths=['sprites/monstericons/25-0.png','sprites/battlesprites/25-s.png'],base={},one={id:25,form:0,variant:'normal',path:paths[0],confirmed:true,previewed:true},two={...one,variant:'shiny',path:paths[1]};
 const next=A.batchMappings(species,paths,base,[one,two]);a.equal(Object.keys(next).length,2);a.equal(Object.keys(base).length,0);
 for(const choices of [[one,{...two,path:one.path}],[one,{...two,confirmed:false}],[one,{...two,previewed:false}],[one,one],[one,{...two,path:'missing'}]])a.throws(()=>A.batchMappings(species,paths,base,choices));
 a.throws(()=>A.batchMappings(species,paths,next,[one]));a.equal(Object.keys(base).length,0);
});

test('resource audit distinguishes missing sprite classes, shared paths and stale reviews',()=>{
 const a=require('node:assert/strict'),p={id:25,name:'Pikachu',forms:[{form_id:0}]},path='sprites/monstericons/25.png',l=A.mapping(p,0,'normal',path,[path]),r=A.resourceAudit([p],[{id:4,name:'Potion',icon_id:8}],[path,path],{one:l,two:{...l,variant:'shiny',needsReview:true}}, {}, {});
 a.equal(r.categories.monstericons,1);a.equal(r.missingIcons.length,0);a.equal(r.missingBattleSprites.length,1);a.equal(r.missingItemIcons.length,1);a.equal(r.sharedPaths.length,1);a.equal(r.needsReview.length,1);
});
test('replacement invalidates reviewed species, trainer and sheet associations across profiles, not unrelated paths',()=>{
 const a=require('node:assert/strict'),p={id:25,forms:[{form_id:0}]},path='sprites/monstericons/25.png',l=A.mapping(p,0,'normal',path,[path]),t={id:'t'},r={id:'r',trainers:[t]},npcPath='sprites/trainersprites/1.png',n=A.npcSpriteLink(r,t,npcPath,[npcPath],'observed',true),grid=A.sheetLayout(path,[path],4,4,1,1,true),other={path:'sprites/itemicons/3.png'},profiles={a:{v4:{artLinksV5:{[A.key(25,0,'normal')]:l},drafts:{spriteSheetLayoutsV5:{[path]:grid}}}},b:{v4:{drafts:{npcSpriteLinksV5:{[JSON.stringify(['r','t'])]:n,other}}}}};
 a.equal(A.invalidateArtworkReviews(profiles,[path,npcPath]),3);a.equal(A.invalidateArtworkReviews(profiles,[path]),0);a.equal(A.reviewedSpeciesPath(p,0,'normal',profiles.a.v4.artLinksV5),null);a.equal(A.reviewedNpcPath(r,t,profiles.b.v4.drafts.npcSpriteLinksV5),null);a.throws(()=>A.reviewedSheetCells(path,4,4,grid));a.equal(other.needsReview,undefined);
});

test('duplicate scan is category scoped, deduplicated and capped',()=>{
 const a=require('node:assert/strict'),paths=['sprites/itemicons/1.png','sprites/itemicons/1.png','sprites/itemicons/2.png','sprites/monstericons/1.png','dump_a.xml'];
 a.deepEqual(A.duplicateScanScope(paths,{kind:'itemicons',size:1,page:9}).paths,['sprites/itemicons/2.png']);a.equal(A.duplicateScanScope(paths).total,3);a.throws(()=>A.duplicateScanScope(paths,{size:201}));
});
test('duplicate pixel comparison ignores hidden RGB but retains dimensions and visible alpha',()=>{
 const a=require('node:assert/strict'),x=new Uint8Array([1,2,3,0,4,5,6,255]),y=new Uint8Array([7,8,9,0,4,5,6,255]);
 a.deepEqual([...A.canonicalPixels(x,2,1)],[...A.canonicalPixels(y,2,1)]);
 a.equal(JSON.stringify([...A.canonicalPixels(x,2,1)])===JSON.stringify([...A.canonicalPixels(y,1,2)]),false);a.throws(()=>A.canonicalPixels(new Uint8Array(4),1,1));
 const d='a'.repeat(64);a.deepEqual(A.duplicateGroups([{path:'b',digest:d},{path:'a',digest:d},{path:'a',digest:d},{path:'c',digest:'bad'}]),[['a','b']]);
});

test('duplicate scan batch spans page boundaries with bounded consecutive pages',()=>{
 const a=require('node:assert/strict'),paths=Array.from({length:230},(_,i)=>'sprites/itemicons/'+String(i).padStart(3,'0')+'.png');
 const batch=A.duplicateScanBatch(paths,{page:1,pages:2});a.equal(batch.paths.length,130);a.equal(batch.endPage,2);a.equal(batch.paths[0],paths[100]);a.throws(()=>A.duplicateScanBatch(paths,{pages:11}));
});
test('visual suggestions compare alpha silhouettes and colors, including horizontal mirror',()=>{
 const a=require('node:assert/strict'),one=new Uint8Array(24*24*4),two=new Uint8Array(one.length),other=new Uint8Array(one.length);
 for(let y=3;y<18;y++)for(let x=3;x<9;x++){one.set([200,50,10,255],(y*24+x)*4);two.set([200,50,10,255],(y*24+23-x)*4);other.set([0,250,255,255],(y*24+x)*4)}
 a.equal(A.similarityDistance(one,two),null);a.equal(A.similarityDistance(one,two,true),0);
 a.deepEqual(A.similarArtwork({path:'one',pixels:one},[{path:'two',pixels:two},{path:'other',pixels:other}]),[{path:'two',distance:0,orientation:'horizontal mirror'}]);
 a.equal(A.similarityDistance(one,new Uint8Array(one.length)),null);
});

test('frame comparison respects reviewed layout, excludes empty cells and retains exact indices',()=>{
 const a=require('node:assert/strict'),path='sprites/overworldsprites/1.png',layout=A.sheetLayout(path,[path],12,4,3,1,true),px=new Uint8Array(12*4*4);px[3]=255;px[35]=255;
 a.deepEqual(A.comparisonFrames(path,12,4,px,layout,true).map(x=>x.frameIndex),[0,2]);
 a.deepEqual(A.comparisonFrames(path,12,4,px,null,true).map(x=>x.frameIndex),[null]);
 a.throws(()=>A.comparisonFrames(path,12,4,px,{...layout,needsReview:true},true));
});
test('frame similarity distinguishes different frames in one file and excludes exact seed identity',()=>{
 const a=require('node:assert/strict'),pixels=new Uint8Array(24*24*4);for(let y=4;y<20;y++)for(let x=4;x<12;x++)pixels.set([220,20,80,255],(y*24+x)*4);
 const seed={path:'a',frameIndex:0,pixels},rows=[seed,{...seed,frameIndex:1},{...seed,frameIndex:2},{...seed,frameIndex:1},{...seed,path:'b',frameIndex:null}];
 a.deepEqual(A.similarFrames(seed,rows).map(x=>[x.path,x.frameIndex]),[['a',1],['a',2],['b',null]]);
 a.throws(()=>A.similarFrames(seed,Array(201).fill(seed)));
});

test('preindexed candidate paging matches archive lookup and rejects ambiguous form review',()=>{
 const a=require('node:assert/strict'),paths=['sprites/monstericons/42.png','sprites/battlesprites/42-front.png','sprites/monstericons/420.png'],idx=A.index(paths),p={id:42,forms:[{form_id:0}]};
 a.deepEqual(A.indexedCandidatePage(idx,42,{kind:'icon'}),A.candidatePage(paths,42,{kind:'icon'}));
 const link=A.mapping(p,0,'normal',paths[0],paths),duplicate={...p,forms:[{form_id:0},{form_id:0}]};
 a.throws(()=>A.mapping(duplicate,0,'normal',paths[0],paths));a.equal(A.reviewedSpeciesPath(duplicate,0,'normal',{[A.key(42,0,'normal')]:link}),null);
});

test('roster artwork distinguishes unknown appearance references and never substitutes secret shiny artwork',()=>{
 const a=require('node:assert/strict'),species={id:42,forms:[{form_id:0}]},normal='sprites/monstericons/42.png',shiny='sprites/monstericons/42-s.png',paths=[normal,shiny],links={[A.key(42,0,'normal')]:A.mapping(species,0,'normal',normal,paths),[A.key(42,0,'shiny')]:A.mapping(species,0,'shiny',shiny,paths)};
 a.deepEqual(A.rosterArtwork(species,{},links),{path:normal,status:'reference'});
 a.deepEqual(A.rosterArtwork(species,{shiny:true},links),{path:shiny,status:'reviewed'});
 a.deepEqual(A.rosterArtwork(species,{secret_shiny:true,shiny:true},links),{path:null,status:'secret'});
 a.equal(A.rosterArtwork({...species,forms:[{form_id:0},{form_id:1}]},{},links).status,'unknown-form');
});

test('Local NPC picker filters exact sprite classes, deduplicates and bounds pages',()=>{
 const a=require('node:assert/strict'),trainer=Array.from({length:53},(_,i)=>'sprites/trainersprites/'+(100+i)+'.png'),overworld=['sprites/overworldsprites/987.png','sprites/overworldsprites/987-2.png'],paths=[...trainer,...overworld,trainer[0],'sprites/monstericons/987.png','sprites/trainersprites/../987.png','https://example.invalid/sprites/trainersprites/987.png',null];
 const seen=[];
 for(let page=0;page<3;page++){
  const r=A.npcSpriteSearch(paths,{kind:'trainer',page});a.equal(r.total,53);a.equal(r.pages,3);a.equal(r.page,page);a.equal(r.paths.length,page===2?5:24);seen.push(...r.paths);
 }
 a.deepEqual(seen,trainer);a.equal(A.npcSpriteSearch(paths,{kind:'trainer',page:999}).page,2);
 a.deepEqual(A.npcSpriteSearch(paths,{kind:'overworld',query:'987.PNG'}).paths,[overworld[0]]);
 a.equal(A.npcSpriteSearch(paths,{query:'not found'}).total,0);
 a.equal(A.npcSpriteSearch(paths,{query:'not found'}).pages,1);
 a.equal(A.npcSpriteSearch(paths).total,55);
 for(const opts of [{page:-1},{page:1.5},{pageSize:0},{pageSize:49},{kind:'monster'},{query:'x'.repeat(201)}])a.throws(()=>A.npcSpriteSearch(paths,opts));
});

test('indexed artwork catalog matches exact identity and rejects duplicate ids, names and mixed catalogs',()=>{
 const a=require('node:assert/strict'),sp=[{id:1,name:'Bulbasaur'},{id:2,name:'Ivysaur'}],it=[{id:7,name:'Potion',icon_id:3},{id:8,name:'Revive',icon_id:4}],i=A.artworkCatalog(sp,it);
 a.equal(i.speciesById(1),sp[0]);a.equal(i.namedSpecies(' BULBASAUR '),sp[0]);a.equal(i.namedSpecies('Bulba'),null);
 a.equal(i.itemById(7),it[0]);a.equal(i.held({held_item_id:7,held_item_name:'Potion'}),A.heldArtwork({held_item_id:7,held_item_name:'Potion'},it));a.equal(i.held({held_item_id:7,held_item_name:'Revive'}),null);
 a.deepEqual(i.quote('Potion'),A.quoteArtwork('Potion',sp,it));a.deepEqual(i.quote('Ivysaur'),{kind:'species',id:2});
 const duplicate=A.artworkCatalog([...sp,{id:1,name:'Other'}],[...it,{id:9,name:'Potion',icon_id:5},{id:10,name:'Ivysaur',icon_id:6}]);
 a.equal(duplicate.speciesById(1),null);a.equal(duplicate.namedSpecies('Bulbasaur'),null);a.equal(duplicate.namedItem('Potion'),null);a.equal(duplicate.quote('Ivysaur'),null);
 a.equal(i.itemMatch({name:'Potion',identityUnknown:true}),null);
});
test('indexed artwork rejects ambiguous item IDs even with different names',()=>{const a=require('node:assert/strict'),i=A.artworkCatalog([],[{id:7,name:'Potion',icon_id:3},{id:7,name:'Revive',icon_id:4}]);a.equal(i.itemMatch({name:'Potion'}),null);a.equal(i.held({held_item_id:7}),null);a.equal(i.quote('Revive'),null)});

test('artwork index cache reuses one snapshot and invalidates on catalog or character changes',()=>{
 const a=require('node:assert/strict'),cache=A.artworkCatalogCache(),species=[{id:1,name:'Bulbasaur'}],items=[{id:7,name:'Potion',icon_id:3}];
 const first=cache('A',species,items);a.equal(cache('A',species,items),first);
 const changed=cache('A',species,[{id:7,name:'Potion',icon_id:4}]);a.notEqual(changed,first);a.equal(changed.held({held_item_id:7}),'sprites/itemicons/4.png');
 const second=cache('A',[{id:2,name:'Ivysaur'}],items);a.equal(second.speciesById(1),null);a.equal(second.speciesById(2).name,'Ivysaur');
 const other=cache('B',undefined,undefined);a.equal(other.speciesById(2),null);a.equal(other.held({held_item_id:7}),null);
 a.notEqual(cache('A',species,items),first);
});

test('NPC picker preserves path case rules, deduplication, sorting and page clamping when filtering',()=>{
 const assert=require('node:assert/strict');
 const trainer='sprites/trainersprites/2-RED.png',world='sprites/overworldsprites/1/12-red.png',upper='SPRITES/trainersprites/8-red.png';
 const paths=[world,trainer,'sprites/trainersprites/4-blue.png',trainer,upper,'sprites/monstericons/2-red.png','sprites/trainersprites/nonnumeric-red.png'];
 assert.deepEqual(A.npcSpriteSearch(paths,{query:' RED ',page:22,pageSize:2}),{paths:[trainer],total:3,page:1,pages:2});
 assert.deepEqual(A.npcSpriteSearch(paths,{kind:'trainer',query:'red'}),{paths:[trainer],total:1,page:0,pages:1});
 assert.deepEqual(A.npcSpriteSearch(paths,{kind:'overworld',query:'red'}),{paths:[world],total:1,page:0,pages:1});
 assert.deepEqual(A.npcSpriteSearch(paths,{query:'absent',page:99}),{paths:[],total:0,page:0,pages:1});
 assert.throws(()=>A.npcSpriteSearch(paths,{kind:'bad'}),/Invalid sprite class/);
});
