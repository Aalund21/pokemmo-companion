const test=require('node:test');const A=require('../v5-recognition.js');
function tests(A){let ok=x=>{if(!x)throw Error('Assertion failed')},bad=f=>{let b=false;try{f()}catch{b=true}ok(b)},c=A.crop({x:0,y:0,w:1,h:1}),sig=A.signature(new Uint8ClampedArray(12*12*4)),white=Array(sig.length).fill(255),near=Array(sig.length).fill(2),t=(id,label,s,crop=c)=>({id,label,signature:s,crop});ok(sig.length===432);ok(A.distance(sig,white)===1);ok(A.classify(sig,[t('a','A',sig),t('b','B',white)],c).status==='Candidate');ok(A.classify(sig,[t('a','A',sig),t('b','B',near)],c).status==='Ambiguous');ok(A.classify(sig,[t('a','A',sig),t('b','A',near)],c).status==='Candidate');ok(A.classify(sig,[t('a','A',white)],c).status==='No close match');ok(A.classify(sig,[t('a','A',sig,[.1,.1,.5,.5])],c).status==='No compatible template');bad(()=>A.crop({x:.8,y:0,w:.5,h:1}));bad(()=>A.distance([],sig));ok(A.times(10,1,3).join(',')==='1,4,7');ok(A.times(100,0,.5,3).join(',')==='0,0.5,1');return 11}
test('normalized crops, similarity, abstention and sampling',()=>tests(A));

function timelineTests(A){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let threw=false;try{f()}catch{threw=true}if(!threw)throw Error('Expected rejection')};
 const r=(seconds,label,status='Candidate')=>({seconds,status,candidates:label?[{label}]:[]});
 eq(A.segments([],2),[]);
 eq(A.segments([r(0,'A'),r(2,'A'),r(4,'B')],2),[{label:'A',start:0,end:2,first:0,last:1,samples:2},{label:'B',start:4,end:4,first:2,last:2,samples:1}]);
 eq(A.segments([r(0,'A'),r(2,'A','Ambiguous'),r(4,'A')],2).map(x=>x.samples),[1,1]);
 eq(A.segments([r(0,'A'),r(6,'A')],2).length,2);
 eq(A.segments([r(0,'A','No close match')],2),[]);
 bad(()=>A.segments([r(2,'A'),r(1,'A')],2));
 bad(()=>A.segments([],0));
 const input={label:'  Route 1 ',seconds:2,sessionId:'session-a',reviewedAt:123,region:[0,0,1,1],status:'Ambiguous'};
 const out=A.makeReview(input);
 eq(out.label,'Route 1');eq(out.sourceStatus,'Ambiguous');eq(out.sessionId,'session-a');
 input.region[0]=.5;eq(out.crop,[0,0,1,1]);
 bad(()=>A.makeReview({...input,label:' '}));
 bad(()=>A.makeReview({...input,region:[.9,0,.5,1]}));
 bad(()=>A.makeReview({...input,region:[0,0,1,1],seconds:-1}));
 bad(()=>A.makeReview({...input,region:[0,0,1,1],status:'unknown'}));
 return 15
}
test('candidate timeline and confirmed observation validation',()=>timelineTests(A));

test('notification candidates discard raw text and group only adjacent unambiguous samples',()=>{const parse=x=>{const m=/^.+ picked (\d+) (.+ Berry)\.$/.exec(x);if(!m)throw Error('Not a harvest');return {quantity:Number(m[1]),berry:m[2],itemId:null}};const c=A.notificationCandidates(['PrivateName picked 5','Chesto Berry.','PrivateName picked 5 Chesto Berry.'],[],parse);if(c.length!==1||c[0].quantity!==5||JSON.stringify(c).includes('PrivateName'))throw Error('Invalid extraction');const rows=[{seconds:0,candidates:c},{seconds:2,candidates:c},{seconds:4,candidates:[]},{seconds:6,candidates:c},{seconds:8,candidates:[...c,{berry:'Other Berry',quantity:3,itemId:null}]}];const g=A.notificationGroups(rows,2);if(g.length!==2||g[0].samples!==2||g[1].samples!==1)throw Error('Notification grouping failed')});

