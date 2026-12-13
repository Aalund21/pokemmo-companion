const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-private-callout-history');
const at='2026-11-27T13:15:00.000Z';
const row={reportedAt:at,species:'Synthetic Mon',region:'Unova',area:'Route 8'};
const make=(kind='alpha',rows=[row])=>({format:A.FORMAT,kind,source:A.SOURCES[kind],basis:'provider-approved-export',rows});
const routes=[{id:'unova:route-8',region:'Unova',name:'Route 8'},{id:'kanto:route-8',region:'Kanto',name:'Route 8'},{id:'unova:cave',region:'Unova',name:'Named Cave'}];
test('archive imports only minimal explicitly historical facts from approved source types',()=>{
 a.equal(A.packet(make())[0].reportedAt,at);
 for(const edit of [x=>x.rows[0].reporter='not retained',x=>x.rows[0].duplicateCopies=20,x=>x.rows[0].live=true,x=>x.rows[0].reportedAt='2026-11-27 07:15',x=>x.rows[0].reportedAt='2026-02-30T13:15:00.000Z',x=>x.rows[0].reportedAt='2099-01-01T00:00:00.000Z',x=>x.rows[0].region='Somewhere',x=>x.rows[0].species='???',x=>x.source='https://alpha.pokemmotools.org/history?token=x',x=>x.basis='public-page']){const x=structuredClone(make());edit(x);a.throws(()=>A.packet(x))}
});
test('ingestion cannot proceed on an unapproved call or missing profile',async()=>{
 await a.rejects(A.importPacket(null,'synthetic_profile_A',make()),/Explicit review/);
 await a.rejects(A.importPacket(null,'',make(),{approved:true}),/profile ID/);
 await a.rejects(A.clear(null,'synthetic_profile_A'),/Confirm/);
});
test('exact repeat delivery deduplicates; Alpha and Swarm and distinct regions stay separate',()=>{
 const aa=A.packet(make('alpha',[row,{...row,species:'synthetic mon'},{...row,region:'Kanto'},{...row,reportedAt:'2026-11-28T02:31:00.000Z'}]));
 const sw=A.packet(make('swarm')),one=A.merge([],aa),again=A.merge(one.rows,[...aa,...sw]);
 a.equal(one.duplicates,1);a.equal(again.duplicates,4);a.equal(again.added,1);
 const stats=A.summarize(again.rows,routes);
 a.deepEqual(stats.counts,{alpha:3,swarm:1});a.match(stats.units,/not verified spawns/);
 const unova=stats.groups.find(x=>x.kind==='alpha'&&x.region==='Unova');
 a.equal(unova.reportCount,2);a.equal(unova.earliest,at);a.equal(unova.latest,'2026-11-28T02:31:00.000Z');
 a.equal(unova.mapReferenceAreaId,'unova:route-8');a.equal(unova.routingEligible,false);a.equal(unova.current,false);a.equal(unova.verifiedSpawnTile,false);
});
test('subzones require exact unique regional match; do not fall back to the parent',()=>{
 const rows=A.packet(make('alpha',[{...row,subzone:'Unknown Cave'},{...row,subzone:'Named Cave'},row]));
 const q=A.summarize(rows,[...routes,{id:'unova:another-8',region:'Unova',name:'Route 8'}]).groups;
 a.deepEqual(q.map(x=>[x.areaMatch,x.mapReferenceAreaId]),[['unmatched-area',null],['exact-reference-area','unova:cave'],['ambiguous-area',null]]);
});
test('4,651 synthetic dated callouts load without loss or fake matches',()=>{
 const origin=Date.parse(at),rows=Array.from({length:4651},(_,i)=>({...row,reportedAt:new Date(origin+i*60000).toISOString()}));
 const parsed=A.packet(make('swarm',rows)),merged=A.merge([],parsed),q=A.summarize(merged.rows,routes);
 a.equal(merged.added,4651);a.equal(q.counts.swarm,4651);a.equal(q.groups.length,1);a.equal(q.groups[0].routingEligible,false);
 a.equal(A.merge(merged.rows,parsed).duplicates,4651);
 a.throws(()=>A.packet(make('alpha',Array(A.LIMIT+1).fill(row))),/Require/);
});

test('per-spot copy counts stay separate, stable and visible after overlapping re-imports',()=>{
 const later={...row,reportedAt:'2026-11-28T13:15:00.000Z'},a1=A.packet(make('alpha',[row,row,later]));
 const first=A.merge([],a1);
 a.equal(first.added,2);a.equal(first.duplicateCopiesAdded,1);
 const same=A.merge(first.rows,a1);a.equal(same.added,0);a.equal(same.duplicateCopiesAdded,0);
 const often=A.merge(same.rows,A.packet(make('alpha',[row,row,row])));
 a.equal(often.added,0);a.equal(often.duplicateCopiesAdded,1);
 const singles=A.merge(often.rows,A.packet(make('alpha',[row])));
 a.equal(singles.duplicateCopiesAdded,0);
 const g=A.summarize(singles.rows,routes).groups[0];a.equal(g.reportCount,2);a.equal(g.duplicateCopies,2);
 a.equal(A.summarize(A.packet(make()),routes).groups[0].duplicateCopies,0);
});

test('persisted archive validates both legacy and copy-count rows',()=>{const old=A.packet(make()),merged=A.merge([],old).rows;a.equal(A.validateArchive(old),old);a.equal(A.validateArchive(merged),merged);a.deepEqual(A.validateArchive([]),[])});
test('malformed stored archives fail closed instead of hiding or inflating history',()=>{const valid=A.merge([],A.packet(make())).rows[0];for(const bad of [null,false,{},Array(1),[valid,valid],[{...valid,kind:'other'}],[{...valid,source:'https://example.com'}],[{...valid,reportedAt:'bad'}],[{...valid,duplicateCopies:-1}],[{...valid,duplicateCopies:A.LIMIT}],[{...valid,reporter:'private'}]])a.throws(()=>A.validateArchive(bad));});
test('normalized duplicates in persisted archive are not counted twice',()=>{const valid=A.merge([],A.packet(make())).rows[0];a.throws(()=>A.validateArchive([valid,{...valid,species:valid.species.toLowerCase()}]),/Duplicate local archive/);});
