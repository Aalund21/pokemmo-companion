const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),D=require('../v5-starter-dex.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),start=html.indexOf('const names='),end=html.indexOf('const regions=',start);
const names=new Function(html.slice(start,end)+'return names')(),routes=new Function(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+';return V5Routes')();
test('all 649 national names are searchable without any import or progress',()=>{
 const I=D.build(names,[],routes);
 assert.equal(D.coverage(I).national,649);assert.equal(D.coverage(I).imported,0);
 assert.equal(D.search(I,{query:'#025'})[0].name,'Pikachu');assert.equal(D.search(I,{query:'649'})[0].name,'Genesect');
 assert.equal(D.search(I,{query:'farfetchd'})[0].id,83);assert.equal(D.search(I,{query:'Nidoran♀'})[0].id,29);
 assert.equal(D.search(I,{generation:'5'}).length,156);
 assert.equal(D.search(I,{query:'Pikachu'})[0].obtainable,null);
});
test('named source evidence only; no encounter invented from aggregate counts',()=>{
 const I=D.build(names,[],routes),q=D.search(I,{query:'Remoraid',method:'Surfing',region:'Hoenn'});
 assert.equal(q.length,1);assert.ok(q[0].hints.length>0);assert.ok(q[0].hints.every(x=>x.source&&x.condition.includes('Lure')));
 assert.equal(D.search(I,{query:'Pikachu',evidence:'local'}).length,0);
 assert.equal(D.coverage(I).namedEncounters,5);
});
test('imported internal identity resolves by unique name; separate region and method must match the same encounter',()=>{
 const p={id:12345,name:'Pikachu',obtainable:true,locations:[{region_name:'Kanto',location_name:'Forest',type:'Grass'},{region_name:'Hoenn',location_name:'Water',type:'Surfing'}]};
 const I=D.build(names,[p],[]);
 assert.equal(I.get(25).imported,p);assert.equal(I.get(25).obtainable,true);
 assert.equal(D.search(I,{region:'Kanto',method:'Surfing'}).length,0);
 assert.equal(D.search(I,{region:'Hoenn',method:'Surfing'}).length,1);
 assert.equal(D.build(names,[p,{...p,id:23456}],[]).get(25).imported,null);
 assert.equal(D.build(names,[p,{...p,name:'Raichu'}],[]).get(25).imported,null);
});
test('compact encounter card separates listed single and horde probabilities, without guessing enum or unavailable rates',()=>{
 const row=(where,rate,more={})=>({region_name:'Kanto',location_name:where,type:'Grass',rarity_day:rate,...more});
 const r=D.resultEncounterAreas([row('Grass route','5%'),row('Horde route','60%',{is_horde_5x:true}),row('Enum route',99),row('Swarm route','100%',{is_swarm:true}),row('Never listed', '0%')]);
 assert.equal(r.single.area,'Grass route');assert.equal(r.single.rate.percent,5);
 assert.equal(r.multi.area,'Horde route');assert.equal(r.multi.rate.percent,60);assert.deepEqual(r.multi.hordes,[5]);
 assert.equal(r.hasMulti,true);
 const lead=D.resultEncounterAreas([row('No percentage',4,{is_horde_3x:true})]);
 assert.deepEqual(lead,{single:null,multi:{area:'No percentage',region:'Kanto',rate:null},hasMulti:true});
 assert.deepEqual(D.resultEncounterAreas([row('Unavailable','0%')]),{single:null,multi:null,hasMulti:false});
});

test('optimized search preserves legacy filter semantics and order across imported and lure encounters',()=>{
 const imports=[{id:12345,name:'Pikachu',obtainable:true,locations:[{region_name:'Kanto',type:'Grass'},{region_name:'Hoenn',type:'Surfing'}]},{id:12346,name:'Raichu',locations:[{region_name:'Hoenn',type:'Grass'}]},{id:12347,name:'Remoraid',locations:[]}];
 const I=D.build(names,imports,routes),norm=D.norm;
 const legacy=({query='',generation='all',region='',method='',evidence='all'})=>{
  const q=String(query).trim(),numeric=/^#?\d+$/.test(q),key=norm(q);
  return [...I.values()].filter(p=>{
   if(generation!=='all'&&p.generation!==Number(generation))return false;
   if(q&&(numeric?p.id!==Number(q.replace(/^#/,'')):!norm(p.name).includes(key)))return false;
   if(evidence==='imported'&&!p.imported||evidence==='unresolved'&&(p.locations.length||p.hints.length)||evidence==='local'&&!(p.locations.length||p.hints.length))return false;
   if(region||method){const rows=[...p.locations.map(l=>({region:l.region_name,method:l.type})),...p.hints];if(!rows.some(l=>(!region||norm(l.region)===norm(region))&&(!method||norm(l.method).includes(norm(method)))))return false}
   return true;
  });
 };
 for(const query of ['', 'PIKA', '#025','649','Nidoran♀','Farfetch’d','999'])for(const generation of ['all','1','5'])for(const region of ['', 'KANTO',' Hoenn '])for(const method of ['', 'surf','Grass'])for(const evidence of ['all','imported','local','unresolved']){
  const filters={query,generation,region,method,evidence};assert.deepEqual(D.search(I,filters).map(p=>p.id),legacy(filters).map(p=>p.id),JSON.stringify(filters));
 }
});

test('evolution lookup preserves source fallbacks, ambiguity and order across reference snapshots',()=>{
 const records=[{id:10,name:'Unique'},{id:20,name:'First'},{id:20,name:'Duplicate'},{id:20,name:'Third'},{id:30,name:''},{id:40,name:'Shared'},{id:41,name:'Shared'}];
 const edges=[{id:10,name:'Old name'},{id:20,name:'Ambiguous fallback'},{id:999,name:'Unknown fallback'},null,{id:'10',name:'String ID fallback'},{id:30,name:'Do not replace blank unique name'},{id:40},{id:41},{id:20,name:'Ambiguous fallback'}];
 const legacy=(rows)=>[...new Set(edges.flatMap(e=>{const matches=rows.filter(y=>Number.isInteger(e?.id)&&y.id===e.id);return [matches.length===1?matches[0].name:e?.name].filter(n=>typeof n==='string'&&n.trim())}))];
 const first=D.uniqueEvolutionLookup(records),second=records.map(p=>p.id===10?{...p,name:'Updated reference'}:p);
 assert.deepEqual(D.evolutionNames(edges,first),legacy(records));
 assert.equal(first.get(20),null);
 assert.deepEqual(D.evolutionNames(edges,D.uniqueEvolutionLookup(second)),legacy(second));
 assert.deepEqual(D.evolutionNames(edges,first),legacy(records));
 assert.deepEqual(D.evolutionNames([],D.uniqueEvolutionLookup([])),[]);
});

test('detail reference lookup reuses only the current snapshot and keeps prior first-ID semantics',()=>{
 const R=require('../v5-reference.js');let builds=0;
 const get=D.createDetailReferenceLookup((...args)=>{builds++;return R.index(...args)});
 const species=[{id:4,name:'First'},{id:4,name:'Duplicate'},{id:9,name:'Other'}],items=[{id:7,name:'Stone'}],moves=[{id:8,name:'Original move'}];
 const initial=get(species,items,moves);
 assert.equal(get(species,items,moves),initial);
 assert.equal(builds,1);
 assert.equal(initial.sp.get(4).name,'First');
 assert.equal(R.evolutionText({type:'ITEM',val:7},initial),'Use Stone');
 assert.equal(R.evolutionText({type:'LEVEL_WITH_SKILL',val:8},initial),'Level up knowing Original move');
 const updatedSpecies=[{id:4,name:'New species'}],updatedItems=[{id:7,name:'New item'}],updatedMoves=[{id:8,name:'New move'}];
 assert.equal(get(updatedSpecies,items,moves).sp.get(4).name,'New species');
 assert.equal(get(updatedSpecies,updatedItems,moves).it.get(7).name,'New item');
 assert.equal(get(updatedSpecies,updatedItems,updatedMoves).mv.get(8).name,'New move');
 assert.equal(builds,4);
 assert.equal(initial.sp.get(4).name,'First');
 assert.notEqual(get(species,items,moves),initial);
 assert.equal(builds,5);
 assert.throws(()=>get(species,[{id:7,name:'One'},{id:7,name:'Two'}],moves),/Invalid or duplicate reference ID/);
});

test('Find Pokémon reference filter options are reused, immutable, and refreshed on reference change',()=>{
 const get=D.createSearchReferenceOptions();
 const row=(id,locations=[],hints=[],imported=null)=>({id,locations,hints,imported});
 const a=new Map([[1,row(1)],[2,row(2,[{location_name:'Route'}],[],{id:2})],[3,row(3)]]);
 let calls=0;const meta=id=>{calls++;return {groups:id===1?['Field','Grass']:id===2?['Grass']:['Water 1','Field']}};
 const before=get(a,meta);
 assert.deepEqual(before.eggGroups,['Field','Grass','Water 1']);
 assert.deepEqual(before.coverage,D.coverage(a));
 for(let i=0;i<10;i++)assert.equal(get(a,meta),before);
 assert.equal(calls,3);
 assert.ok(Object.isFrozen(before)&&Object.isFrozen(before.eggGroups)&&Object.isFrozen(before.coverage));
 const b=new Map([[1,row(1,[],[{area:'Other'}])]]);
 const after=get(b,id=>({groups:['Mineral']}));
 assert.deepEqual(after.eggGroups,['Mineral']);assert.deepEqual(after.coverage,D.coverage(b));
 assert.notEqual(after,before);assert.deepEqual(before.eggGroups,['Field','Grass','Water 1']);
});

test('completion lookup reuses static evidence while always reading fresh character status',()=>{
 const get=D.createCompletionLookup();
 const first={id:101,name:'First',imported:{id:9001,evolutions:[{id:9002,name:'Second'}]},obtainable:true,locations:[{location_name:'Forest'}],hints:[]};
 const second={id:102,name:'Second',imported:{id:9002,evolutions:[]},obtainable:true,locations:[],hints:[]};
 const unresolved={id:103,name:'Unknown',imported:null,obtainable:null,locations:[],hints:[]};
 const I=new Map([[101,first],[102,second],[103,unresolved]]),source=new Map([['second',[{method:'gift',record:{id:'gift'}}]]]);
 let reads=0;const directory={get(key){reads++;return source.get(key)}};
 const dex={9001:{seen:true},9002:{ot:true}};
 const a=get(I,directory,dex);assert.deepEqual(a,D.completionDirectory(I,source,dex));assert.equal(reads,3);
 assert.deepEqual(a.rows.get(102).methods,['gift','evolution']);
 dex[9001].ot=true;delete dex[9002];
 const b=get(I,directory,dex);assert.deepEqual(b,D.completionDirectory(I,source,dex));assert.equal(b.rows.get(101).status,'ot');assert.equal(b.rows.get(102).status,'unmarked');assert.equal(a.rows.get(102).status,'ot');assert.equal(reads,3);
 a.rows.get(102).methods.push('untrusted');a.counts.ot=99;
 const c=get(I,directory,{9002:{seen:true}});assert.equal(c.rows.get(102).status,'seen');assert.equal(c.counts.ot,0);assert.deepEqual(c.rows.get(102).methods,['gift','evolution']);assert.equal(reads,3);
 const changed=new Map([[101,first],[103,unresolved]]);assert.deepEqual(get(changed,directory,dex),D.completionDirectory(changed,source,dex));assert.equal(reads,5);
 const noGifts=new Map();assert.deepEqual(get(I,noGifts,dex),D.completionDirectory(I,noGifts,dex));assert.deepEqual(get(I,noGifts,dex).rows.get(102).methods,['evolution']);
});

test('evolution acquisition graph reuse preserves live owned status, ambiguity and safe result isolation',()=>{
 const get=D.createEvolutionAcquisitionLookup();
 const first={id:91,name:'First',evolutions:[{id:92,name:'Second',type:'LEVEL',val:10},{id:92,name:'Second',type:'ITEM',val:11}],egg_groups:['Field']},second={id:92,name:'Second',evolutions:[]};
 const all=[first,second],owned=[{object_id:'a',species_id:91,species_name:'First',location:'pc',form_id:0,level:9}],dex={91:{ot:true}};
 let reads=0;const wrapped=first.evolutions;Object.defineProperty(first,'evolutions',{get(){reads++;return wrapped}});
 const a=get(second,all,owned,dex);assert.equal(a.paths[0].ownedCount,1);assert.equal(a.paths[0].ot,true);const coldReads=reads;assert.ok(coldReads>0);
 const expected=D.evolutionAcquisition(second,all,owned,dex);assert.deepEqual(a,expected);const initialReads=reads;
 owned[0].shiny=true;dex[91].ot=false;
 const b=get(second,all,owned,dex);assert.equal(b.paths[0].protectedCount,1);assert.equal(b.paths[0].ot,false);assert.equal(reads,initialReads);
 a.paths[0].steps[0].methods[0].val=999;a.paths[0].steps[0].fromName='Corrupt';
 const c=get(second,all,owned,dex,{consumedIds:['a']});assert.equal(c.paths[0].ownedCount,0);assert.equal(c.paths[0].steps[0].methods[0].val,10);assert.equal(c.paths[0].steps[0].fromName,'First');assert.equal(reads,initialReads);
 assert.equal(get(second,[...all,{...second}],owned,dex).status,'unresolved');
 assert.equal(get(null,all,owned,dex).status,'unresolved');
 assert.equal(get(second,null,owned,dex).status,'unresolved');
 assert.deepEqual(get(second,all,owned,dex),D.evolutionAcquisition(second,all,owned,dex));
});

test('learnset and linked species maps reuse the current reference snapshot without changing ID behavior',()=>{
 let builds=0;const lookup=D.createReferenceMapLookup(rows=>{builds++;return new Map(rows.map(m=>[m.id,m]))});
 const moves=[{id:1,name:'First'},{id:1,name:'Last'},{id:2,name:'Other'}];
 const first=lookup(moves);assert.deepEqual(first,new Map(moves.map(m=>[m.id,m])));assert.equal(first.get(1).name,'Last');
 for(let i=0;i<20;i++)assert.equal(lookup(moves),first);assert.equal(builds,1);
 const updated=[{id:1,name:'Updated'}];assert.equal(lookup(updated).get(1).name,'Updated');assert.equal(lookup(updated).has(2),false);assert.equal(builds,2);
 assert.equal(lookup([]).size,0);assert.equal(builds,3);
 const species=D.createReferenceMapLookup(I=>new Map([...I.values()].filter(x=>x.imported).map(x=>[x.imported.id,x])));
 const index=new Map([[1,{id:1,imported:{id:9001}}],[2,{id:2,imported:null}]]);const linked=species(index);
 assert.equal(linked.get(9001).id,1);assert.equal(linked.size,1);assert.equal(species(index),linked);assert.equal(species(new Map()).size,0);
});


test('opt-in Pokédex search matches displayed public encounters without converting them to local evidence',()=>{
 const I=D.build(names,[],[]);
 for(const [name,region,method] of [['Bulbasaur','Kanto','Tall Grass'],['Jigglypuff','Unova','Shaking Grass'],['Psyduck','Sinnoh','Surf'],['Shroomish','Hoenn','Tall Grass'],['Totodile','Johto','Tall Grass']]){
  const f={query:name,region,method};
  assert.equal(D.search(I,f).length,0);
  assert.equal(D.search(I,{...f,includePublicEncounters:true})[0]?.name,name);
  assert.equal(D.search(I,{...f,includePublicEncounters:true,evidence:'local'}).length,0);
  assert.equal(D.search(I,{...f,includePublicEncounters:true,evidence:'unresolved'})[0]?.name,name);
 }
 const p={id:9001,name:'Bulbasaur',locations:[{region_name:'Hoenn',type:'Tall Grass'},{region_name:'Kanto',type:'Surf'}]},J=D.build(names,[p],[]);
 assert.equal(D.search(J,{query:'Bulbasaur',region:'Kanto',method:'Tall Grass',includePublicEncounters:true}).length,0);
 assert.equal(D.search(J,{query:'Bulbasaur',region:'Kanto',method:'Surf',includePublicEncounters:true,evidence:'local'})[0]?.name,'Bulbasaur');
 const H=D.build(names,[],[{id:'synthetic',region:'Hoenn',name:'Synthetic',encounterSectors:[{name:'test',lure:[{species:'Bulbasaur',method:'Surf'}]}]}]);
 assert.equal(D.search(H,{query:'Bulbasaur',region:'Kanto',method:'Tall Grass',includePublicEncounters:true,evidence:'local'}).length,0);
 assert.equal(D.search(H,{query:'Bulbasaur',region:'Hoenn',method:'Surf',includePublicEncounters:true,evidence:'local'})[0]?.name,'Bulbasaur');
});


test('Pokédex comparisons do not rank mixed stat sources and visibly identify National BST rank beside imported stats',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../v5-starter-dex-ui.js'),'utf8');
 const between=(a,b)=>{const from=src.indexOf(a),to=src.indexOf(b,from);assert.ok(from>=0&&to>from);return src.slice(from,to)};
 const stats=between('const dexBaseStats=','function speciesStatSummary('),preview=between('function resultPreview(','const tierChoices='),compare=between('function compareSpeciesName(','document.addEventListener(\'input\',e=>{const panel=e.target.closest(\'[data-dex-comparison]\')');
 const render=new Function('D',stats+preview+compare+`
 const I=new Map(),refs=new Map();
 const V5DexNationalSummary={get:id=>refs.get(id),baseStatRank:id=>({rank:87,count:649,total:528})};
 const index=()=>I,v5DexTrackerMeta=()=>({typing:{types:['water']},types:['water'],groups:[],ratio:null});
 const window={v5DexTrackerMeta},V5DexDetail={types:[],defense:()=>[]};
 const esc=v=>String(v),resultArt=()=>'',speciesTypeChips=()=>'',shinyTierTag=()=>'',compactAbilityButton=()=>'',speciesMatchups=()=>'',resultTraining=()=>'',progressMarkup=()=>'',v5GenderIcon=()=>'',dexEgg=()=>'';
 return (left,right)=>{
  I.set(1,{id:1,name:'Left',imported:left.imported});I.set(2,{id:2,name:'Right',imported:right.imported});refs.set(1,{stats:left.national});refs.set(2,{stats:right.national});
  const output={},panel={querySelector:q=>q.includes('left')?{value:'Left'}:q.includes('right')?{value:'Right'}:output};
  refreshComparison(panel);return {comparison:output.innerHTML,preview:resultPreview(I.get(1))};
 };`)(D);
 const source=(n,imported=false)=>({national:Array(6).fill(n),imported:imported?{stats:Object.fromEntries(['hp','attack','defense','sp_attack','sp_defense','speed'].map(k=>[k,n]))}:null});
 const high=source(100),low=source(90),highLocal=source(100,true),lowLocal=source(90,true);
 const winners=s=>(s.match(/data-dex-compare-higher/g)||[]).length;
 for(const [a,b] of [[highLocal,low],[high,lowLocal]]){
  const x=render(a,b);assert.equal(winners(x.comparison),0);assert.match(x.comparison,/data-dex-compare-source-note/);assert.doesNotMatch(x.comparison,/aria-label="[^"]*, higher"/);
 }
 for(const [a,b] of [[high,low],[highLocal,lowLocal]]){const x=render(a,b);assert.equal(winners(x.comparison),7);assert.doesNotMatch(x.comparison,/data-dex-compare-source-note/);}
 assert.equal(winners(render(low,low).comparison),0);
 const partial={...lowLocal,imported:{stats:{hp:90}}},p=render(highLocal,partial);assert.equal(winners(p.comparison),1);assert.match(p.comparison,/>—<\/td>/);
 assert.match(render(highLocal,low).preview,/data-dex-bst-reference>BST #87\*/);assert.doesNotMatch(render(high,low).preview,/data-dex-bst-reference/);
 assert.match(src,/BST rank uses National stats, not imported stats/);
});