test('terrain scanning abstains on ambiguous pixels and applies only explicitly selected unknown tiles',()=>{const T=require('../v5-tile-path.js');let g=T.create(5,1);g=T.edit(g,{col:0,row:0},'grass');g=T.edit(g,{col:1,row:0},'walk');const sig=x=>Array(432).fill(x),read=c=>sig([20,220,20,120,220][c]);const r=A.terrainScan(g,read,{left:0,top:0,right:4,bottom:0},['walk','grass']);if(r.counts.known!==2||r.counts.candidate!==2||r.counts.noMatch!==1)throw Error('Scan mismatch');const next=A.applyTerrainCandidates(g,r,[0],T.edit);if(next.cells.join()!=='grass,walk,grass,unknown,unknown'||g.cells[2]!=='unknown')throw Error('Unreviewed tiles changed');let bad=false;try{A.applyTerrainCandidates(next,r,[0],T.edit)}catch{bad=true}if(!bad)throw Error('Stale tile accepted');});

test('structured recognition isolates categories and resolves exact official identities',()=>{const ref=[{id:1,name:'A',locations:[{region_name:'Unova',location_name:'Route 1',location_name_full:'Route 1 North'}]},{id:2,name:'B',locations:[{region_name:'Unova',location_name:'Route 1',location_name_full:'Route 1 South'}]}],sp=A.identity('species','1',ref),loc=A.identity('location','Unova | Route 1 North',ref);if(sp.speciesId!==1||loc.area!=='Route 1 North')throw Error('Identity mismatch');let bad=false;try{A.identity('location','Unova | Route 1',ref)}catch{bad=true}if(!bad)throw Error('Ambiguous area accepted');const c=[0,0,1,1],sig=Array(432).fill(0),templates=[{id:'a',label:'A',identity:sp,crop:c,signature:sig},{id:'b',label:'Growing',identity:A.identity('plant','Growing'),crop:c,signature:sig},{id:'c',label:'Legacy',crop:c,signature:sig}];if(A.typedTemplates(templates,'species').length!==1||A.typedTemplates(templates,'label')[0].id!=='c')throw Error('Category isolation failed');const input={kind:'species',value:'1',seconds:2,sessionId:'s',reviewedAt:100,region:c,status:'Candidate'},r=A.typedReview(input,ref);bad=false;try{A.typedReview(input,ref,[r])}catch{bad=true}if(!bad||A.reviewSummary([r])[0].count!==1)throw Error('Duplicate review protection failed');const plant=A.typedReview({...input,kind:'plant',value:'Growing'},ref,[r]);if(plant.identity.kind!=='plant')throw Error('Separate category blocked');});

test('appearance identities and encounter evidence count each wild individual once',()=>{const ref=[{id:1,name:'A',forms:[{form_id:0,name:'Base'}],locations:[]}],base={kind:'appearance',value:'1 | 0 | Shiny',seconds:3,sessionId:'v',reviewedAt:20000,region:[0,0,.3,.3],status:'Manual'},a=A.typedReview(base,ref),b=A.typedReview({...base,value:'1 | Unknown | Normal',region:[.4,0,.3,.3]},ref),input={recordingRef:'r',recordingStart:1000,first:2,last:4,encounterKind:'Double',keys:[A.reviewKey(a),A.reviewKey(b)],confirmed:true},event=A.encounterEvent(input,[a,b],[],ref,30000),summary=A.encounterSummary([event]);if(summary.pokemon!==2||summary.shiny!==1||event.roster[1].form!==null)throw Error('Encounter mismatch');const bad=f=>{let yes=false;try{f()}catch{yes=true}if(!yes)throw Error('Expected rejection')};bad(()=>A.encounterEvent(input,[a,b],[event],ref,30000));bad(()=>A.encounterEvent({...input,keys:[A.reviewKey(a)]},[a,b],[],ref,30000));bad(()=>A.identity('appearance','1 | 9 | Shiny',ref));const a2={...a,sessionId:'reimport'},b2={...b,sessionId:'reimport'};bad(()=>A.encounterEvent({...input,recordingRef:'other',keys:[A.reviewKey(a2),A.reviewKey(b2)]},[a2,b2],[event],ref,30000));});

