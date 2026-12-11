import { advanceBerryWorkflow } from './berry-run-workflow.mjs';
// Reusable private run panel. Inject character-scoped persistence; save succeeds before progress advances. No live log read or game control. Chat review remains a separate adapter.
export function mountBerryRunPanel(panel,{plan,evidence,load,save,clock=()=>Date.now(),document:doc=panel.ownerDocument}){
 if(!panel||!doc||typeof load!=="function"||typeof save!=="function")throw Error("Missing scoped run storage");
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 let state=null,loadError=null;
 try{state=load(plan.scope,plan.runId)??null}catch{loadError="Unable to load saved run. Do not overwrite it."}
 const render=(notice="")=>{
   panel.replaceChildren(el("h2","Guided berry run"));
   if(loadError){panel.append(el("p",loadError));return;}
   const now=clock(),view=advanceBerryWorkflow(plan,state,{scope:plan.scope,runId:plan.runId,now,type:"inspect"},evidence);
   if(view.status==="blocked"){panel.append(el("p","Run needs review: "+view.reason));return;}
   panel.append(el("p",`${view.counts.completed} of ${view.counts.total} actions completed · ${view.counts.skipped} skipped`));
   if(notice)panel.append(el("p",notice));
   if(!view.nextTask){panel.append(el("p",view.done?"Run complete. Review skipped actions before starting another run.":"Dependent actions blocked. Review and replan before continuing."));return;}
   const task=view.nextTask;
   panel.append(el("h3",task.location+" · "+task.region),el("p",task.action.toUpperCase()+" · "+task.plotId+" · cycle "+task.cycleId));
   if(task.legs?.length){
     const ol=el("ol");for(const leg of task.legs)for(const step of leg.steps)ol.append(el("li",step));
     panel.append(el("p","Planned travel instructions (confirm your actual location):"),ol);
   }else panel.append(el("p","Confirm you are at this plot before acting."));
   const label=el("label","I am at this plot and have completed the action."),check=el("input");check.type="checkbox";label.append(check);panel.append(label);
   const complete=el("button","Confirm action & save"),skip=el("button","Skip action & save");complete.type=skip.type="button";complete.disabled=true;
   check.addEventListener("change",()=>{complete.disabled=!check.checked});
   const submit=type=>{
     if(type==="manual"&&!check.checked)return;
     const time=clock(),result=advanceBerryWorkflow(plan,state,{scope:plan.scope,runId:plan.runId,now:time,type,taskId:task.id,confirmed:true,locationConfirmed:type==="manual",at:time},evidence);
     if(result.status==="blocked"){render("Action not saved: "+result.reason);return;}
     try{save(plan.scope,plan.runId,result.state);state=result.state;render("Progress saved.")}catch{render("Save failed. Progress was not advanced.")}
   };
   complete.addEventListener("click",()=>submit("manual"));
   skip.addEventListener("click",()=>{if(skip.dataset.confirm==="yes"){submit("skip")}else{skip.dataset.confirm="yes";skip.textContent="Confirm skip (may block later actions)"}});
   panel.append(complete,skip);
 };
 render();return {refresh:()=>render()};
}
