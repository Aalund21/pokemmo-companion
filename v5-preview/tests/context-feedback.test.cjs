const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-context-feedback.js');
const now=Date.UTC(2026,11,3,12),base={id:'report-1',build:'0.316',category:'Timer or progression',description:'Timer continued after logout',confirmed:true,target:{module:'Adventure',page:'Playthrough',kind:'timer',path:[1,2]},component:'Playthrough timer'};
test('report records exact page and component position, with no private metadata',()=>{
 const rows=A.create({...base,account:'private',rawChat:'secret',target:{...base.target,profile:'private',value:'secret'}},[],now);
 const exported=A.exportReport({...rows[0],account:'private',rawChat:'secret'});
 assert.deepEqual(exported.report.target,base.target);
 assert.equal(exported.report.description,base.description);
 assert.equal(exported.report.at,now);
 assert.equal(exported.format,'pokemmo-v5-context-feedback-v1');
 assert.doesNotMatch(JSON.stringify(exported),/private|secret/);
});
test('whole-page and component reports are separate, with no mutation of existing history',()=>{
 const rows=A.create(base,[],now);
 const page=A.create({...base,id:'report-2',target:{module:'Workshop',page:'Farming',kind:'page',path:[]}},rows,now);
 assert.equal(rows.length,1);assert.equal(page.length,2);
 assert.equal(page[1].target.kind,'page');
 const path=[1,2];const x=A.context({...base.target,path});path.push(3);assert.deepEqual(x.path,[1,2]);
});
test('invalid targets, unconfirmed reports, duplicate IDs and excessive input are rejected',()=>{
 for(const bad of [{confirmed:false},{description:''},{description:'x'.repeat(2001)},{category:'fake'},{target:{...base.target,kind:'unknown'}},{target:{...base.target,path:[-1]}},{target:{...base.target,kind:'page'}},{component:'x'.repeat(121)}])assert.throws(()=>A.create({...base,...bad},[],now));
 assert.throws(()=>A.create(base,A.create(base,[],now),now));
 assert.throws(()=>A.create(base,Array(500).fill({id:'other'}),now),/limit/);
 assert.throws(()=>A.exportReport({}));
});

test('multiline descriptions retain useful details without hidden control characters',()=>{
 const description='First step\nSecond step';
 assert.equal(A.create({...base,description},[],now)[0].description,description);
 assert.throws(()=>A.create({...base,description:'Bad\u0000entry'},[],now));
 assert.throws(()=>A.context({...base.target,path:[]}));
});

test('stable feature identifiers are fixed and cannot contain private values',()=>{
 const target={module:'Workshop',page:'Farming',kind:'control',path:[2,1],feature:'berry-schedule'};
 assert.deepEqual(A.context(target),target);
 assert.throws(()=>A.context({...target,feature:'personal-character-name'}));
 assert.throws(()=>A.context({...target,kind:'page',path:[]}));
 assert.throws(()=>A.context({...target,feature:'playthrough-clock'}));
 assert.ok(A.features.every(x=>Object.isFrozen(x)));
});

test('GitHub draft includes only the newly reviewed summary and approved structural context',()=>{
 const row={id:'private-id',at:555,build:'0.316',component:'secret local label',category:'Layout or controls',
  target:{module:'Workshop',page:'Breeding',kind:'control',path:[3,1,0,0,4,1]},
  description:'private original description',files:['private-example.png'],player:'private player'};
 const draft=A.githubDraft(row,{title:'List egg moves',summary:'The list is missing.\n![hidden](https://example.invalid/image) @dev'});
 const url=new URL(draft.url);
 assert.equal(url.origin,'https://github.com');
 assert.equal(url.pathname,'/Aalund21/pokemmo-companion/issues/new');
 assert.deepEqual([...url.searchParams.keys()],['title','body']);
 assert.equal(url.searchParams.get('body'),draft.body);
 assert.match(draft.body,/Build: 0\.316/);
 assert.match(draft.body,/Workshop → Breeding/);
 assert.match(draft.body,/3 \/ 1 \/ 0 \/ 0 \/ 4 \/ 1/);
 for(const key of ['private-id','555','secret local label','private original description','private-example','private player','@dev','![hidden]'])assert.ok(!draft.body.includes(key),key);
 assert.throws(()=>A.githubDraft(row,{title:' ',summary:'text'}),/Enter a title/);
 assert.throws(()=>A.githubDraft(row,{title:'Report',summary:'a'.repeat(1201)}),/Enter a title/);
 const large=A.githubDraft(row,{title:'Report',summary:'🧪'.repeat(550)});
 assert.equal(large.url,null);
 assert.ok(large.body.includes('🧪'.repeat(550)),'Unprefillable reports retain their full reviewed body');
});