test('reviewed location transitions require ordered direct evidence and do not create reverse paths',()=>{const species=[{id:1,name:'A',locations:[{region_name:'Unova',location_name:'Route 1'},{region_name:'Unova',location_name:'Town'}]}],base={kind:'location',value:'Unova | Route 1',seconds:2,sessionId:'v',reviewedAt:10000,region:[0,0,1,1],status:'Manual'},a=A.typedReview(base,species),b=A.typedReview({...base,value:'Unova | Town',seconds:8},species),c=A.transitionCandidates([b,a]);if(c.length!==1||c[0].first!==2)throw Error('Candidate mismatch');const input={fromKey:c[0].fromKey,toKey:c[0].toKey,kind:'Walk',note:'Reviewed direct travel',confirmed:true},z=A.confirmTransition(input,[a,b],[],species);if(z.from.area!=='Route 1'||z.to.area!=='Town')throw Error('Direction mismatch');let bad=false;try{A.confirmTransition(input,[a,b],[z],species)}catch{bad=true}if(!bad)throw Error('Duplicate transition accepted');if(A.transitionCandidates([a,{...b,sessionId:'other'}]).length)throw Error('Cross recording candidate');});

test('transition evidence abstains on contradictory frames and rejects skipped intermediate areas',()=>{
 const assert=require('node:assert/strict'),species=[{id:1,name:'A',locations:['Route 1','Town','Cave'].map(location_name=>({region_name:'Unova',location_name}))}];
 const r=(area,seconds,region=[0,0,1,1])=>A.typedReview({kind:'location',value:'Unova | '+area,seconds,sessionId:'s',reviewedAt:50000,region,status:'Manual'},species);
 const a=r('Route 1',1),b=r('Town',3),c=r('Cave',5),conflict=r('Cave',3,[0,0,.5,.5]);
 const input={fromKey:A.reviewKey(a),toKey:A.reviewKey(c),kind:'Walk',note:'Reviewed travel',confirmed:true};
 assert.equal(A.transitionCandidates([a,b,c]).length,2);
 assert.equal(A.transitionCandidates([a,b,conflict,c]).length,0);
 assert.throws(()=>A.confirmTransition(input,[a,b,c],[],species),/intermediate/);
 assert.throws(()=>A.confirmTransition(input,[a,b,conflict,c],[],species),/Conflicting/);
 assert.throws(()=>A.confirmTransition(input,[a,r('Cave',4),c],[],species),/first confirmed arrival/);
 assert.equal(A.confirmTransition(input,[a,c],[],species).to.area,'Cave');
 assert.equal(A.transitionCandidates([a,r('Route 1',1,[0,0,.5,.5]),c]).length,1);
});

test('overlapping frames estimate directed translation and abstain on flat or repetitive frames',()=>{
 const assert=require('node:assert/strict'),w=48,h=48,frame=(ox,oy)=>{const a=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const z=(((x+ox)*73856093)^((y+oy)*19349663))>>>0,i=(y*w+x)*4;a[i]=z&255;a[i+1]=(z>>>8)&255;a[i+2]=(z>>>16)&255;a[i+3]=255}return a},a=frame(0,0),b=frame(5,3),r=A.alignFrames(a,b,{width:w,height:h,maxShift:12});
 assert.equal(r.status,'Candidate');assert.deepEqual([r.candidates[0].dx,r.candidates[0].dy],[5,3]);assert.equal(r.candidates[0].error,0);
 const composed=A.composeFrames(a,b,w,h,5,3);assert.deepEqual([composed.width,composed.height],[53,51]);assert.equal(composed.different,0);assert.equal(composed.overlap,43*45);
 assert.equal(A.alignFrames(new Uint8ClampedArray(a.length),new Uint8ClampedArray(a.length),{width:w,height:h}).status,'Insufficient texture');
 const stripe=frame(0,0);for(let i=0;i<stripe.length;i+=4){stripe[i]=stripe[i+1]=stripe[i+2]=(Math.floor(i/4)%w)%2*255}assert.notEqual(A.alignFrames(stripe,stripe,{width:w,height:h,maxShift:8}).status,'Candidate');
 assert.throws(()=>A.composeFrames(a,b,w,h,48,0));
});

