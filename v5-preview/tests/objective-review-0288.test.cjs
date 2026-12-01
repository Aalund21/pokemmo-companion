const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js'),T=require('../v5-tile-path.js');
const key=id=>JSON.stringify(['a','items',id]);
const route=()=>({id:'a',region:'Unova',name:'Cave',source:{url:'https://example.test/cave'},items:[{id:'p',name:'Potion',floor:'1F',location:'Eastern path',kind:'item',requires:[],quantity:1},{id:'b',name:'Ball',floor:'2F',kind:'item',requires:[],quantity:1,choiceGroup:'gift'},{id:'c',name:'Other Ball',floor:'2F',kind:'item',requires:[],quantity:1,choiceGroup:'gift'}],trainers:[{id:'t',name:'Trainer',floor:'2F',requires:[],team:[]}]});
const map=(id,floor,extra={})=>({id,title:'Cave',region:'Unova',floor,markers:[],...extra});
test('exact area and candidate identity produce hints, not verified map links',()=>{
 const r=route(),maps=[map('one','1F'),map('two','2F'),map('wrong','1F',{region:'Johto'}),map('other','1F',{candidateEvidence:{routeId:'other'}}),map('candidate','1F',{title:'Local surface',candidateEvidence:{routeId:'a'}})];
 const before=JSON.stringify([r,maps]),q=A.objectiveReview([r],maps,{},T,{query:'Eastern path',kind:'items',status:'gaps'});assert.equal(q.rows.length,1);const x=q.rows[0];assert.equal(x.status,'Not mapped');assert.equal(x.mapsForReview.length,3);assert.deepEqual(x.mapsForReview.map(m=>m.floorStatus),['Exact floor label','Exact floor label','Different floor label']);assert.equal(JSON.stringify([r,maps]),before);
});
test('filters independently preserve choice exclusions and source coverage',()=>{
 const r=route(),checks={[key('b')]:true};assert.equal(A.objectiveReview([r],[],checks,T,{completionFilter:'done'}).rows[0].name,'Ball');assert.equal(A.objectiveReview([r],[],checks,T,{completionFilter:'excluded'}).rows[0].name,'Other Ball');assert.equal(A.objectiveReview([r],[],checks,T,{completionFilter:'open'}).rows.length,2);assert.equal(A.objectiveReview([r],[],checks,T,{kind:'trainers',region:'Unova'}).rows.length,1);assert.equal(A.objectiveReview([r],[],checks,T,{region:'Kanto'}).rows.length,0);assert.throws(()=>A.objectiveReview([r],[],checks,T,{status:'bad'}),/Invalid/);
});
test('duplicate linked markers appear in invalid filter; no link or completion is created',()=>{
 const r=route(),p={kind:'Item',label:'Potion',x:.5,y:.5,routeCheckpoint:key('p')};const q=A.objectiveReview([r],[map('one','1F',{markers:[p]}),map('two','1F',{markers:[p]})],{},T,{status:'invalid'});assert.equal(q.rows.length,1);assert.equal(q.rows[0].status,'Conflicting or invalid link');assert.equal(q.rows[0].done,false);assert.equal(q.invalidLinks.length,2);
});
test('reachability snapshot expires when observed obstacle resets',()=>{
 const r=route(),now=1000000,g=T.create(3,1);g.cells=['walk','blocked','walk'];const grid=T.obstacleEdit(g,{col:1,row:0},{mode:'timed',minutes:1,replacement:'walk',note:'Observed in game'},now),m=map('m','1F',{tileGrid:grid,markers:[{...T.center(grid,{col:2,row:0}),kind:'Item',label:'Potion',routeCheckpoint:key('p')}]});
 const run=t=>A.objectiveReachability([r],[m],[],{},[key('p')],{mapId:'m',col:0,row:0},[],T,false,false,t)[0];assert.equal(run(now).steps,2);assert.equal(run(now).validUntil,now+60000);assert.equal(run(now+60000).steps,null);assert.equal(run(now+60000).validUntil,null);assert.equal(run(now).status,'Mapped path available — verify story state');
});
test('private checklist explicitly labels hints and excludes marker coordinates',()=>{
 const r=route(),q=A.objectiveReview([r],[map('one','1F',{privateData:'secret'})],{},T,{query:'Potion'}),s=A.objectiveReviewText(q);assert.match(s,/private objective map review/);assert.match(s,/Exact floor label/);assert.match(s,/not proof/);assert.doesNotMatch(s,/secret/);assert.ok(!JSON.stringify(q).includes('secret'));
});
