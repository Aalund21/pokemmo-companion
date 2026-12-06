/* Report mode is opt-in; selection never performs the selected control's action. */
(function(){
'use strict';
const A=V5ContextFeedback,history=()=>V().drafts.contextFeedbackV5??=[];
let selecting=false,dialog=null,owner=null,target=null,sending=false,sendMessage='';
const receipts=()=>V().drafts.contextFeedbackReceiptsV5??={};
const receiptValid=x=>Number.isSafeInteger(x?.number)&&x.number>0&&x.url==='https://github.com/Aalund21/pokemmo-companion/issues/'+x.number;
function pageTarget(){return {module:String(currentModule),page:String(sub),kind:'page',path:[]}}
function pathFor(node){
 const path=[];while(node&&node!==content){const parent=node.parentElement;if(!parent)return null;path.unshift(Array.prototype.indexOf.call(parent.children,node));node=parent;}
 return node===content&&path.length<=32?path:null;
}
function targetFor(node){
 const timer=node.closest('[data-playthrough-clock-strip]');
 const control=node.closest('button,input,select,textarea,a,summary');
 const section=node.closest('.card,.vheading,.act,details,.hero,.vrow');
 const feature=A.features.find(x=>node.closest(x[1]));
 const chosen=timer||control||section||node;
 const path=pathFor(chosen);if(!path)return pageTarget();
 return {...pageTarget(),kind:timer?'timer':control?'control':'section',path,...(feature?{feature:feature[0]}:{})};
}
function setMode(on){selecting=on;content.classList.toggle('v5-report-selecting',on);const bar=content.querySelector('[data-v5-report-toolbar]');if(bar){bar.querySelector('[data-v5-report-pick]').textContent=on?'Cancel selection':'Select a feature';bar.querySelector('[data-v5-report-hint]').textContent=on?'Tap a feature, control or section. Its normal action will not run.':'Report this page or choose a specific feature.'}}
function close(){if(dialog?.open)dialog.close();dialog?.remove();dialog=null;target=null;owner=null}
function openReport(t){
 setMode(false);close();target=A.context(t);owner=state.current;
 dialog=document.createElement('dialog');dialog.style.cssText='width:min(94vw,620px);max-height:88vh;overflow:auto;background:var(--panel);color:var(--text);border:1px solid var(--border);border-radius:16px;padding:16px';
 dialog.innerHTML='<form data-v5-context-feedback><h2>Report a problem</h2><p><b>'+esc(t.module+' → '+t.page)+'</b> · '+esc(t.kind)+'</p><small>Position: '+esc(t.path.length?t.path.join(' / '):'Entire page')+' · Build '+esc(V5Beta.build)+'</small>'+field('component','Feature or section name (optional)',A.features.find(x=>x[0]===t.feature)?.[2]||'','text','maxlength="120"')+select('category','Problem type',A.categories,A.categories[0])+'<label class="vfield"><span>What went wrong? What should happen instead?</span><textarea name="description" maxlength="2000" rows="5" required style="width:100%;font:inherit;color:var(--text);background:var(--input);border:1px solid var(--border);border-radius:10px;padding:8px"></textarea></label><p class="muted">Only the build, page, fixed feature identifier (if available), component position, category, and your own explanation are saved in this report. No screenshots, chat messages, account names, form values or private records are captured automatically. Do not include personal information.</p><label class="check"><input type="checkbox" name="confirmed">I reviewed the information above and want to save this local report.</label><p data-v5-report-error role="alert"></p><div class="flex"><button type="submit" class="primary">Save report</button><button type="button" data-v5-report-close>Cancel</button></div></form>';
 document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
}
// Reuse the reviewed report dialog. Never attach private map IDs, image bytes or account data.
globalThis.V5OpenAtlasTileProblem=function(map,tile){
 if(sub!=='Map atlas'||map?.owner!==state.current||tile?.owner!==state.current||tile.mapId!==map.id||tile.revision!==map.tileGrid?.revision||!Number.isInteger(tile.col)||!Number.isInteger(tile.row)||tile.col<0||tile.row<0||tile.col>=map.tileGrid.cols||tile.row>=map.tileGrid.rows)throw Error('Choose a current local map tile');
 openReport(pageTarget());
 const form=dialog.querySelector('form');
 form.elements.component.value='Map tile correction';
 form.elements.description.value='Local grid only (not a shared game coordinate): '+[map.region,map.title,map.floor].filter(Boolean).join(' / ')+' · C'+(tile.col+1)+' R'+(tile.row+1)+'\nDescribe the problem: ';
 form.elements.description.focus();
};
function openSend(row){
 if(sending)return;
 close();owner=state.current;const envelope=A.exportReport(row),sourceOwner=owner;
 dialog=document.createElement('dialog');dialog.style.cssText='width:min(94vw,620px);max-height:88vh;overflow:auto;background:var(--panel);color:var(--text);padding:16px;border:1px solid var(--border);border-radius:16px';
 const form=document.createElement('form');form.innerHTML='<h2>Review & send to development</h2><p>This will create a GitHub issue in the companion repository. It may be publicly visible. Review every field below; remove private details or credentials before sending. Nothing else is uploaded.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><label class="check"><input type="checkbox" required name="approve">I approve sending this exact report.</label><p role="alert" data-send-error></p><div class="flex"><button type="submit" class="primary">Send to development</button><button type="button" data-v5-report-close>Cancel</button></div>';
 form.querySelector('pre').textContent=JSON.stringify(envelope,null,2);
 dialog.append(form);document.body.append(dialog);dialog.showModal();
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!sending)close()});
 form.addEventListener('submit',async e=>{e.preventDefault();e.stopImmediatePropagation();if(sending||state.current!==sourceOwner||!form.elements.approve.checked)return;sending=true;for(const button of form.querySelectorAll('button'))button.disabled=true;
 try{const response=await fetch('/api/problem-reports',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(envelope),signal:AbortSignal.timeout(25000)});const result=await response.json();if(!response.ok||!receiptValid(result))throw Error(response.status===503?'Development submission is not configured. Export the report locally.':response.status===429?'Submission limit reached. Local report retained.':response.status===409?'Check the development queue before retrying this report.':'Submission failed or uncertain. Check GitHub before retrying; local report retained.');
 if(state.current===sourceOwner){receipts()[row.id]={number:result.number,url:result.url};save();sendMessage='Report submitted: issue #'+result.number;close();rerender()}else{sendMessage='Report submitted: issue #'+result.number+'. Check the original character.';close()}
 }catch(err){const message=String(err?.message||'');form.querySelector('[data-send-error]').textContent=/^(Development submission|Submission limit|Check the development queue|Submission failed or uncertain)/.test(message)?message:'Submission unavailable. Local report retained. Check connection or export the report.'}
 finally{sending=false;for(const button of form.querySelectorAll('button'))button.disabled=false}
 });
}
function reportsPanel(){const rows=history();return section('Problem reports','Saved locally for the current character. Nothing is sent automatically.')+card('Saved reports','<p>'+rows.length+' reports · Review each report before sending it to the development repository. Nothing is sent automatically.</p>'+(sendMessage?'<p role="status">'+esc(sendMessage)+'</p>':'')+''+rows.slice().reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.target.module+' → '+x.target.page+' · '+x.target.kind)+'</b><small>'+esc(x.category+' · '+(x.component||'Unlabeled feature'))+'</small><p>'+esc(x.description)+'</p><small>'+esc(timeText(x.at))+'</small>'+(receiptValid(receipts()[x.id])?'<small>Submitted: '+L(receipts()[x.id].url,'GitHub issue #'+receipts()[x.id].number)+'</small>':'')+'</div>'+(receiptValid(receipts()[x.id])?'':'<button type="button" data-v5-report-send="'+esc(x.id)+'">Review & send</button>')+'<button type="button" data-v5-report-export="'+esc(x.id)+'">Export</button><button type="button" data-v5-report-delete="'+esc(x.id)+'">Delete</button></div>').join('')+'<button type="button" data-v5-report-page>Report this page</button>')}
moduleTabs.Settings.push('Problem reports');renderers['Problem reports']=reportsPanel;
const oldRender=render;render=function(){oldRender();if(startupPending)return;setMode(false);if(dialog&&owner!==state.current)close();const bar=document.createElement('details');bar.dataset.v5ReportToolbar='1';bar.style.cssText='margin:8px 0;color:var(--muted);font-size:12px';bar.innerHTML='<summary>Report a problem</summary><div class="flex" style="margin-top:8px"><button type="button" data-v5-report-page>Report page</button><button type="button" data-v5-report-pick>Select a feature</button></div><small data-v5-report-hint>Report this page or choose a specific feature.</small>';content.prepend(bar)};
document.addEventListener('click',e=>{
 const node=e.target instanceof Element?e.target:null;if(!node)return;
 if(node.closest('[data-v5-report-close]')){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(node.closest('[data-v5-report-pick]')){e.preventDefault();e.stopImmediatePropagation();setMode(!selecting);return}
 if(node.closest('[data-v5-report-page]')){e.preventDefault();e.stopImmediatePropagation();openReport(pageTarget());return}
 if(selecting&&content.contains(node)&&!node.closest('[data-v5-report-toolbar]')){e.preventDefault();e.stopImmediatePropagation();openReport(targetFor(node));return}
 const send=node.closest('[data-v5-report-send]');if(send){e.preventDefault();e.stopImmediatePropagation();const row=history().find(x=>x.id===send.dataset.v5ReportSend);if(row&&!receiptValid(receipts()[row.id]))openSend(row);return}
 const exp=node.closest('[data-v5-report-export]'),del=node.closest('[data-v5-report-delete]');
 if(exp||del){e.preventDefault();e.stopImmediatePropagation();const id=exp?.dataset.v5ReportExport??del.dataset.v5ReportDelete,row=history().find(x=>x.id===id);if(!row)return;if(exp){if(confirm('Export this report locally? Review the file before sharing.'))downloadText('pokemmo-context-report.json',JSON.stringify(A.exportReport(row),null,2),'application/json')}else if(confirm('Delete this local report?')){V().drafts.contextFeedbackV5=history().filter(x=>x.id!==id);save();rerender()}}
},true);
document.addEventListener('keydown',e=>{if(selecting&&e.key==='Escape'){e.preventDefault();setMode(false)}},true);
document.addEventListener('submit',e=>{if(!e.target.matches('[data-v5-context-feedback]'))return;e.preventDefault();e.stopImmediatePropagation();try{if(owner!==state.current)throw Error('Character changed; reopen the report');const f=formData(e.target);V().drafts.contextFeedbackV5=A.create({...f,target,build:V5Beta.build,id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2)},history());save();close();rerender();}catch(err){e.target.querySelector('[data-v5-report-error]').textContent=err.message}},true);
const style=document.createElement('style');style.textContent='.v5-report-selecting .card:not([data-v5-report-toolbar]),.v5-report-selecting details,.v5-report-selecting .vheading{outline:1px dashed var(--accent);outline-offset:2px}.v5-report-selecting{cursor:crosshair}.v5-report-selecting button,.v5-report-selecting input,.v5-report-selecting a{cursor:crosshair}dialog::backdrop{background:#0009}';document.head.append(style);
})();