test('multi-frame mosaic preserves signed origins, coverage, conflicts and undo without inferring unseen pixels',()=>{
 const assert=require('node:assert/strict'),w=24,h=24,frame=(seconds,x,y)=>{const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4;data[k]=((i+x)*13+(j+y)*7+128)&255;data[k+3]=255}return {width:w,height:h,seconds,data,x,y}},a=frame(1,0,0),b=frame(2,5,0),c=frame(3,5,-6);
 let r=A.appendMosaicFrame([a],b,5,0,true);r=A.appendMosaicFrame(r.frames,c,0,-6,true);
 assert.equal(r.frames.length,3);assert.deepEqual([r.mosaic.left,r.mosaic.top,r.mosaic.width,r.mosaic.height],[0,-6,29,30]);assert.equal(r.mosaic.different,0);assert.equal(r.mosaic.unknown,30);
 assert.equal(A.mosaicFrames(r.frames.slice(0,2)).height,24);assert.equal(r.mosaic.coverage.some(x=>x===3),true);
 const changed=frame(4,5,-6);changed.data[0]=255-changed.data[0];const q=A.appendMosaicFrame(r.frames,changed,0,0,true);assert.equal(q.mosaic.different,1);
 assert.throws(()=>A.appendMosaicFrame(r.frames,c,0,0,true),/duplicate/);assert.throws(()=>A.appendMosaicFrame(r.frames,changed,0,0,false),/Confirm/);assert.throws(()=>A.appendMosaicFrame(r.frames,changed,23,0,true),/overlap/);
});

test('temporal consensus only recovers conflict pixels with repeated strong agreement',()=>{
 const assert=require('node:assert/strict'),frame=(seconds,color)=>{const data=new Uint8ClampedArray(16*16*4);for(let i=0;i<data.length;i+=4){data.set([80,120,60,255],i)}data.set([...color,255],0);return {width:16,height:16,x:0,y:0,seconds,data}};
 const a=frame(1,[230,10,10]),b=frame(2,[80,120,60]),c=frame(3,[82,120,61]),d=frame(4,[80,122,60]);
 let r=A.mosaicConsensus([a,b,c]);assert.equal(r.recovered,0);assert.equal(r.unresolved,1);assert.equal(r.pixels[3],0);
 r=A.mosaicConsensus([a,b,c,d]);assert.equal(r.recovered,1);assert.equal(r.support[0],3);assert.deepEqual(Array.from(r.pixels.slice(0,4)),[80,120,60,255]);assert.equal(r.conflict[0],1);assert.equal(r.resolved[0],1);
 assert.equal(A.mosaicFrames([a,b,c,d]).pixels[0],230);
 const e=frame(5,[230,10,10]);assert.equal(A.mosaicConsensus([a,b,c,d,e]).unresolved,1);
 const f=frame(6,[80,120,60]);f.data[3]=0;assert.equal(A.mosaicConsensus([a,b,c,f]).recovered,0);
});

test('earlier overlap detects inconsistent placement without changing accepted coordinates',()=>{
 const assert=require('node:assert/strict'),w=32,h=32,frame=(seconds,x,y)=>{const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,v=(((i+x)*73856093)^((j+y)*19349663))>>>0;data.set([v&255,(v>>>8)&255,(v>>>16)&255,255],k)}return {width:w,height:h,seconds,x,y,data}},a=frame(1,0,0),b=frame(2,5,0),c=frame(3,1,0);
 assert.equal(A.mosaicDrift([a],b,5,0).status,'No independent overlap');
 const r=A.mosaicDrift([a,b],c,-4,0);assert.equal(r.status,'Independent overlaps consistent');assert.equal(r.x,1);assert.equal(r.checks[0].error,0);
 assert.equal(A.mosaicDrift([a,b],c,3,0).status,'Possible alignment drift or scene change');assert.equal(b.x,5);
});
test('detailed mosaic retains measured source pixels and leaves conflicts transparent',()=>{
 const assert=require('node:assert/strict'),w=16,h=16,frame=(seconds,x)=>{const data=new Uint8ClampedArray(w*h*4),detail=new Uint8ClampedArray(w*h*36);for(let i=0;i<data.length;i+=4)data.set([50,60,70,255],i);for(let i=0;i<detail.length;i+=4)detail.set([51,62,73,255],i);return {width:w,height:h,seconds,x,y:0,data,detail}},a=frame(1,0),b=frame(2,3);
 b.detail.set([220,220,220,255],0);const r=A.detailedMosaic([a,b],3);assert.deepEqual([r.width,r.height],[57,48]);assert.equal(r.different,1);assert.equal(r.pixels[9*4+3],0);assert.deepEqual(Array.from(r.pixels.slice(0,4)),[51,62,73,255]);assert.throws(()=>A.detailedMosaic([a,{...b,detail:null}],3),/unavailable/);
});

