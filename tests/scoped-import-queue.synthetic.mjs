import { createScopedImportQueue } from '../v5-preview/scoped-import-queue.mjs';
import core from '../v5-preview/v5-core.js';
function queueTests(factory,core){
 const t=factory(),owner="local",source={id:"folder",folderApproved:true,exportReadApproved:true},profiles=[{accountId:"a",characterId:"c1",ownerReviewed:true},{accountId:"a",characterId:"c2",ownerReviewed:true},{accountId:"b",characterId:"c1",ownerReviewed:true}];
 const p=id=>({object_id:id,species_id:132,species_name:"Ditto",ivs:"31/0/0/0/0/31",evs:"0/0/0/0/0/0"});
 const norm=core.owned({pc:[p("p")],party:[],accountPC:[p("s")]});
 const candidate={sourceId:"folder",fileId:"f",digest:"a".repeat(64),exportedAt:1000,completeReadReviewed:true,exportTimestampReviewed:true,readMode:"manual"};
 const ctx={owner,now:2000,localOwnerReviewed:true,profiles,sources:[source],importAuthorized:true,payloadDigestBindingReviewed:true,atomicStoreAuthorized:true};
 const empty=t.initial(owner),go=(s,a,c=ctx)=>t.transition(s,{expectedRevision:s.revision,...a},c),stage={type:"stage-owned",id:"q",candidate,normalized:norm};
 const staged=go(empty,stage).state,confirm={type:"confirm-owner",id:"q",digest:candidate.digest,accountId:"a",characterId:"c1",confirmed:true,expiresAt:5000};
 const confirmed=go(staged,confirm).state,committed=go(confirmed,{type:"commit",id:"q"});
 const v=t.accountView(committed.state,"a","c1",ctx);
 const tests=[
 ["hold before owner",()=>!go(staged,{type:"commit",id:"q"}).ok],
 ["manual confirm exact digest",()=>!go(staged,{...confirm,digest:"b".repeat(64)}).ok],
 ["unknown owner",()=>!go(staged,{...confirm,characterId:"no"}).ok],
 ["approval immutable owner",()=>!go(confirmed,{...confirm,characterId:"c2"}).ok],
 ["expiry",()=>!go(confirmed,{type:"commit",id:"q"},{...ctx,now:6000}).ok],
 ["revision race",()=>!go(confirmed,{type:"commit",id:"q",expectedRevision:0}).ok],
 ["other local owner",()=>!go(confirmed,{type:"commit",id:"q"},{...ctx,owner:"other"}).ok],
 ["atomic payload and checkpoint",()=>committed.ok&&committed.state.checkpoints.length===2&&committed.state.payloads.length===2],
 ["no unauthorized atomic store",()=>!go(confirmed,{type:"commit",id:"q"},{...ctx,atomicStoreAuthorized:false}).ok],
 ["separate views",()=>v.personal.records[0].object_id==="p"&&v.shared.records[0].object_id==="s"],
 ["second character shares only account pc",()=>{const z=t.accountView(committed.state,"a","c2",ctx);return z.personal===null&&z.shared.records.length===1}],
 ["other account empty",()=>t.accountView(committed.state,"b","c1",ctx).shared===null],
 ["no silent progression",()=>!v.progressInferred],
 ["digest binding required",()=>!go(empty,stage,{...ctx,payloadDigestBindingReviewed:false}).ok],
 ["no auto without permission",()=>!go(empty,{...stage,candidate:{...candidate,readMode:"automatic"}}).ok],
 ["discard leaves existing data",()=>go(staged,{type:"discard",id:"q"}).state.payloads.length===0],
 ["same digest other owner denied",()=>{const q=go(committed.state,stage).state;const c=go(q,{...confirm,accountId:"b"}).state;return go(c,{type:"commit",id:"q"}).reason==="previously-imported-digest-owner-conflict"}],
 ["same digest duplicate",()=>{const q=go(committed.state,stage).state;const c=go(q,confirm).state;return go(c,{type:"commit",id:"q"}).status==="duplicate"}],
 ["old export held",()=>{const q=go(committed.state,{...stage,candidate:{...candidate,digest:"c".repeat(64),exportedAt:999}}).state;const c=go(q,{...confirm,digest:"c".repeat(64)}).state;return !go(c,{type:"commit",id:"q"}).ok}],
 ["shared transfer conflicts not double counted",()=>{const q=go(committed.state,{...stage,candidate:{...candidate,digest:"d".repeat(64),exportedAt:1500},normalized:core.owned({pc:[p("new")],party:[],accountPC:[p("p")]})}).state;const c=go(q,{...confirm,digest:"d".repeat(64),characterId:"c2"}).state;const z=go(c,{type:"commit",id:"q"});const v=t.accountView(z.state,"a","c1",ctx);return z.ok&&z.conflictCount===1&&v.personal.records.length===0&&v.shared.records.length===0&&!v.complete}],
 ["immutable prior",()=>empty.pending.length===0&&staged.payloads.length===0]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Scoped import queue: '+queueTests(createScopedImportQueue,core)+' checks passed');
