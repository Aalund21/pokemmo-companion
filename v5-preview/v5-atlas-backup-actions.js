'use strict';
/* User-confirmed encrypted atlas transfers. The format/crypto remain in the transfer and backup modules. */
const V5AtlasBackupActions=function({A,getBackup,getState,isOwner,isBusy,setBusy,readRows,countRows,cross,regionAccessPrefs,getRegions,sealSmallAtlas,sealLargeAtlas,inspectAtlasBackup,prepareAtlasRestore,insertEmptyAtlas,deleteInsertedAtlas,promptText,confirmChange,notify,downloadText,downloadLarge,commitState,applyRestoredMaps}){
 const current=name=>{if(getState().current!==name)throw Error('Profile changed')};
 const signature=(backup,v)=>JSON.stringify([backup.evidenceKeys.map(k=>v.drafts?.[k]??null),v.recognitionV5?.screenshots??[]]);
 async function exportWithFormat(large){
  if(isBusy()||!isOwner())return;
  setBusy(true);const name=getState().current;
  try{
   const phrase=promptText(large?'Choose a large atlas passphrase (12+ characters)':'Choose an atlas encryption passphrase (12+ characters)');
   if(phrase===null)return;
   if(phrase.length<12||promptText('Confirm passphrase')!==phrase)throw Error('Passphrases differ or too short');
   const rows=await readRows(name);current(name);
   const links=JSON.parse(JSON.stringify(cross().links)),flyMaps=regionAccessPrefs().flyMaps.slice();
   const encrypted=await (large?sealLargeAtlas:sealSmallAtlas)(rows,links,flyMaps,phrase);
   current(name);
   if(large)downloadLarge(encrypted);else downloadText('pokemmo-v5-encrypted-atlas.json',JSON.stringify(encrypted),'application/json');
  }catch(e){notify(e.message)}finally{setBusy(false)}
 }
 async function restoreAtlas(file){
  if(isBusy()||!isOwner())return;
  setBusy(true);const name=getState().current;let inserted=[];
  try{
   const large=await inspectAtlasBackup(file);current(name);
   if((await countRows(name))!==0)throw Error('Restore to an empty trainer atlas');
   current(name);
   const phrase=promptText('Enter atlas passphrase');if(phrase===null)return;
   const {r,records}=await prepareAtlasRestore(file,large,phrase,name);current(name);
   const backup=getBackup(),profile=getState().profiles[name]?.v4||{},evidence=backup.remapProfileEvidence(profile.drafts||{},profile.recognitionV5,r,A),evidenceSignature=signature(backup,profile);
   if(!confirmChange('Restore '+records.length+' private maps? '+r.skipped+' stale connections omitted ('+r.skippedRecorded+' recording-linked passages require review). '+evidence.counts.remapped+' profile evidence links remapped; '+evidence.unresolved+' retained but unresolved (missing maps '+evidence.counts.missingMap+', changed grids '+evidence.counts.staleGrid+', missing sources '+evidence.counts.missingSource+', unversioned '+evidence.counts.unversioned+'). Existing atlas connection and Fly preferences replaced.'))return;
   await insertEmptyAtlas(records,name);inserted=records.map(m=>m.id);current(name);
   const next=JSON.parse(JSON.stringify(getState())),v=next.profiles[name].v4??={};v.drafts??={};v.ui??={};
   if(signature(backup,v)!==evidenceSignature)throw Error('Profile evidence changed during restore; review again');
   const reviewed=backup.remapProfileEvidence(v.drafts,v.recognitionV5,r,A);
   for(const k of backup.evidenceKeys)if(Object.hasOwn(reviewed.drafts,k))v.drafts[k]=reviewed.drafts[k];
   v.drafts.atlasConnectionsV5={links:r.links,from:'',to:'',unlocked:[]};
   const access=v.drafts.atlasRegionalAccessV5??={enabled:false,region:getRegions()[0],records:[]};access.flyMaps=r.flyMaps;
   v.ui.atlasV5={layers:{},zoom:100,mode:'none',selected:records[0].id};delete v.ui.atlasPlayV5;delete v.ui.serviceV5;
   commitState(next);inserted=[];applyRestoredMaps(records);
   notify('Atlas restored. '+reviewed.counts.remapped+' profile evidence links remapped; '+reviewed.unresolved+' retained but unresolved. Verify progression, field access, plot and sighting references before routing.');
  }catch(e){
   if(inserted.length)try{await deleteInsertedAtlas(inserted)}catch{notify('Restore cleanup incomplete; inspect atlas before retrying')}
   notify(e.message);
  }finally{setBusy(false)}
 }
 return {exportAtlas:()=>exportWithFormat(false),exportLargeAtlas:()=>exportWithFormat(true),restoreAtlas};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasBackupActions;