test('periodic tile edge candidates and exact whole-tile calibration preserve unknown terrain',()=>{
 const assert=require('node:assert/strict'),w=80,h=64,pixels=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=(Math.floor(x/8)+Math.floor(y/8))%2?210:30;pixels.set([v,v,v,255],i)}
 const img={width:w,height:h,pixels},q=A.gridCandidates(img,{min:4,max:16});
 assert.ok(q.x.some(x=>x.size===8&&x.offset===0));assert.ok(q.y.some(x=>x.size===8&&x.offset===0));
 pixels[(9*w+10)*4+3]=0;const r=A.calibrateGrid(img,{tileWidth:8,tileHeight:8,left:8,top:8,cols:5,rows:4},true);
 assert.deepEqual([r.width,r.height],[40,32]);assert.equal(r.complete,19);assert.equal(r.coverage[0].complete,false);assert.equal(r.grid.cells.every(x=>x==='unknown'),true);
 assert.throws(()=>A.calibrateGrid(img,{tileWidth:8,tileHeight:8,left:8,top:8,cols:10,rows:4},true),/whole tiles/);
 assert.throws(()=>A.calibrateGrid(img,{tileWidth:8,tileHeight:8,left:0,top:0,cols:5,rows:4},false),/Confirm/);
});

test('terrain recognition abstains on incomplete imagery and ignores transparent training examples',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js');
 let g=T.create(7,1);for(const [col,label] of [[0,'walk'],[1,'smash-rock'],[2,'grass']])g=T.edit(g,{col,row:0},label);
 const sig=x=>Array(432).fill(x),read=c=>c===1||c===5?null:sig([10,80,200,10,200,80,10][c]),rect={left:0,right:6,top:0,bottom:0};
 const r=A.terrainScan(g,read,rect,['walk','grass','smash-rock'],{eligible:c=>c!==4});
 assert.deepEqual(r.classes,['walk','grass']);assert.equal(r.skippedExamples,1);assert.equal(r.counts.insufficient,2);assert.deepEqual(r.candidates.map(x=>[x.col,x.label]),[[3,'walk'],[6,'walk']]);
 assert.throws(()=>A.terrainScan(g,read,rect,['walk','smash-rock']),/opaque examples/);
 const rgba=new Uint8ClampedArray(12*12*4).fill(255);assert.equal(A.opaqueTerrainSignature(rgba).length,432);rgba[3]=0;assert.equal(A.opaqueTerrainSignature(rgba),null);
});

test('regional terrain example library isolates regions, excludes changed sources and scans new unknown grids',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),g={...T.create(2,1),revision:'r',cells:['walk','grass']},m={id:'a',region:'Unova',tileGrid:g},allowed=['walk','grass'],sig=x=>Array(432).fill(x),read=c=>sig(c?200:20);
 const a=A.terrainExample(m,0,0,read,allowed,[],'a',true),b=A.terrainExample(m,1,0,read,allowed,[a],'b',true);
 assert.throws(()=>A.terrainExample(m,0,0,read,allowed,[a],'c',true),/already saved/);
 assert.throws(()=>A.terrainExample(m,0,0,()=>null,allowed,[],'c',true),/Transparent/);
 assert.equal(A.regionalTerrainExamples([a,b],[m],'Kanto',allowed).valid.length,0);
 const q=A.regionalTerrainExamples([a,b],[m],'Unova',allowed);assert.equal(q.valid.length,2);
 const r=A.scanRegionalTerrain(T.create(3,1),c=>c===2?null:read(c),{left:0,right:2,top:0,bottom:0},q.valid);
 assert.deepEqual(r.candidates.map(x=>x.label),allowed);assert.equal(r.counts.insufficient,1);
 const changed={...m,tileGrid:{...g,cells:['grass','grass']}};assert.equal(A.regionalTerrainExamples([a,b],[changed],'Unova',allowed).stale.length,1);
 assert.equal(A.regionalTerrainExamples([a,b],[{...m,tileGrid:{...g,revision:'new'}}],'Unova',allowed).stale.length,2);
});