test('exact revision distinguishes reports at same display version and legacy rows remain unknown',()=>{
 const sha='a'.repeat(40),other='b'.repeat(40);
 const one=A.create({...base,revision:sha},[],now)[0],two=A.create({...base,revision:other},[],now)[0];
 assert.equal(one.revision,sha);assert.equal(A.exportReport(two).report.revision,other);
 const old={...one};delete old.revision;
 assert.equal(A.exportReport(old).report.revision,null);
 for(const invalid of ['private-name','a'.repeat(39),'A'.repeat(40),'<script>'])assert.equal(A.create({...base,revision:invalid},[],now)[0].revision,null);
 const draft=r=>A.githubDraft(r,{title:'Bug',summary:'Reviewed summary'}).body;
 assert.match(draft(one),new RegExp('Revision: '+sha));assert.match(draft(two),new RegExp('Revision: '+other));assert.match(draft(old),/Unknown \(not recorded\)/);
 assert.doesNotMatch(draft(one),/Timer continued after logout|report-1/);
});

test('Guide report retains only reviewed public map context and distinguishes room, line, and unconfirmed states',()=>{
 const guide={region:'Hoenn',area:'Victory Road',mapArea:'Victory Road',step:'Cross the underground waterfalls',status:'room'},target={module:'Adventure',page:'Playthrough',kind:'control',path:[4,0],feature:'guide-map',guide};
 const row=A.create({...base,target:{...target,guide:{...guide,viewerUrl:'secret url',player:'secret person',runId:'secret run',tile:[1,2]}}},[],now)[0];
 assert.deepEqual(row.target,target);assert.deepEqual(A.exportReport(row).report.target.guide,guide);
 for(const status of ['walk','partial','pin','doorway-walk','doorway-pin','navigation-arrival','gate-arrival','cave-arrival','gym-door','boundary','same-interaction','scene','room','landmark','trigger','unavailable','unconfirmed','local-reference'])assert.equal(A.guideContext({...guide,status}).status,status);
 for(const bad of [{region:'Private'},{area:''},{step:'x'.repeat(201)},{status:'wrong'}])assert.throws(()=>A.context({...target,guide:{...guide,...bad}}));
 assert.throws(()=>A.context({...target,module:'Settings'}));
 assert.equal(A.context({...base.target,guide}).guide,undefined);
 const draft=A.githubDraft(row,{title:'Waterfall reference',summary:'The ladder is near the pool'});assert.match(draft.body,/Guide objective: Cross the underground waterfalls/);assert.match(draft.body,/Map presentation: Room reference only/);assert.match(draft.body,/Region: Hoenn/);assert.doesNotMatch(draft.body,/secret|Timer continued/);
 assert.match(draft.body,/Map section: Unknown \(not confirmed\)/);
 const withSection=A.create({...base,target:{...target,guide:{...guide,mapArea:'Seafloor Cavern',mapSection:'Room 6 [section 24_33]'}}},[],now)[0];
 assert.equal(A.exportReport(withSection).report.target.guide.mapSection,'Room 6 [section 24_33]');
 const shown=A.githubDraft(withSection,{title:'Map issue',summary:'The exit is misplaced.'});assert.match(shown.body,/Map area: Seafloor Cavern/);assert.match(shown.body,/Map section: Room 6/);assert.match(shown.body,/Guide objective: Cross the underground waterfalls/);
 for(const mapSection of ['',null,'bad\nsection','x'.repeat(161)])assert.throws(()=>A.guideContext({...guide,mapSection}));
 const old=A.create(base,[],now)[0];assert.equal(A.exportReport(old).report.target.guide,undefined);
});
