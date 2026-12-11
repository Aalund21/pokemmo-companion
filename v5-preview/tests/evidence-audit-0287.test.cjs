const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools.js');
const dir=path.join(__dirname,'..'),rs=vm.runInNewContext(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8')+'\nV5Routes;');
const sample=()=>[{id:'a',region:'Unova',name:'A',source:{url:'https://example.test/a'},items:[{id:'x',name:'Potion',quantity:null,requires:null},{id:'y',name:'Ball',quantity:1,requires:[]}],trainers:[{id:'t',name:'Trainer',team:[{species:null,level:12}],listedReward:0,rematchListed:false,rematchStages:[{stage:'Later',team:[{species:'Pikachu',level:null}],listedReward:null}]}],connections:[{name:'B',direction:'north',requires:[]},{name:'C',requires:null}],layoutReferences:['1F']},{id:'b',region:'Unova',name:'B',source:{revision:'https://example.test/b'},items:[],trainers:[],connections:[],gameplayEvidence:{observations:[{note:'seen'}]}}];
test('all five regions and every canonical reference are represented without modifying route data',()=>{
 const before=JSON.stringify(rs),a=A.evidenceAudit(rs);
 assert.equal(a.rows.length,rs.length);assert.equal(a.regions.length,5);assert.equal(a.regions.reduce((n,r)=>n+r.areas,0),rs.length);
 assert.equal(new Set(a.rows.map(r=>r.id)).size,rs.length);assert.deepEqual(a.rows.map(r=>r.id).sort(),Array.from(rs,r=>r.id).sort());
 assert.ok(a.regions.every(r=>r.gameplay+r.visual+r.layoutOnly+r.noVisual===r.areas));
 assert.equal(JSON.stringify(rs),before);
 const dragon=a.rows.find(r=>r.id==='unova:dragonspiral-tower');assert.equal(dragon.evidence,'Gameplay observations');
 assert.ok(dragon.issues.some(i=>i.kind==='item'&&i.label==='Nugget'&&i.detail.includes('quantity')));
 const whirl=a.rows.find(r=>r.id==='johto:whirl-islands'),canonical=rs.find(r=>r.id===whirl.id);
 assert.equal(whirl.coverage.items,canonical.coverage.items);
 for(const i of canonical.items.filter(i=>i.requirementsUnknown===true||i.requires==null))assert.ok(whirl.issues.some(g=>g.kind==='item'&&g.id===i.id&&/field access/.test(g.detail)),i.id+' missing unresolved field access');
});
test('group unknown details by objective; zero reward and empty known field access are valid',()=>{
 const a=A.evidenceAudit(sample()),r=a.rows[0];assert.equal(r.total,5);assert.equal(a.rows[1].total,0);
 assert.equal(r.issues.filter(i=>i.category==='items').length,1);assert.match(r.issues.find(i=>i.kind==='item').detail,/quantity, field access/);
 const trainer=r.issues.find(i=>i.kind==='trainer');assert.match(trainer.detail,/Initial: 1 species unknown/);assert.match(trainer.detail,/Later: 1 levels unknown/);assert.match(trainer.detail,/Later: listed reward unknown/);assert.doesNotMatch(trainer.detail,/Initial: listed reward unknown/);
 assert.match(r.issues.find(i=>i.kind==='connection').detail,/destination not in library/);
 assert.equal(a.regions[0].gameplay,1);assert.equal(a.regions[0].layoutOnly,1);
});
test('starter-specific rosters and invalid alternative field requirements remain unresolved',()=>{
 const r=sample()[0];r.items=[{id:'a',name:'Key',quantity:1,requires:[],alternativeRequires:[[]]}];r.trainers=[{id:'v',name:'Rival',team:[],teamVariants:[{starter:'Tepig',team:[{species:'Pikachu',level:9}]},{starter:'Snivy',species:['Pikachu']}],listedReward:0,rematchListed:null}];
 const a=A.evidenceAudit([r]).rows[0];assert.match(a.issues.find(x=>x.kind==='item').detail,/field access/);const t=a.issues.find(x=>x.kind==='trainer').detail;assert.match(t,/rematch eligibility/);assert.match(t,/Snivy: 1 levels unknown/);assert.doesNotMatch(t,/Tepig/);
});
test('filters include individual matching issues while global overview remains stable',()=>{
 const r=sample(),a=A.evidenceAudit(r,{region:'Unova',category:'trainers',query:'later'});assert.equal(a.rows.length,1);assert.equal(a.rows[0].issues.length,1);assert.equal(a.rows[0].total,5);assert.equal(a.regions[0].areas,2);
 assert.equal(A.evidenceAudit(r,{region:'Hoenn'}).rows.length,0);assert.throws(()=>A.evidenceAudit(r,{category:'invalid'}),/Unknown evidence category/);
});
test('plain text export is source-first and does not include personal progress or raw media',()=>{
 const r=sample();r[0].privateProgress='private-secret';r[1].gameplayEvidence.rawVideo='private-video';
 const a=A.evidenceAudit(r,{category:'items'}),s=A.evidenceAuditText(a);assert.match(s,/Review existing sources first/);assert.match(s,/Potion/);assert.doesNotMatch(s,/private-secret|private-video|Trainer —/);assert.ok(!JSON.stringify(a).includes('private-secret'));assert.match(A.evidenceAuditText(A.evidenceAudit(r,{query:'absent'})),/No matching structured gaps/);
});

test('empty source lists are separately searchable and do not increase actual gap counts',()=>{
 const a=A.evidenceAudit(sample(),{category:'coverage'});assert.equal(a.rows.length,1);assert.equal(a.rows[0].total,0);assert.equal(a.rows[0].coverageFlags.length,2);assert.equal(a.regions[0].emptyItemLists,1);assert.equal(a.regions[0].emptyTrainerLists,1);
 assert.match(A.evidenceAuditText(a),/not proof of missing content/);assert.equal(A.evidenceAudit(sample(),{category:'coverage',query:'missing'}).rows.length,0);
 const whirl=A.evidenceAudit(rs,{region:'Johto',category:'coverage',query:'Whirl Islands'});assert.ok(whirl.rows.some(r=>r.id==='johto:whirl-islands'));
});