test('compact berry soil recognition requires twelve complete matches in either orientation',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),g=T.create(10,10),sig=v=>Array(432).fill(v),soil=new Set();
 for(let y=2;y<4;y++)for(let x=1;x<7;x++)soil.add(y*10+x);
 const read=(x,y)=>sig(soil.has(y*10+x)?70:210),rect={left:0,top:0,right:9,bottom:9},ex=[{col:1,row:2,label:'soil'},{col:0,row:0,label:'other'}];
 let r=A.compactBedCandidates(g,read,rect,ex);assert.equal(r.total,1);assert.deepEqual([r.candidates[0].col,r.candidates[0].row,r.candidates[0].along],[1,2,'east']);assert.equal(r.candidates[0].cells.length,12);
 assert.equal(A.compactBedCandidates(g,read,rect,ex,{eligible:(x,y)=>x!==6||y!==3}).total,0);
 assert.equal(A.compactBedCandidates(g,(x,y)=>x===6&&y===3?null:read(x,y),rect,ex).total,0);
 soil.clear();for(let y=1;y<7;y++)for(let x=2;x<4;x++)soil.add(y*10+x);
 r=A.compactBedCandidates(g,read,rect,[{col:2,row:1,label:'soil'},ex[1]]);assert.equal(r.total,1);assert.equal(r.candidates[0].along,'south');
 assert.throws(()=>A.compactBedCandidates(g,read,rect,[ex[0],{...ex[0],label:'other'}]),/Duplicate/);
 assert.equal(g.cells.every(x=>x==='unknown'),true);
});

test('bed frame crops classify twelve plots independently and abstain without compatible scale or labels',()=>{
 const assert=require('node:assert/strict'),region=[0,0,.6,.2],cells=A.bedFrameCrops(region),sig=v=>Array(432).fill(v),template=(kind,key,v)=>({id:kind+key,identity:{kind,key},crop:[0,0,.1,.1],signature:sig(v)}),templates=[template('plant','Empty',20),template('plant','Growing',200),template('moisture','Dry',20),template('moisture','Wet',200)];
 assert.equal(cells.length,12);assert.equal(A.bedFrameCrops([0,0,.2,.6],'vertical')[6].crop[0],.1);
 const r=A.bedFrameSuggestions(region,'horizontal',crop=>crop[0]<.15?sig(20):sig(200),templates);assert.equal(r[0].plant.value,'Empty');assert.equal(r[2].moisture.value,'Wet');
 assert.equal(A.bedFrameSuggestions(region,'horizontal',()=>sig(20),templates.slice(0,1))[0].plant.value,'Unknown');
 assert.equal(A.identity('moisture','wet').key,'Wet');assert.throws(()=>A.bedFrameCrops([0,0,.06,.2]),/whole bed/);
});

test('official berry identities include unpriced items and reject non-berries or ambiguous names',()=>{
 const assert=require('node:assert/strict'),items=[{id:100,name:'Oran Berry'},{id:101,name:'Rare Berry'},{id:102,name:'Potion'}];
 assert.equal(A.identity('berry','Rare Berry',[],items).itemId,101);assert.equal(A.identity('berry','100',[],items).label,'Oran Berry');assert.equal(A.identity('berry','Unknown',[],items).key,'Unknown');assert.throws(()=>A.identity('berry','Potion',[],items),/official item/);assert.throws(()=>A.identity('berry','Oran Berry',[],[...items,{id:103,name:'Oran Berry'}]),/official item/);
});

test('official item and reviewed landmarks can be attached to exact atlas tiles without implying completion',()=>{
 const assert=require('node:assert/strict'),M=require('../v5-atlas.js'),T=require('../v5-tile-path.js'),items=[{id:7,name:'Potion'}],map={id:'m',tileGrid:{...T.create(2,2),revision:'r'},markers:[]},r=A.typedReview({kind:'item',value:'7',seconds:1,sessionId:'s',reviewedAt:10000,region:[0,0,1,1],status:'Manual'},[],[],items),p=M.videoMarker(map,r,{col:1,row:0},items,true,A,T);assert.equal(p.label,'Potion');assert.equal(p.x,.75);assert.equal(p.collected,undefined);assert.equal(p.videoEvidence.revision,'r');assert.equal(A.identity('landmark','Trainer | Test').landmarkType,'Trainer');assert.throws(()=>M.videoMarker(map,r,{col:1,row:0},[],true,A,T),/official item/);assert.throws(()=>M.videoMarker({...map,markers:[p]},r,{col:1,row:0},items,true,A,T),/already linked/);
});

