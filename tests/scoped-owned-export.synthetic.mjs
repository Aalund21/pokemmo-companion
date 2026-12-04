import { partitionOwnedExport } from '../v5-preview/scoped-owned-export.mjs';
import core from '../v5-preview/v5-core.js';
function partitionTests(partition,core){
 const p=id=>({object_id:id,species_id:132,species_name:"Ditto",ivs:"31/0/0/0/0/31",evs:"0/0/0/0/0/0",unreviewed_private_field:"not copied"});
 const raw={pc:[p("pc")],party:[p("party")],accountPC:[p("shared")],battleBox:{example:["pc"]}};
 const norm=core.owned(raw),r=partition(norm);
 const tests=[
 ["actual core normalizer",()=>r.status==="partitioned"],
 ["character storage",()=>r.parts[0].records.map(x=>x.object_id).join(",")==="pc,party"],
 ["account PC separated",()=>r.parts[1].records[0].object_id==="shared"&&r.parts[1].records.length===1],
 ["battle box not silently imported",()=>r.battleBoxRequiresReview],
 ["duplicate across PC categories held",()=>partition(core.owned({...raw,accountPC:[p("pc")]})).status==="hold"],
 ["duplicate within category held",()=>partition(core.owned({...raw,pc:[p("pc"),p("pc")]})).status==="hold"],
 ["empty complete account section preserved",()=>partition(core.owned({...raw,accountPC:[]})).parts[1].records.length===0],
 ["count mismatch held",()=>partition({...norm,rawCounts:{...norm.rawCounts,pc:5}}).status==="hold"],
 ["unknown location held",()=>partition({...norm,records:norm.records.map(x=>x.object_id==="pc"?{...x,location:"box-2",locations:["box-2"]}:x)}).status==="hold"],
 ["no raw extras",()=>!JSON.stringify(r).includes("unreviewed_private_field")],
 ["no story or dex inference",()=>!r.pokedexProgressInferred&&!r.storyProgressInferred],
 ["no owner or box assumption",()=>!r.identityInferred&&!r.boxMembershipInferred],
 ["no writes",()=>!r.writes]
 ];for(const [name,f] of tests)if(!f())throw Error(name);return tests.length;
}
console.log('Scoped owned export: '+partitionTests(partitionOwnedExport,core)+' checks passed');
