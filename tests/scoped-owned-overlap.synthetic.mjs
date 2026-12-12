import { inspectOwnedStorageOverlap } from '../v5-preview/scoped-owned-overlap.mjs';
import core from '../v5-preview/v5-core.js';
function overlapTests(inspect,core){
 const p=id=>({object_id:id,species_id:132,species_name:"Ditto",ivs:"31/0/0/0/0/31",evs:"0/0/0/0/0/0",private:"never exposed"});
 const raw={pc:[p("private-a"),p("private-b")],party:[p("private-a")],accountPC:[p("private-b"),p("private-c")]};
 const r=inspect(raw,core),f=(x)=>inspect(x,core),throws=g=>{try{g();return false}catch{return true}};
 const tests=[
 ["actual core counts",()=>r.uniqueRecords===3&&r.duplicateEntries===2],
 ["separate overlap patterns",()=>r.overlapPatterns["pc+party"]===1&&r.overlapPatterns["pc+accountPC"]===1],
 ["shared ownership ambiguous",()=>r.ambiguousShared===1&&r.status==="ownership-review-required"],
 ["no silent partial routing",()=>!r.mayRouteWithoutDuplicateReview],
 ["same section duplicate",()=>f({...raw,pc:[p("private-a"),p("private-a")]}).repeatWithinSection===1],
 ["three way overlap",()=>f({pc:[p("a")],party:[p("a")],accountPC:[p("a")]}).overlapPatterns["pc+party+accountPC"]===1],
 ["different stats detected",()=>f({...raw,party:[{...p("private-a"),ivs:"0/0/0/0/0/31"}]}).conflictingStats===1],
 ["no overlap",()=>f({pc:[p("a")],party:[],accountPC:[p("b")]}).mayRouteWithoutDuplicateReview],
 ["unique counts",()=>r.uniquePersonal===0&&r.uniqueAccount===1],
 ["invalid export refused",()=>throws(()=>f({pc:[],party:[]}))],
 ["no raw IDs or extras",()=>!JSON.stringify(r).includes("private-")&&!JSON.stringify(r).includes("never exposed")],
 ["no writes",()=>!r.writes&&!r.identitiesPublished]
 ];for(const [n,g] of tests)if(!g())throw Error(n);return tests.length;
}
console.log('Owned overlap: '+overlapTests(inspectOwnedStorageOverlap,core)+' checks passed');