test('player-centered neighborhood excludes center, finds distinctive position and rejects ambiguous patterns',()=>{
 const assert=require('node:assert/strict'),g={cols:6,rows:5},sig=v=>Array(432).fill(v),read=(x,y)=>sig((x*17+y*31+x*y*7)%251),offsets=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],sample=offsets.map(([x,y])=>read(3+x,2+y)),rect={left:0,top:0,right:5,bottom:4};
 const result=A.locatePosition(sample,g,read,rect);assert.equal(result.candidates[0].col,3);assert.equal(result.candidates[0].row,2);assert.equal(result.candidates[0].distance,0);
 assert.equal(A.positionCrops([0,0,.3,.3]).length,8);assert.equal(A.locatePosition(Array(8).fill(sig(10)),g,()=>sig(10),rect).status,'Insufficient distinctive terrain');assert.equal(A.locatePosition(sample.map((x,i)=>i<5?x:null),g,read,rect).status,'Insufficient visible surroundings');
 assert.equal(A.identity('obstacle','Cut tree | Cleared').state,'Cleared');
});

test('expanded template bank and candidate sequence safety',()=>{const A=require('../v5-recognition.js'),a=require('node:assert/strict'),sig=Array(A.size*A.size*3).fill(100),crop=[0,0,1,1],ts=Array.from({length:240},(_,i)=>({id:String(i),label:'same',crop,signature:sig}));a.equal(A.classify(sig,ts,crop).status,'Candidate');a.equal(A.typedTemplates(ts,'label').length,240);a.throws(()=>A.typedTemplates([...ts,ts[0]],'label'));const width=24,height=24,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<data.length;i+=4)data[i+3]=255;const frames=[{width,height,data,x:0,y:0,seconds:1}];const r=A.previewAlignmentStep(frames,{width,height,data,seconds:2});a.equal(r.status,'Insufficient texture');a.equal(r.frames,frames);a.equal(A.previewAlignmentStep(frames,{width,height,data,seconds:1}).status,'Recording order or scale changed');});

test('48-frame bounded reconstruction and coverage audit distinguish repeated and unknown pixels',()=>{const A=require('../v5-recognition.js'),a=require('node:assert/strict'),w=16,h=16,data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=30;data[i+3]=255}const frames=Array.from({length:48},(_,i)=>({width:w,height:h,data,x:i%2,y:i%2,seconds:i})),r=A.mosaicAudit(frames);a.equal(r.frameCount,48);a.equal(r.observed+r.unknown,17*17);a.equal(r.unknown,2);a.equal(r.repeated,r.observed);a.equal(r.conflicting,0);a.throws(()=>A.mosaicFrames([...frames,{...frames[0],seconds:49}]));a.equal(A.previewAlignmentStep(frames,{...frames[0],seconds:50}).status,'Frame limit reached');const second=new Uint8ClampedArray(data);second[0]=255;const x=A.mosaicAudit([{...frames[0]},{...frames[0],seconds:1,data:second}]);a.equal(x.conflicting,1);a.equal(x.consistent,255)});

test('batch player location candidates share tile reads and never join recordings',()=>{const A=require('../v5-recognition.js'),a=require('node:assert/strict'),sig=Array(A.size*A.size*3).fill(100),samples=[{id:'b',sessionId:'s',seconds:2,signatures:Array(8).fill(sig)},{id:'a',sessionId:'s',seconds:1,signatures:Array(8).fill(sig)}],g={cols:4,rows:4},rect={left:0,top:0,right:3,bottom:3};let reads=0;const r=A.locatePositionBatch(samples,g,()=>{reads++;return sig},rect);a.deepEqual(r.map(x=>x.sample.id),['a','b']);a.ok(reads<=16);a.equal(r[0].result.status,'Insufficient distinctive terrain');a.throws(()=>A.locatePositionBatch([samples[0],{...samples[1],sessionId:'other'}],g,()=>sig,rect));a.throws(()=>A.locatePositionBatch([...samples,samples[0]],g,()=>sig,rect))});

