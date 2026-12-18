'use strict';
/* Profile-local workspace and complete mapping review backup lifecycle. */
const V5AtlasGroundWorkspace=function({A,T,getProfile,getSectionDrafts,setSectionDrafts,setGraphDraft,clearTileResult,clearFitResult,clearNavPreview,clearMultiNavPreview,groundGraphLinks,groundWorkspaceRoute,groundWorkspaceKey,groundFieldKey,groundObjectKey,groundPassageStorageKey,groundDecisionKey,groundProgressKey,groundItineraryKey,groundFieldRecords,groundObjectRecords,groundPassageRecords,groundDecisionRecords,groundProgressRecords,groundSavedItinerary,storage,esc,details,downloadText,rerender,notify,confirmChange}){
function currentGroundWorkspace(){
 const inputs=getSectionDrafts().owner===getProfile()?getSectionDrafts().inputs:new Map();
 return A.groundWorkspaceRecord(groundWorkspaceRoute,[...inputs].map(([patchId,input])=>({patchId,input})),[...groundGraphLinks().values()],T);
}
function restoreGroundWorkspace(raw,name){
 if(getProfile()!==name)throw Error('Profile changed during workspace restore');
 const q=A.groundWorkspaceValidate(groundWorkspaceRoute,raw,T);
 // Replace only after validation succeeds; clear derived previews and fits.
 setSectionDrafts({owner:name,inputs:new Map(q.calibrations.map(x=>[x.patchId,x.input]))});
 setGraphDraft({owner:name,links:new Map(q.links.map(x=>[JSON.stringify([x.firstId,x.secondId].sort()),{firstId:x.firstId,secondId:x.secondId,anchors:x.anchors}]))});
 clearTileResult();clearFitResult();
}
function groundWorkspacePanel(){
 const inputs=getSectionDrafts().owner===getProfile()?getSectionDrafts().inputs:new Map(),links=groundGraphLinks();
 let saved='Not saved in this browser';try{const raw=storage.getItem(groundWorkspaceKey(getProfile()));if(raw){const q=A.groundWorkspaceValidate(groundWorkspaceRoute,JSON.parse(raw),T);saved=q.calibrations.length+' saved calibrations · '+q.links.length+' saved alignment edges';}}catch(err){saved='Saved workspace needs review: '+err.message;}
 return details('Calibration workspace save / restore','<p>Save input evidence and staged alignment edges for this profile on this browser, or export a portable JSON workspace. Restoring recalculates diagnostics and does not import a map, activate routing or change the profile backup. The file contains traced source geometry signatures and no raw images.</p><p>'+esc(inputs.size+' current calibrations · '+links.size+' current edges · '+saved)+'</p><div class="actions"><button type="button" data-ground-workspace-action="save">Save locally</button><button type="button" data-ground-workspace-action="load">Restore saved workspace</button><button type="button" data-ground-workspace-action="export">Export workspace JSON</button></div><form data-ground-workspace-import="1"><label>Workspace JSON file<input type="file" name="workspace" accept=".json,application/json" required></label><label class="check"><input type="checkbox" name="confirmed" required>Replace current calibration and staged alignment drafts only</label><button type="submit">Import workspace</button></form>','v5-ground-workspace');
}


function groundFullBackup(){
 return A.groundReviewBackupValidate(groundWorkspaceRoute,{format:'pokemmo-v5-ground-review-backup',version:1,routeId:groundWorkspaceRoute,workspace:currentGroundWorkspace(),fields:groundFieldRecords(),objects:groundObjectRecords(),passages:groundPassageRecords(),decisions:groundDecisionRecords(),progress:groundProgressRecords(),itinerary:groundSavedItinerary()},T);
}
function groundFullBackupSummary(x){const z=x.summary;return z.calibrations+' calibrations · '+z.alignmentEdges+' staged edges · '+z.fields+' terrain records · '+z.objects+' object observations · '+z.passages+' passages · '+z.decisions+' review decisions · '+z.progress+' progress records · '+(z.itinerary?'itinerary included':'no itinerary')+' · '+(z.staleFields+z.staleObjects+z.staleDecisions+z.stalePassages+z.staleProgress)+' stale evidence records'+(z.graphIssue?' · Graph needs review: '+z.graphIssue:'');}
function groundFullBackupPanel(){
 let status;try{status=groundFullBackupSummary(groundFullBackup());}catch(err){status='Current backup needs review: '+err.message;}
 return details('Complete mapping review backup','<p>Portable local backup of all current mapping review collections. Restore replaces these collections for the selected profile, not the active atlas, main profile or raw images. A stale itinerary blocks export or restore until corrected or removed. Restore calibration drafts before exporting if they were saved separately.</p><p>'+esc(status)+'</p><button type="button" data-ground-full-export="1">Export complete mapping review backup</button><form data-ground-full-import="1"><label>Complete review backup JSON<input type="file" name="backup" accept=".json,application/json" required></label><label class="check"><input type="checkbox" name="confirmed" required>Replace all mapping review records for this profile</label><button type="submit">Review and restore backup</button></form>','v5-ground-full-backup');
}


function workspaceAction(e){const b=e.target.closest('[data-ground-workspace-action]');if(!b)return;try{
 const name=getProfile(),action=b.dataset.groundWorkspaceAction,key=groundWorkspaceKey(name);
 if(action==='save'){const q=currentGroundWorkspace();if(storage.getItem(key)&&!confirmChange('Replace this browser’s saved calibration workspace?'))return;storage.setItem(key,JSON.stringify(q));rerender();}
 else if(action==='load'){const raw=storage.getItem(key);if(!raw)throw Error('No saved workspace for this profile');if(!confirmChange('Replace current calibration and alignment drafts with the saved workspace?'))return;restoreGroundWorkspace(JSON.parse(raw),name);rerender();}
 else if(action==='export')downloadText('pokemmo-ground-workspace.json',JSON.stringify(currentGroundWorkspace(),null,2),'application/json');
 }catch(err){notify(err.message);}}
async function workspaceImport(e){if(!e.target.dataset.groundWorkspaceImport)return;e.preventDefault();const name=getProfile();try{const file=e.target.elements.workspace.files[0];if(!e.target.elements.confirmed.checked||!file||file.size>1024*1024)throw Error('Confirm replacement and choose a workspace JSON under 1 MB');const raw=JSON.parse(await file.text());restoreGroundWorkspace(raw,name);rerender();}catch(err){notify(err.message);}}
async function fullImport(e){if(!e.target.dataset.groundFullImport)return;e.preventDefault();const name=getProfile();try{const file=e.target.elements.backup.files[0];if(!file||file.size>16*1024*1024||!e.target.elements.confirmed.checked)throw Error('Confirm replacement and select a JSON backup under 16 MB');const raw=JSON.parse(await file.text());if(name!==getProfile())throw Error('Profile changed during import');const x=A.groundReviewBackupValidate(groundWorkspaceRoute,raw,T),b=x.backup;if(!confirmChange('Replace mapping review records for this profile? '+groundFullBackupSummary(x)))return;
 const entries=[[groundWorkspaceKey(name),b.workspace],[groundFieldKey(name),b.fields],[groundObjectKey(name),b.objects],[groundPassageStorageKey(name),b.passages],[groundDecisionKey(name),b.decisions],[groundProgressKey(name),b.progress],[groundItineraryKey(name),b.itinerary]].map(([k,v])=>[k,JSON.stringify(v)]);
 A.groundReviewStorageReplace(storage,entries);restoreGroundWorkspace(b.workspace,name);clearNavPreview();clearMultiNavPreview();rerender();
 }catch(err){notify(err.message);}}
return {currentGroundWorkspace,restoreGroundWorkspace,groundWorkspacePanel,groundFullBackup,groundFullBackupSummary,groundFullBackupPanel,workspaceAction,workspaceImport,fullImport};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasGroundWorkspace;
