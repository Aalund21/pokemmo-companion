const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-seasonal-archive.js');
test('seasonal edition guide archive preserves distinct historical identities and named wisp evidence',()=>{
 const x=A.archive(),f=[...x.lny.raids,...x.lny.masters,...x.halloween.fights];assert.equal(f.length,33);assert.equal(new Set(f.map(y=>y.id)).size,33);assert.equal(x.lny.raids.length,13);assert.equal(x.lny.masters.length,12);assert.equal(x.halloween.fights.length,8);assert.equal(x.halloween.wisps.reduce((n,w)=>n+w.areas.length,0),107);assert.equal(x.halloween.wisps.reduce((n,w)=>n+w.reported,0),108);assert.equal(x.halloween.wisps.find(w=>w.region==='Unova').areas.filter(a=>a.sharedChapter).length,2);assert.equal(x.lny.raids.find(y=>y.name==='Sky Shaymin').areas.length,1);assert(x.lny.masters.every(y=>x.lny.raids.some(z=>z.name===y.relatedRaid)));x.lny.raids.pop();assert.equal(A.archive().lny.raids.length,13);
});
test('archive rendering appends reference only and leaves timer and profile state alone',()=>{
 const renderers={'Raid reference':()=>'<current-reference/>'},profile={ui:{},drafts:{}},upcoming=()=>[],schedules41=()=>[];const c={renderers,V:()=>profile,upcoming,schedules41,esc:String,card:(n,h)=>n+h,details:(n,h)=>n+h,L:(u,l)=>l+' '+u};vm.runInNewContext(fs.readFileSync(require.resolve('../v5-seasonal-archive.js'),'utf8'),c);const h=renderers['Raid reference']();assert.match(h,/<current-reference\/>/);assert.match(h,/Lunar New Year 2025/);assert.match(h,/Halloween 2024/);assert.match(h,/107 named area references vs 108 reported wisps/);assert.match(h,/player-specific/i);assert.equal(c.upcoming,upcoming);assert.equal(c.schedules41,schedules41);assert.deepEqual(profile,{ui:{},drafts:{}});
});

test('historical seasonal area links preserve approach notes and require unique regional matches',()=>{
 const T=require('../v5-reference.js'),routes=[{id:'a',region:'Kanto',name:'Route 7'},{id:'b',region:'Unova',name:'Route 7'},{id:'c',region:'Kanto',name:'Berry Forest'}];
 assert.equal(A.areaLink(routes,'Kanto','Route 7 (Surf listed)',T),'a');assert.equal(A.areaLink(routes,'Unova','Route 7',T),'b');assert.equal(A.areaLink(routes,'Kanto','Berry Forest (Three Island)',T),'c');assert.equal(A.areaLink(routes,'Kanto','Berry Forest, Three Island',T),null);assert.equal(A.areaLink([...routes,{id:'d',region:'Kanto',name:'Route 7'}],'Kanto','Route 7',T),null);assert.equal(A.areaLink(routes,'Johto','Route 7',T),null);
 const renderers={'Raid reference':()=>'<current-reference/>'},profile={ui:{},drafts:{}},c={renderers,V5Routes:routes,V5Reference:T,V:()=>profile,esc:String,card:(n,h)=>n+h,details:(n,h)=>n+h,L:(u,l)=>l+' '+u};vm.runInNewContext(fs.readFileSync(require.resolve('../v5-seasonal-archive.js'),'utf8'),c);const h=renderers['Raid reference']();assert.match(h,/data-seasonal-area="a"/);assert.match(h,/Exact area link unavailable/);assert.match(h,/historical event approaches are not verified current access/);assert.deepEqual(profile,{ui:{},drafts:{}});
});

test('recovered Sevii aliases resolve four historical raid references without guessing other qualifiers',()=>{
 const T=require('../v5-reference.js'),path=require('node:path'),rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 const data=A.archive(),wisps=data.halloween.wisps.flatMap(w=>w.areas.map(x=>A.areaLink(rows,w.region,x.name,T)));
 assert.equal(wisps.length,107);assert.ok(wisps.every(Boolean));
 const areas=[...data.lny.raids,...data.halloween.fights].flatMap(x=>x.areas),resolved=areas.filter(x=>A.areaLink(rows,x.region,x.reference,T));
 assert.equal(areas.length,97);assert.equal(resolved.length,92);
 assert.equal(A.areaLink(rows,'Kanto','Water Path, Six Island (Surf listed)',T),'kanto:water-path');
 assert.equal(A.areaLink(rows,'Kanto','Sevault Canyon, Seven Island',T),'kanto:sevault-canyon');
 assert.equal(A.areaLink(rows,'Kanto','Water Path, Seven Island',T),null);
 assert.equal(A.areaLink(rows,'Johto','Water Path, Six Island',T),null);
 assert.equal(A.areaLink([...rows,{id:'duplicate',region:'Kanto',name:'Water Path'}],'Kanto','Water Path, Six Island',T),null);
 assert.equal(A.areaLink(rows,'Hoenn','Petalburg area (Woods in contemporaneous report)',T),null);
});
