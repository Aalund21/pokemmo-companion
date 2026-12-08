// Full-size synthetic workload: operation counts are deterministic; timing is
// informational only. No private exports or claims about actual encounters.
const test=require('node:test'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),D=require('../v5-starter-dex.js');
test('649-species reference workload avoids repeated acquisition, evolution and filter setup',()=>{
 const names=Array.from({length:649},(_,i)=>'Synthetic species '+(i+1)),n=names.length;
 let edges=0;
 const species=names.map((name,i)=>{const id=i+1,evolutions=i%3!==2&&i+1<n?[{id:id+1,name:names[i+1],type:'LEVEL',val:20}]:[];return {id,name,obtainable:true,locations:[{location_name:'Synthetic area',region_name:'Kanto',type:'Grass'}],egg_groups:[i%2?'Field':'Grass'],get evolutions(){edges++;return evolutions}}});
 const I=D.build(names,species,[]),directory=new Map(),owned=[],dex={};
 const filters=D.createSearchReferenceOptions(),completion=D.createCompletionLookup(),evolution=D.createEvolutionAcquisitionLookup();
 let lookups=0,metadata=0;
 const countedDirectory={get(key){lookups++;return directory.get(key)}};
 const meta=id=>{metadata++;return {groups:species[id-1].egg_groups}};
 const interactions=20;
 const cached=(i)=>{const c=completion(I,countedDirectory,dex),e=evolution(species[1+i%200*3],species,owned,dex),f=filters(I,meta);return {c,e,f}};
 const fresh=(i)=>{const c=D.completionDirectory(I,countedDirectory,dex),e=D.evolutionAcquisition(species[1+i%200*3],species,owned,dex),f=D.createSearchReferenceOptions()(I,meta);return {c,e,f}};
 // Warm the current snapshots; compare equal work and identical outputs after
 // each in-place tracker change. Measure each path independently.
 const first=cached(0);assert.equal(first.c.counts.total,n);assert.deepEqual(first.f.eggGroups,['Field','Grass']);
 edges=lookups=metadata=0;
 let cachedMs=0,freshMs=0,cachedCounts={edges:0,lookups:0,metadata:0},freshCounts={edges:0,lookups:0,metadata:0};
 for(let i=0;i<interactions;i++){
  dex[i+1]={seen:true,ot:i%2===0};
  edges=lookups=metadata=0;let t=performance.now();const a=cached(i);cachedMs+=performance.now()-t;
  cachedCounts.edges+=edges;cachedCounts.lookups+=lookups;cachedCounts.metadata+=metadata;
  edges=lookups=metadata=0;t=performance.now();const b=fresh(i);freshMs+=performance.now()-t;
  freshCounts.edges+=edges;freshCounts.lookups+=lookups;freshCounts.metadata+=metadata;
  assert.deepEqual(a,b);assert.equal(a.c.counts.ot,Math.ceil((i+1)/2));assert.equal(a.c.counts.seen,Math.floor((i+1)/2));
 }
 assert.deepEqual(cachedCounts,{edges:0,lookups:0,metadata:0});
 assert.equal(freshCounts.lookups,n*interactions);assert.equal(freshCounts.metadata,n*interactions);assert.ok(freshCounts.edges>=n*interactions);
 console.log('Synthetic reference workload '+JSON.stringify({species:n,interactions,cachedCounts,freshCounts,cachedMs:Math.round(cachedMs*10)/10,freshMs:Math.round(freshMs*10)/10}));
});
