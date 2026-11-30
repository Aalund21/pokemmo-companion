/* Isolated synthetic browser workflow. Never reads the offline companion's storage. */
'use strict';
window.createTestClient=(token=null)=>V5SyncClient.localClient(location.origin,{token,browserTest:true});
let client=null,reviewed=null,busy=false;
const el=id=>document.getElementById(id),status=s=>{el('status').textContent=s};
const pass='synthetic browser fixture only';
function profile(){return {format:'pokemmo-v5-profile',version:1,trainer:'Synthetic browser trainer',createdAt:'2026-01-01T00:00:00Z',profile:{checks:{},dex:{},custom:[],v4:{tasks:[{note:el('note').value}]}},official:{}}}
function clearReview(){reviewed=null;el('review-status').textContent='';}
function reset(){client?.disconnect();client=null;clearReview();el('devices').replaceChildren();el('invitation').textContent='';el('token').value='';el('invite-input').value='';}
async function refresh(){if(!client?.linked())throw Error('Connect a test device first');const rows=await client.devices();el('devices').replaceChildren(...rows.map(d=>{const li=document.createElement('li');li.textContent=d.name+(d.current?' (current)':'');if(!d.current){const b=document.createElement('button');b.textContent='Revoke test device';b.dataset.device=d.deviceId;b.addEventListener('click',()=>run(async()=>{await client.revoke(d.deviceId,true);await refresh();status('Test device revoked.')}));li.append(' ',b)}return li}));}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){if(client&&!client.linked())reset();status(e.message||'Test operation failed.')}finally{busy=false}}
el('attach').onclick=()=>run(async()=>{const token=el('token').value;reset();client=createTestClient(token);await refresh();status('Connected test device.');});
el('link').onclick=()=>run(async()=>{const code=el('invite-input').value;reset();client=createTestClient();await client.enroll(code,'Synthetic browser device');await refresh();status('Linked new test device.');});
el('disconnect').onclick=()=>{if(busy)return;reset();status('Disconnected.');};
el('refresh').onclick=()=>run(async()=>{await refresh();status('Device list refreshed.');});
el('invite').onclick=()=>run(async()=>{if(!client?.linked())throw Error('Connect a test device first');const r=await client.enrollment();el('invitation').textContent=r.code;status('Test invitation generated.');});
el('cancel').onclick=()=>run(async()=>{if(!client?.linked())throw Error('Connect a test device first');await client.cancelEnrollments();el('invitation').textContent='';status('Test invitations cancelled.');});
el('note').oninput=clearReview;
el('review').onclick=()=>run(async()=>{if(!client?.linked())throw Error('Connect a test device first');clearReview();reviewed=await client.review(profile(),pass);el('review-status').textContent=reviewed.plan+' · version '+reviewed.version;status('Synthetic snapshot reviewed.');});
el('upload').onclick=()=>run(async()=>{if(!client?.linked()||!reviewed)throw Error('Review the synthetic snapshot first');const r=reviewed;clearReview();const result=await client.upload(profile(),pass,r,true);status('Synthetic snapshot uploaded · version '+result.version);});
