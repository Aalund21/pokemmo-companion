'use strict';
(()=>{
const $=id=>document.getElementById(id),base='/api/reader/live/v1/';
let session=null,epoch=0,pollTimer=null,expiryTimer=null,creating=false,fresh=null;
function row(label,value){const d=document.createElement('div');d.className='row';const s=document.createElement('strong');s.textContent=label;d.append(s,document.createTextNode(value));return d}
function status(x){$('pairStatus').textContent=x}
function areaControls(o){const n=V5ReaderAreaHandoff.viewerNavigation(o);$('areaActions').classList.toggle('hide',!n);$('openAreaMap').disabled=!n;$('openAreaGuide').disabled=!n;return n}
function clear(message='No fresh live candidates.'){fresh=null;clearTimeout(expiryTimer);$('readerState').textContent=message;$('area').textContent='Area unknown';$('facts').replaceChildren();areaControls(null)}
function controls(){ $('pair').disabled=!!session||creating;$('revoke').disabled=!session;
 const code=session?.pairCode&&session.pairExpiresAt>Date.now()?session.pairCode:null;$('codeBox').classList.toggle('hide',!code);$('code').textContent=code||''; }
async function request(endpoint,readToken){const c=new AbortController(),timeout=setTimeout(()=>c.abort(),4000);try{const r=await fetch(base+endpoint,{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',headers:{'X-Companion-Reader':'1',...(readToken?{'X-Reader-Token':readToken}:{})},signal:c.signal});if(!r.ok)throw Object.assign(Error('Unavailable'),{status:r.status});return await r.json()}finally{clearTimeout(timeout)}}
function reset(message){epoch++;clearTimeout(pollTimer);session=null;creating=false;clear();controls();status(message)}
function render(o){
 const when=Date.parse(o?.capturedAt),age=Date.now()-when;
 if(!o||!V5ReaderAreaHandoff.fresh(o.capturedAt)||o.scene==='unknown'){clear();return}
 clearTimeout(expiryTimer);fresh=o;
 $('readerState').textContent='Live OCR candidate · not verified';
 $('area').textContent=o.areaLabel||'Area unknown';areaControls(o);
 const facts=[row('Captured',new Date(when).toLocaleTimeString()),row('Scene candidate',o.scene)];
 if(o.areaEvidence)facts.push(row('Area evidence',o.areaEvidence==='explicit-location-label'?'Explicit location label':'Standalone area name'));
 for(const [label,values] of [['Pokémon mentions',o.species],['Items / rewards',o.items],['NPC / trainer mentions',o.people],['Possible events',o.events]])if(values.length)facts.push(row(label,values.join(' · ')));
 if(o.levels.length)facts.push(row('Visible levels',o.levels.map(l=>l.species+' Lv. '+l.level).join(' · ')));
 if(o.caughtSpecies)facts.push(row('Possible catch',o.caughtSpecies));
 if(o.stats){for(const k of ['iv','ev'])if(o.stats[k])facts.push(row(o.stats.species+' · Lv. '+o.stats.level+' · '+k.toUpperCase(),['hp','atk','def','spa','spd','spe'].map(x=>x.toUpperCase()+' '+o.stats[k][x]).join(' · ')))}
 $('facts').replaceChildren(...facts);
 expiryTimer=setTimeout(()=>{if(fresh===o)clear('Live candidate expired; waiting for a fresh frame.')},Math.max(0,V5ReaderAreaHandoff.MAX_AGE+1-age));
}
async function poll(){
 if(!session)return;const s=session,e=epoch;
 try{const r=await request('feed',s.readToken);if(e!==epoch)return;
  if(r.paired){delete s.pairCode;controls();status(r.paused?'Reader paused. Disconnect and pair again.':'Reader paired.');}
  else {status('Waiting for the reader to enter the code.');if(s.pairExpiresAt<=Date.now()){reset('Pairing code expired.');return}}
  if(r.paused)clear('Reader paused.');else render(r.observation);
 }catch(e2){if(e!==epoch)return;if(e2.status===401||e2.status===404||e2.status===410){reset('Pairing disconnected or expired.');return}clear('Reader connection unavailable.');status('Retrying connection…')}
 finally{if(session&&e===epoch)pollTimer=setTimeout(poll,2000)}
}
$('pair').onclick=async()=>{if(session||creating)return;creating=true;controls();const e=++epoch;try{const s=await request('create');if(e!==epoch){void request('revoke',s.readToken).catch(()=>{});return}session=s;status('Enter this code in your live reader.');poll()}catch{if(e===epoch)reset('Unable to create pairing.')}finally{if(e===epoch){creating=false;controls()}}};
$('copy').onclick=async()=>{if(!session?.pairCode)return;try{await navigator.clipboard.writeText(session.pairCode);status('Pairing code copied.')}catch{status('Select and copy the code manually.')}};
$('revoke').onclick=()=>{if(!session)return;const token=session.readToken;reset('Disconnecting…');const e=epoch;void request('revoke',token).then(()=>{if(e===epoch)status('Disconnected. Candidates cleared.')}).catch(()=>{if(e===epoch)status('Disconnected locally; remote candidates expire automatically.')})};
for(const [id,key] of [['openAreaMap','map'],['openAreaGuide','guide']])$(id).onclick=()=>{const n=areaControls(fresh);if(!n)return;window.open(n[key],'_blank','noopener,noreferrer')};
window.addEventListener('pagehide',()=>{if(!session)return;const token=session.readToken;reset('Viewer closed.');void request('revoke',token).catch(()=>{})});
controls();clear();
})();
