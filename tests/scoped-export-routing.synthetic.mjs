import { createScopedExportRouter } from '../v5-preview/scoped-export-routing.mjs';
function routingTests(factory){
 const t=factory(),digest="a".repeat(64),source={id:"folder",folderApproved:true,exportReadApproved:true};
 const meta={sourceId:"folder",fileId:"file",size:100,modified:1000,observedAt:3000};
 const dpol={metadataDiscoveryApproved:true,automaticExportReadAuthorized:true,quietMs:1000};
 const id=(accountId,characterId)=>({authority:"reviewed-official-export-identity",verified:true,accountId,characterId});
 const part=(kind,identity)=>({kind,identity,schemaReviewed:true,completeReviewed:true});
 const file={sourceId:"folder",fileId:"file",digest,exportedAt:4000,completeReadReviewed:true,exportTimestampReviewed:true,readMode:"automatic",parts:[part("owned-character",id("a","c1")),part("owned-account",id("a",null))]};
 const ctx={now:5000,profiles:[{accountId:"a",characterId:"c1",ownerReviewed:true},{accountId:"a",characterId:"c2",ownerReviewed:true},{accountId:"b",characterId:"c1",ownerReviewed:true}],sources:[source],importAuthorized:true,automaticExportReadAuthorized:true,checkpoints:[],approvals:[],activeProfile:"b"};
 const r=(f=file,c=ctx)=>t.route(f,c),good=r(),committed=t.commitPlan(good,[],{atomicStoreAuthorized:true}).checkpoints;
 const approve={digest,sourceId:"folder",fileId:"file",kind:"owned-character",confirmed:true,expiresAt:6000,accountId:"a",characterId:"c2"};
 const throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["stable metadata",()=>t.discover(meta,{...meta,observedAt:4000},source,dpol).readAllowed],
 ["file changing",()=>!t.discover(meta,{...meta,observedAt:4000,size:101},source,dpol).readAllowed],
 ["quiet period",()=>!t.discover(meta,{...meta,observedAt:3500},source,dpol).readAllowed],
 ["auto permission",()=>!t.discover(meta,{...meta,observedAt:4000},source,{...dpol,automaticExportReadAuthorized:false}).readAllowed],
 ["correct account despite selected profile",()=>good.destinations[0].destination==='["a","c1"]'],
 ["account PC distinct scope",()=>good.destinations[1].destination==='["a",null]'],
 ["same name different account",()=>r({...file,parts:[part("owned-character",id("b","c1"))]}).destinations[0].destination==='["b","c1"]'],
 ["missing identity holds",()=>r({...file,parts:[part("owned-character",null)]}).reason==="confirm-export-owner"],
 ["exact file approval",()=>r({...file,parts:[part("owned-character",null)]},{...ctx,approvals:[approve]}).destinations[0].destination==='["a","c2"]'],
 ["approval cannot reuse digest",()=>r({...file,digest:"b".repeat(64),parts:[part("owned-character",null)]},{...ctx,approvals:[approve]}).status==="hold"],
 ["approval expires",()=>r({...file,parts:[part("owned-character",null)]},{...ctx,now:7000,approvals:[approve]}).status==="hold"],
 ["conflicting approval",()=>r(file,{...ctx,approvals:[approve]}).reason==="ownership-conflict"],
 ["unknown profile",()=>r({...file,parts:[part("owned-character",id("a","other"))]}).status==="hold"],
 ["folder binding conflict",()=>r(file,{...ctx,sources:[{...source,accountId:"b"}]}).reason==="source-owner-conflict"],
 ["mixed account rejected",()=>r({...file,parts:[file.parts[0],part("owned-account",id("b",null))]}).reason==="mixed-account-ownership"],
 ["auto route disabled",()=>r(file,{...ctx,automaticExportReadAuthorized:false}).status==="hold"],
 ["manual approved allowed",()=>r({...file,readMode:"manual"},{...ctx,automaticExportReadAuthorized:false}).status==="ready-for-atomic-import"],
 ["reference no character",()=>r({...file,parts:[part("strings",null)]}).destinations[0].destination==="reference"],
 ["story not inferred",()=>r({...file,parts:[part("story",id("a","c1"))]}).reason==="progress-export-not-verified"],
 ["dex not inferred",()=>r({...file,parts:[part("pokedex",id("a","c1"))]}).reason==="progress-export-not-verified"],
 ["duplicate export",()=>r(file,{...ctx,checkpoints:committed}).status==="duplicate"],
 ["old export held",()=>r({...file,digest:"b".repeat(64),exportedAt:3999},{...ctx,checkpoints:committed}).reason==="stale-or-out-of-order-export"],
 ["atomic commit revision",()=>committed.length===2&&committed.every(x=>x.revision===1)],
 ["race conflict",()=>throws(()=>t.commitPlan(good,committed,{atomicStoreAuthorized:true}))],
 ["no unauthorized commit",()=>throws(()=>t.commitPlan(good,[],{}))],
 ["mixed character progress held",()=>r({...file,parts:[file.parts[0],part("encounters",id("a","c2"))]}).reason==="mixed-character-ownership"],
 ["unreviewed export time held",()=>r({...file,exportTimestampReviewed:false}).status==="hold"],
 ["no write from route",()=>!good.writes],
 ["inherited kind held",()=>r({...file,parts:[part("constructor",id("a","c1"))]}).reason==="unsupported-or-ambiguous-part"],
 ["mixed unsupported atomic hold",()=>r({...file,parts:[file.parts[0],part("unknown",null)]}).destinations.length===0]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Scoped export routing: '+routingTests(createScopedExportRouter)+' checks passed');
