const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),D=require('../v5-starter-dex.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const req=(r,i)=>R.pokemonRewardRequests(rs,r,i);
test('31 source-listed Pokémon request rewards across 21 areas preserve canonical data',()=>{
 const before=JSON.stringify(rs),areas=new Set();let count=0,named=0;
 for(const r of rs)for(const i of r.items)for(const q of req(r.id,i.id)){count++;areas.add(r.id);a.ok(q.source.startsWith('https://'));if(q.species.length)named++;}
 a.equal(count,31);a.equal(areas.size,21);a.equal(named,7);a.equal(JSON.stringify(rs),before);
});
test('level gains, exact trade inputs, gender and seasonal forms stay distinct',()=>{
 a.equal(req('unova:icirrus-city','exp')[0].kind,'level-gain');a.ok(req('unova:icirrus-city','king')[0].condition.includes('99 levels since met'));
 a.deepEqual(req('johto:blackthorn-city','smoke-ball')[0].species,['Dragonair']);a.ok(req('johto:blackthorn-city','smoke-ball')[0].condition.includes('female'));
 a.equal(req('johto:olivine-city','cheri')[0].kind,'trade');a.deepEqual(req('johto:olivine-city','cheri')[0].species,['Krabby']);
 a.equal(req('unova:route-6','leaf-reward')[0].kind,'forms');a.equal(req('unova:route-6','leaf-reward')[0].rewardIdentityUnverified,true);a.equal(req('sinnoh:pastoria-city','macho-brace')[0].kind,'gender');
 a.deepEqual(req('unova:village-bridge','dive-ball')[0].species,[]);
});
test('stale source, duplicate or modified item suppresses request',()=>{
 const r=rs.find(x=>x.id==='unova:route-6');
 a.deepEqual(R.pokemonRewardRequests([...rs,r],r.id,'leaf-reward'),[]);
 a.deepEqual(R.pokemonRewardRequests(rs.map(x=>x===r?{...r,items:r.items.map(i=>i.id==='leaf-reward'?{...i,location:'changed'}:i)}:x),r.id,'leaf-reward'),[]);
});
test('only the exact disputed Deerling request stays available without asserting the item reward',()=>{
 const route=rs.find(x=>x.id==='unova:route-6'),item=route.items.find(i=>i.id==='leaf-reward');
 const changed=fields=>rs.map(x=>x===route?{...x,items:x.items.map(i=>i===item?{...i,...fields}:i)}:x);
 for(const fields of [{availabilityDisputed:false},{kind:'item'},{name:'Moon Stone'},{location:'incorrect'},{reportedUnavailable:true}])a.deepEqual(R.pokemonRewardRequests(changed(fields),route.id,item.id),[]);
 a.equal(R.acquisition(rs,'Leaf Stone').some(x=>x.route.id===route.id&&x.item.id==='leaf-reward'),false);
 const other=rs.find(x=>x.id==='johto:blackthorn-city');a.deepEqual(R.pokemonRewardRequests(rs.map(x=>x===other?{...x,items:x.items.map(i=>i.id==='smoke-ball'?{...i,identityUnknown:true,availabilityDisputed:true}:i)}:x),other.id,'smoke-ball'),[]);
});
test('request shortcut validates current area and exact requested species',()=>{
 const r=rs.find(x=>x.id==='unova:route-6'),calls=[];let listener;
 const panel=rewardFixture({A:R,rs:rs,esc:String,L:(u,t)=>t,document:{addEventListener(_,fn){listener=fn}},sub:'Route library',prefs:()=>({id:r.id}),window:{v5OpenRequestedSpecies:n=>calls.push(n)}}).pokemonRewardRequestPanel;
 a.ok(panel(r,{id:'leaf-reward'}).includes('all seasonal Deerling forms'));a.ok(panel(r,{id:'leaf-reward'}).includes('Find Deerling in Pokédex'));a.ok(panel(r,{id:'leaf-reward'}).includes('Reward identity is disputed')); 
 const click=v=>listener({target:{closest:s=>s==='[data-pokemon-reward-species]'?{dataset:{pokemonRewardSpecies:JSON.stringify(v)}}:null}});
 click([r.id,'leaf-reward','Deerling']);click([r.id,'leaf-reward','Sawsbuck']);click(['sinnoh:pastoria-city','macho-brace','Combee']);a.deepEqual(calls,['Deerling']);
});
test('national Pokédex handoff clears filters and never edits dex collection',()=>{
 const ui=read('v5-starter-dex-ui.js'),s=ui.indexOf('window.v5OpenNationalSpecies='),e=ui.indexOf('function breedingPanel',s),window={},calls=[],u={query:'old',region:'Kanto',method:'Surf',generation:'1',evidence:'local',completion:'pending',page:4,selected:1},dex={1:{seen:true}};
 const selected=new Function('window','index','D','prefs','save','go','state','let openSpecies;'+ui.slice(s,e)+';return ()=>openSpecies;')(window,()=>new Map([[585,{id:585,name:'Deerling'}],[586,{id:586,name:'Sawsbuck'}]]),D,()=>u,()=>calls.push('save'),(...x)=>calls.push(x),{current:'Synthetic'});
 a.equal(window.v5OpenRequestedSpecies('Deerling'),true);a.deepEqual(selected(),{owner:'Synthetic',id:585});a.deepEqual(u,{query:'Deerling',region:'',method:'',generation:'all',evidence:'all',completion:'all',eggGroup:'',typeFirst:'',typeSecond:'',tier:'',page:0,selected:585});a.deepEqual(calls,['save',['Adventure','Find Pokémon']]);
 a.equal(window.v5OpenRequestedSpecies('Deer'),false);a.equal(window.v5OpenNationalSpecies(586,'Deerling'),false);a.equal(window.v5OpenNationalSpecies('585','Deerling'),false);a.equal(window.v5OpenNationalSpecies(585,'deerling'),false);a.deepEqual(calls,['save',['Adventure','Find Pokémon']]);a.equal(window.v5OpenNationalSpecies(586,'Sawsbuck'),true);a.equal(u.selected,586);a.deepEqual(dex,{1:{seen:true}});
});