test('alignment uses only opaque overlap and rectangular searches respect both axes',()=>{
 const a=require('node:assert/strict'),w=96,h=16,frame=(ox,oy)=>{const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const z=(((x+ox)*73856093)^((y+oy)*19349663))>>>0;data.set([z&255,(z>>>8)&255,(z>>>16)&255,255],(y*w+x)*4)}return data},first=frame(0,0),next=frame(4,2);
 const r=A.alignFrames(first,next,{width:w,height:h,maxShift:15});a.equal(r.status,'Candidate');a.deepEqual([r.candidates[0].dx,r.candidates[0].dy],[4,2]);a.equal(r.candidates[0].error,0);
 const masked=next.slice();for(let i=0;i<masked.length;i+=4)if((i/4)%w<80)masked[i+3]=0;
 a.notEqual(A.alignFrames(first,masked,{width:w,height:h,maxShift:15}).status,'Candidate');
 const blank=next.slice();for(let i=3;i<blank.length;i+=4)blank[i]=0;
 a.equal(A.alignFrames(first,blank,{width:w,height:h,maxShift:15}).status,'Insufficient texture');
 const frames=[{width:w,height:h,data:first,x:0,y:0,seconds:1},{width:w,height:h,data:first,x:0,y:0,seconds:2}];
 a.equal(A.mosaicDrift(frames,{width:w,height:h,data:masked,seconds:3},4,2).status,'No independent overlap');
 a.equal(A.previewAlignmentStep(frames.slice(0,1),{width:w,height:h,data:next,seconds:3}).status,'Candidate extension');
});

test('strict multi-view cleanup discounts repeated origins and preserves uncertain pixels',()=>{
 const a=require('node:assert/strict'),w=16,h=16,frame=(seconds,x,color)=>{const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4)data.set([70,110,50,255],i);if(x<=6&&x+w>6)data.set([...color,255],(6-x)*4);return {width:w,height:h,seconds,x,y:0,data}};
 const terrain=[70,110,50],sprite=[230,10,10],frames=[frame(1,0,sprite),frame(2,0,sprite),frame(3,0,sprite),frame(4,1,terrain),frame(5,2,terrain),frame(6,3,terrain)];
 const r=A.mosaicViewConsensus(frames);a.equal(r.viewCount,4);a.equal(r.support[6],3);a.equal(r.views[6],4);a.equal(r.resolved[6],1);a.deepEqual(Array.from(r.pixels.slice(24,28)),[70,110,50,255]);a.equal(r.pixels[3],0);
 const q=A.mosaicViewConsensus(frames.slice(0,5));a.equal(q.pixels[6*4+3],0);
 const disputed=A.mosaicViewConsensus([...frames,frame(7,1,sprite)]);a.equal(disputed.pixels[6*4+3],0);
 a.equal(A.mosaicViewConsensus(frames.slice(0,3)).retained,0);a.equal(frames[0].data[6*4],230);
});

test('strict terrain recognition requires agreement of two independent source maps',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),sig=v=>Array(432).fill(v),e=(mapId,label,v)=>({mapId,id:mapId+label,label,crop:[0,0,1,1],signature:sig(v)}),templates=[e('a','walk',20),e('a','grass',200),e('b','walk',20),e('b','grass',200)],g=T.create(2,1),rect={left:0,top:0,right:1,bottom:0};const r=A.scanIndependentTerrain(g,x=>x?null:sig(20),rect,templates,{targetMapId:'c'});a.equal(r.candidates[0].independentSources,2);a.equal(r.counts.insufficient,1);a.throws(()=>A.scanIndependentTerrain(g,()=>sig(20),rect,templates,{targetMapId:'a'}));const conflict=[...templates.slice(0,2),e('b','grass',20),e('b','walk',200)];a.equal(A.scanIndependentTerrain(g,()=>sig(20),rect,conflict).counts.ambiguous,2);});

test('screenshot and terrain rankings keep stable ties when a label improves and more than three labels tie',()=>{
 const assert=require('node:assert/strict'),api=A,crop=[0,0,1,1],rgba=new Uint8Array(api.size*api.size*4).fill(255);
 const query=api.signature(rgba),far=query.map(x=>x-10);
 const templates=[['first-far','First',far],['second','Second',query],['first-close','First',query],['third','Third',query],['fourth','Fourth',query],['first-tie','First',query]]
  .map(([id,label,signature])=>({id,label,signature,crop}));
 const expected={status:'Ambiguous',candidates:[{label:'First',distance:0,templateId:'first-close'},{label:'Second',distance:0,templateId:'second'},{label:'Third',distance:0,templateId:'third'}]};
 assert.deepEqual(api.classify(query,templates,crop),expected);
 const classifier=api.terrainClassifier(templates,crop);
 assert.deepEqual(classifier.classifyTile(query),expected);
 assert.deepEqual(classifier.classifyTile(query),expected);
 assert.equal(classifier.stats.reused,1);
});
