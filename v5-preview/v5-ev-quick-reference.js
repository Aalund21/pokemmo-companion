/* Compact EV reference; local imported data takes priority. No encounter simulation or live game access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5EVQuickReference=api})(globalThis,function(){
'use strict';
const stats=[['hp','HP','Pomeg'],['attack','Attack','Kelpsy'],['defense','Defense','Qualot'],['sp_attack','Sp. Atk','Hondew'],['sp_defense','Sp. Def','Grepa'],['speed','Speed','Tamato']];
const short={hp:'hp',attack:'atk',defense:'def',sp_attack:'spa',sp_defense:'spd',speed:'spe'};
function reduction(current,target){
 if(!Number.isInteger(current)||current<0||current>252||!Number.isInteger(target)||target<0||target>252)return null;
 const count=Math.ceil(Math.max(0,current-target)/10),after=Math.max(0,current-count*10);
 return {count,after,overshoot:count>0&&after<target,missing:Math.max(0,target-after)};
}
function leads(stat,region,imported,core,fallback){
 if(!stats.some(s=>s[0]===stat))return [];
 if(Array.isArray(imported))return core.evSpots(imported,stat,region,true,true).slice(0,6).map(x=>({...x,source:'Imported reference',note:'Verify actual pool and access'}));
 if(region!=='Unova'&&region!=='')return [];
 return (fallback?.entries||[]).filter(x=>x.stat===short[stat]).slice(0,6).map(x=>({species:x.species,region:'Unova',place:x.areaId.split(':')[1].replace(/-/g,' '),areaId:x.areaId,size:x.hordeSize,total:x.hordeSize*x.evPerDefeat,method:x.habitat,season:x.seasons.join(', '),source:'Community lead',note:x.note,urls:x.sourceUrls}));
}
return {stats,reduction,leads};
});
(function(){
'use strict';
if(typeof document==='undefined'||typeof renderers==='undefined')return;
const E=V5EVQuickReference,old=renderers['EV locations'];
const css='<style>.evq{display:grid;gap:6px}.evq-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);border-top:1px solid var(--border);gap:8px;padding:8px 0}.evq-fields{display:grid;grid-template-columns:1fr 1fr;gap:4px}.evq-fields label{font-size:11px;min-width:0}.evq-fields input{min-width:0;width:100%;padding:5px;font-size:16px}.evq-berry{display:flex;align-items:center;gap:4px}.evq-berry [data-item-art]{flex-shrink:0}.evq-row small{display:block}.evq-leads{display:grid;gap:3px}.evq-leads a{overflow-wrap:anywhere}.evq-result{font-size:12px}.evq-warn{color:#e6a456}.evq-header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:8px;font-weight:700;font-size:12px}.evq-row button{padding:5px;font-size:12px;min-height:36px}.evq-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.evq-controls select{width:auto;max-width:100%}</style>';
const stateFor=()=>V().ui.evQuickV5??={region:'Unova',current:Array(6).fill(''),target:Array(6).fill('')};
function panel(){
 const u=stateFor(),data=v5Data('species'),region=regions.includes(u.region)?u.region:'Unova',current=Array.isArray(u.current)?u.current:[],target=Array.isArray(u.target)?u.target:[];
 const rows=E.stats.map(([k,label,berry],i)=>{
 const icon=V().ui.externalArtworkV5!==false&&typeof V5ItemArtNames!=='undefined'?V5ArtworkSources.itemMarkup(V5ArtworkSources.itemReference(berry+' Berry',V5ItemArtNames),32):'';
 const places=E.leads(k,region,data,V5Core,typeof V5UnovaHordeReference==='undefined'?null:V5UnovaHordeReference);
 const c=current[i]??'',t=target[i]??'';
 return '<div class="evq-row"><div><b>'+esc(label)+'</b><div class="evq-berry">'+icon+'<span>'+esc(berry)+' Berry</span></div><div class="evq-fields"><label>Current<input type="number" min="0" max="252" data-evq="'+i+':current" value="'+esc(c)+'"></label><label>Target<input type="number" min="0" max="252" data-evq="'+i+':target" value="'+esc(t)+'"></label></div><div data-evq-result="'+i+'" class="evq-result"></div></div><div class="evq-leads">'+(places.length?places.slice(0,2).map(x=>'<div><b>'+esc(x.species)+' · '+x.total+' EV</b><small>'+esc(x.place+' · '+x.size+'× · '+(x.method||''))+'</small><small>'+esc(x.source+' · '+(x.season||'Season unknown'))+'</small>'+(x.areaId?'<button type="button" data-evq-area="'+esc(x.areaId)+'">Area</button>':'')+(x.urls?.length?'<small>'+L(x.urls[0],'Reference')+'</small>':'')+'</div>').join(''):'<small>No reviewed '+esc(region)+' lead for this stat in the available data.</small>')+'</div></div>';
 }).join('');
 queueMicrotask(()=>{if(sub==='EV locations')update()});
 return css+card('EV quick reference','<div data-ev-quick-reference class="evq"><p>Enter the actual EVs and desired spread. Berry counts assume up to 10 EV removed per berry; verify the resulting EVs before training.</p><div class="evq-controls"><label>Region <select data-evq-region>'+regions.map(r=>'<option '+(r===region?'selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label><small>'+ (data?'Using imported reference data.':'Using reviewed community leads where available; no import required.')+'</small></div><div class="evq-header"><span>EV reduction</span><span>Horde training leads</span></div>'+rows+'<p data-evq-total></p><div class="flex">'+btn('go','Berry farming','Workshop|Farming')+btn('go','Market reference','World|Market')+'</div><small>Horde values are base estimates if all listed Pokémon are defeated. Not guaranteed composition, access or current yield. Missing leads are shown honestly; use full filters below for imported records.</small></div>');
}
function update(){
 const u=stateFor();let totals=[0,0],all=true;
 E.stats.forEach((s,i)=>{const c=u.current?.[i],t=u.target?.[i],v=c!==''&&t!==''&&c!=null&&t!=null?E.reduction(Number(c),Number(t)):null,n=document.querySelector('[data-evq-result="'+i+'"]');if(!v){all=false;if(n)n.textContent='Enter both EV values';return}totals[0]+=Number(c);totals[1]+=Number(t);if(n){n.textContent=v.count+(v.count===1?' berry':' berries')+' · after '+v.after+' EV'+(v.overshoot?' · retrain '+v.missing+' EV':v.missing?' · train '+v.missing+' EV':'');n.classList.toggle('evq-warn',v.overshoot)}});
 const total=document.querySelector('[data-evq-total]');if(total){total.textContent=all?'Current '+totals[0]+'/510 · Target '+totals[1]+'/510'+(totals.some(x=>x>510)?' · Invalid spread: total exceeds 510':''):'Complete all six rows to check the total EV cap.'}
}
document.addEventListener('input',e=>{const k=e.target.dataset.evq;if(sub!=='EV locations'||!k)return;const [i,field]=k.split(':'),u=stateFor();if(!['current','target'].includes(field)||!Number.isInteger(+i)||+i<0||+i>5)return;(u[field]??=Array(6).fill(''))[+i]=e.target.value;save();update()});
document.addEventListener('change',e=>{if(sub==='EV locations'&&e.target.hasAttribute('data-evq-region')&&regions.includes(e.target.value)){stateFor().region=e.target.value;save();rerender()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-evq-area]');if(sub==='EV locations'&&b&&V5Routes.some(r=>r.id===b.dataset.evqArea))window.v5OpenAreaWorkspace?.(b.dataset.evqArea)});
if(typeof old==='function')renderers['EV locations']=()=>panel()+old();
})();
