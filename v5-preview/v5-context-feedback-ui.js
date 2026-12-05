/* Report mode is opt-in; selection never performs the selected control's action. */
(function(){
'use strict';
const A=V5ContextFeedback,history=()=>V().drafts.contextFeedbackV5??=[];
let selecting=false,dialog=null,owner=null,target=null,sending=false;
const receipts=()=>V().drafts.contextFeedbackReceiptsV5??={};
function receipt(row){const r=receipts()[row.id];return Number.isSafeInteger(r?.number)&&r.number>0&&r.url==='https://github.com/Aalund21/pokemmo-companion/issues/'+r.number?r:null;}
async function sendReport(row){
 if(sending||!row||receipt(row))return;
 const approved=confirm('Send this report to the PUBLIC GitHub repository? Anyone can read the issue. Only the saved build, page, feature position, category and your written description are sent. Do not include private or identifying information.');if(!approved)return;
 const who=state.current,profile=V();sending=true;
 try{const resp=await fetch('/api/beta-report',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirmedPublic:true,report:A.exportReport(row)})});const result=await resp.json().catch(()=>null);
 if(resp.status!==201||!Number.isSafeInteger(result?.number)||result.number<1||result.url!=='https://github.com/Aalund21/pokemmo-companion/issues/'+result.number)throw Error('Submission not confirmed. Your local copy is retained. GitHub may be unconfigured or temporarily unavailable; check the issue queue before retrying.');
 (profile.drafts.contextFeedbackReceiptsV5??={})[row.id]={number:result.number,url:result.url};save();if(state.current===who)alert('GitHub issue #'+result.number+' created.');
 }catch(err){if(state.current===who)alert(err.message)}finally{sending=false;if(state.current===who)rerender()}
}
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
 dialog.innerHTML='<form data-v5-context-feedback><h2>Report a problem</h2><p><b>'+esc(t.module+' → '+t.page)+'</b> · '+esc(t.kind)+'</p><small>Position: '+esc(t.path.length?t.path.join(' / '):'Entire page')+' · Build '+esc(V5Beta.build)+'</small>'+field('component','Feature or section name (optional)',A.features.find(x=>x[0]===t.feature)?.[2]||'','text','maxlength="120"')+select('category','Problem type',A.categories,A.categories[0])+'<label class="vfield"><span>What went wrong? What should happen instead?</span><textarea name="description" maxlength="2000" rows="5" required style="width:100%;font:inherit;color:var(--text);background:var(--input);border:1px solid var(--border);border-radius:10px;padding:8px"></textarea></label><p class="muted">Only the build, page, fixed feature identifier (if available), component position, category, and your own explanation are saved in this report. No screenshots, chat messages, account names, form values or private records are captured automatically. Do not include personal information.</p><label class="check"><input type="checkbox" name="confirmed">I reviewed the information above and want to save this local report.</label><label class="check"><input type="checkbox" name="sendPublic">Also send to development (public GitHub issue; confirmation required)</label><p data-v5-report-error role="alert"></p><div class="flex"><button type="submit" class="primary">Save report</button><button type="button" data-v5-report-close>Cancel</button></div></form>';
 document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
}
function reportsPanel(){const rows=history();return section('Problem reports','Saved locally for the current character. Send a reviewed report to the public GitHub development queue, or keep it private.')+card('Saved reports','<p>'+rows.length+' reports · Review descriptions before sending. GitHub issues are public. Exports remain available.</p>'+rows.slice().reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.target.module+' → '+x.target.page+' · '+x.target.kind)+'</b><small>'+esc(x.category+' · '+(x.component||'Unlabeled feature'))+'</small><p>'+esc(x.description)+'</p><small>'+esc(timeText(x.at))+'</small></div><button type="button" data-v5-report-export="'+esc(x.id)+'">Export</button>'+(receipt(x)?'<a href="'+esc(receipt(x).url)+'" target="_blank" rel="noopener noreferrer">GitHub #'+receipt(x).number+'</a>':'<button type="button" data-v5-report-send="'+esc(x.id)+'">Send to development</button>')+'<button type="button" data-v5-report-delete="'+esc(x.id)+'">Delete</button></div>').join('')+'<button type="button" data-v5-report-page>Report this page</button>')}
moduleTabs.Settings.push('Problem reports');renderers['Problem reports']=reportsPanel;
const oldRender=render;render=function(){oldRender();if(startupPending)return;setMode(false);if(dialog&&owner!==state.current)close();const bar=document.createElement('details');bar.dataset.v5ReportToolbar='1';bar.style.cssText='margin:8px 0;color:var(--muted);font-size:12px';bar.innerHTML='<summary>Report a problem</summary><div class="flex" style="margin-top:8px"><button type="button" data-v5-report-page>Report page</button><button type="button" data-v5-report-pick>Select a feature</button></div><small data-v5-report-hint>Report this page or choose a specific feature.</small>';content.prepend(bar)};
document.addEventListener('click',e=>{
 const node=e.target instanceof Element?e.target:null;if(!node)return;
 if(node.closest('[data-v5-report-close]')){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(node.closest('[data-v5-report-pick]')){e.preventDefault();e.stopImmediatePropagation();setMode(!selecting);return}
 if(node.closest('[data-v5-report-page]')){e.preventDefault();e.stopImmediatePropagation();openReport(pageTarget());return}
 if(selecting&&content.contains(node)&&!node.closest('[data-v5-report-toolbar]')){e.preventDefault();e.stopImmediatePropagation();openReport(targetFor(node));return}
 const send=node.closest('[data-v5-report-send]');if(send){e.preventDefault();e.stopImmediatePropagation();sendReport(history().find(x=>x.id===send.dataset.v5ReportSend));return}
 const exp=node.closest('[data-v5-report-export]'),del=node.closest('[data-v5-report-delete]');
 if(exp||del){e.preventDefault();e.stopImmediatePropagation();const id=exp?.dataset.v5ReportExport??del.dataset.v5ReportDelete,row=history().find(x=>x.id===id);if(!row)return;if(exp){if(confirm('Export this report locally? Review the file before sharing.'))downloadText('pokemmo-context-report.json',JSON.stringify(A.exportReport(row),null,2),'application/json')}else if(confirm('Delete this local report?')){V().drafts.contextFeedbackV5=history().filter(x=>x.id!==id);save();rerender()}}
},true);
document.addEventListener('keydown',e=>{if(selecting&&e.key==='Escape'){e.preventDefault();setMode(false)}},true);
document.addEventListener('submit',e=>{if(!e.target.matches('[data-v5-context-feedback]'))return;e.preventDefault();e.stopImmediatePropagation();try{if(owner!==state.current)throw Error('Character changed; reopen the report');const f=formData(e.target);V().drafts.contextFeedbackV5=A.create({...f,target,build:V5Beta.build,id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2)},history());save();const row=history().at(-1),send=f.sendPublic===true;close();rerender();if(send)sendReport(row);}catch(err){e.target.querySelector('[data-v5-report-error]').textContent=err.message}},true);
const style=document.createElement('style');style.textContent='.v5-report-selecting .card:not([data-v5-report-toolbar]),.v5-report-selecting details,.v5-report-selecting .vheading{outline:1px dashed var(--accent);outline-offset:2px}.v5-report-selecting{cursor:crosshair}.v5-report-selecting button,.v5-report-selecting input,.v5-report-selecting a{cursor:crosshair}dialog::backdrop{background:#0009}';document.head.append(style);
})();
