(function(){
'use strict';
const A=V5ReferenceHistory,P=V5PatchReview;
let loaded=null,owner=null,loading=false,error='',result=null,epoch=0;
const current=()=>String(state.current),version=()=>V().drafts.patchReviewV5?.currentVersion??null;
async function refresh(){
 const key=current(),seq=++epoch;owner=key;loaded=null;loading=true;error='';result=null;
 try{const rows=await A.read(globalThis.indexedDB,key);if(seq===epoch&&current()===key)loaded=rows}
 catch(e){if(seq===epoch)error=e.message}
 finally{if(seq===epoch){loading=false;if(current()===key)rerender()}}
}
const rowList=()=>loaded||[];
function panel(){
 if(owner!==current()){owner=current();loaded=null;result=null;error='';loading=false;void refresh()}
 const rows=rowList(),options=rows.map(x=>[x.snapshot.version,x.snapshot.version]),active=version();
 const controls='<p>Current recorded game version: '+esc(active||'Not recorded')+'. Set it in Game update review before capturing an export. Confirm the imported tables actually belong to that version.</p><button type="button" data-ref-history-action="refresh">Refresh archive</button><button type="button" data-ref-history-action="capture" '+(!active||loading?'disabled':'')+'>Archive current imported reference</button><label class="vfield">Add a previously saved reference baseline<input type="file" id="v5-ref-history-import" accept=".json,application/json" '+(loading?'disabled':'')+'></label>';
 return section('Reference version history','Private selected-field snapshots, separate from live game imports.')+
 card('Local archive','<p>Up to five reference versions per local trainer scope, with a combined 40 MB cap. Uses IndexedDB, not profile localStorage. The archive contains selected species, moves and items only; not a full original export or a restorable game import. Keep original exports and downloaded baselines. No automatic deletion or network access.</p>'+controls+(loading?'<p role="status">Loading local archive…</p>':'')+(error?'<p role="alert">'+esc(error)+'</p>':'')+rows.map(x=>'<details><summary>'+esc(x.snapshot.version+' · '+x.at)+'</summary><p>'+esc(Object.entries(x.counts).map(([k,n])=>k+': '+n).join(' · '))+'</p><button type="button" data-ref-history-action="export" data-version="'+esc(x.snapshot.version)+'">Export private baseline</button><button type="button" data-ref-history-action="remove" data-version="'+esc(x.snapshot.version)+'">Remove archived version</button></details>').join('')+(!loading&&!rows.length?'<p>No versions saved yet.</p>':''))+
 card('Compare retained versions',rows.length<2?'<p>Archive at least two distinct versions.</p>':'<form data-ref-history-compare="1">'+select('before','Earlier reference',options,result?.before||options[0][0])+select('after','Later reference',options,result?.after||options.at(-1)[0])+'<button type="submit">Compare archived references</button></form>'+(result?'<p>'+esc(result.before+' → '+result.after+' · '+result.changes.length+' changed records. '+result.notice)+'</p>'+P.referenceImpact(result).map(g=>'<p>'+esc(P.areas[g.category].label+' · '+g.count+' records')+'</p>').join('')+result.changes.slice(0,75).map(x=>{const detail=A.recordDetail(rows,result.before,result.after,x.kind,x.id);const subset=(v)=>v===null?null:x.change==='modified'?Object.fromEntries(x.fields.map(k=>[k,Object.hasOwn(v,k)?v[k]:'[not present]'])):v;return '<details><summary>'+esc(x.kind+' #'+x.id+' '+(x.name||'')+' · '+x.change)+'</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify({before:subset(detail.before),after:subset(detail.after)},null,2))+'</pre></details>'}).join('')+(result.changes.length>75?'<p>First 75 records shown. Download complete change index.</p>':'')+'<button type="button" data-ref-history-action="diff">Export comparison index</button>':''))+
 card('Recovery boundaries','<p>Archive comparisons do not switch active tables, change the observed game version, overwrite personal progress or certify old mechanics. For actual restoration, reimport the original official export after backing up the current data. An archived selected-field baseline cannot be used as a complete game export.</p>');
}
async function mutate(fn){
 if(loading)throw Error('Wait for the current local archive operation');
 const key=current();loading=true;error='';result=null;const seq=++epoch;rerender();
 try{const r=await fn(key);if(seq===epoch&&current()===key)loaded=r.history}
 catch(e){if(seq===epoch)error=e.message}
 finally{if(seq===epoch){loading=false;if(current()===key)rerender()}}
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ref-history-action]');if(!b)return;try{
 const action=b.dataset.refHistoryAction,v=b.dataset.version;
 if(action==='refresh'){if(!loading)await refresh();return}
 if(owner!==current()||loading)throw Error('Refresh the current archive first');
 if(action==='capture'){const game=version();if(!game)throw Error('Record game version first');if(!confirm('Confirm current official reference tables belong to '+game+'?'))return;const snapshot=P.snapshot(game,{species:v5Data('species'),moves:v5Data('moves'),items:v5Data('items')});await mutate(key=>A.save(globalThis.indexedDB,key,snapshot,new Date().toISOString()));return}
 if(action==='remove'){if(!confirm('Remove this local selected-field archive? Export it first if needed. Active game data remains unchanged.'))return;await mutate(key=>A.deleteVersion(globalThis.indexedDB,key,v));return}
 const data=action==='diff'?result:rowList().find(x=>x.snapshot.version===v)?.snapshot;if(!data)throw Error('Archive or comparison missing');
 if(confirm('Save this private reference file locally?'))downloadText(action==='diff'?'reference-comparison.json':'reference-baseline.json',JSON.stringify(data,null,2),'application/json');
 }catch(err){alert(err.message)}});
document.addEventListener('change',async e=>{if(e.target.id!=='v5-ref-history-import')return;const file=e.target.files?.[0],key=current();if(!file)return;try{if(file.size>40*1024*1024)throw Error('File exceeds archive limit');const raw=JSON.parse(await file.text());if(current()!==key||owner!==key)throw Error('Profile changed; select file again');const snapshot=A.normalize(raw);if(!confirm('Archive baseline labeled '+snapshot.version+'? No live data will be changed.'))return;await mutate(k=>A.save(globalThis.indexedDB,k,snapshot,new Date().toISOString()))}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.refHistoryCompare)return;e.preventDefault();try{if(owner!==current()||loading)throw Error('Refresh current archive');const v=formData(e.target);result=A.compare(rowList(),v.before,v.after);rerender()}catch(err){alert(err.message)}});
moduleTabs.Settings.push('Reference history');renderers['Reference history']=panel;
})();
