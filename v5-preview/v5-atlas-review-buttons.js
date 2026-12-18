'use strict';
/* Private terrain, farm and regional access review buttons. */
const V5AtlasReviewButtons=function({selected,isOwner,isBusy,setBusy,getProfile,getProfileData,getBedVisualResult,getFarmForm,terrainExamples,patterns,clearTerrainResult,getPlayResult,getPlotReview,getHMReference,store,regionAccessPrefs,setCrossResult,clearPlayResult,rerender,notify,confirmChange}){
function bedDraftAction(bedDraft){
if(!isOwner()||isBusy())return;const r=getBedVisualResult(),x=r?.result.candidates[Number(bedDraft.dataset.bedVisualDraft)];if(!x||r.map!==selected()||r.owner!==getProfile())return;const form=getFarmForm();if(!form){notify('Candidate: column '+(x.col+1)+', row '+(x.row+1)+'; '+x.along+' / '+x.across+'. Register a matching 12-plot bed in Farming first.');return}for(const [k,v] of Object.entries({col:x.col+1,row:x.row+1,along:x.along,across:x.across,spacing:x.spacing,rowSpacing:x.rowSpacing}))form.elements[k].value=v;form.elements.confirmed.checked=false;form.closest('details').open=true;form.scrollIntoView({block:'center'});return
}
function exampleAction(example){
if(!isOwner()||isBusy())return;if(confirmChange('Remove this private terrain example?')){getProfileData().drafts.terrainExamplesV5=terrainExamples().filter(x=>x.id!==example.dataset.terrainExampleRemove);clearTerrainResult();rerender()}return
}
function prAction(pr){
if(confirmChange('Remove saved terrain pattern?')){getProfileData().drafts.terrainPatternsV5=patterns().filter(p=>p.id!==pr.dataset.patternRemove);rerender()}return
}
function budgetAction(budget){
if(isBusy()||!isOwner())return;try{const r=getPlayResult();if(!r?.farm||r.owner!==getProfile())throw Error('Calculate a farm route first');const snapshot={...r.estimate,location:r.location,at:r.at,validUntil:r.result.validUntil??null};getPlotReview().routeBudget(snapshot,0);if(!confirmChange('Save this complete route estimate for the farming scheduler? It will not change your current schedule until applied.'))return;getProfileData().drafts.farmVisitEstimateV5=snapshot;rerender();notify('Saved route estimate. Open Farming to apply it.')}catch(err){notify(err.message)}return
}
async function unlinkAction(unlink){
const m=selected();if(!m||isBusy())return;setBusy(true);try{await store({...m,plotLinks:(m.plotLinks||[]).filter(l=>l.plotId!==unlink.dataset.farmUnlink)})}catch(err){notify(err.message)}finally{setBusy(false)}return
}
function hmAction(hm){
if(isBusy()||!isOwner())return;const z=regionAccessPrefs();z.referenceDraft=getHMReference().draft(z.region,hm.dataset.hmDraft);rerender();return
}
function ruleAction(rule){
if(isBusy()||!isOwner())return;const [r,a]=JSON.parse(rule.dataset.atlasRuleRemove),z=regionAccessPrefs();z.records=z.records.filter(x=>x.region!==r||x.ability!==a);setCrossResult(null);clearPlayResult();rerender();return
}
function match(e){
 const bedDraft=e.target.closest('[data-bed-visual-draft]');if(bedDraft)return ()=>bedDraftAction(bedDraft);
 const example=e.target.closest('[data-terrain-example-remove]');if(example)return ()=>exampleAction(example);
 const pr=e.target.closest('[data-pattern-remove]');if(pr)return ()=>prAction(pr);
 const budget=e.target.closest('[data-farm-visit-copy]');if(budget)return ()=>budgetAction(budget);
 const unlink=e.target.closest('[data-farm-unlink]');if(unlink)return ()=>unlinkAction(unlink);
 const hm=e.target.closest('[data-hm-draft]');if(hm)return ()=>hmAction(hm);
 const rule=e.target.closest('[data-atlas-rule-remove]');if(rule)return ()=>ruleAction(rule);
 return null;
}
return {match};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasReviewButtons;
