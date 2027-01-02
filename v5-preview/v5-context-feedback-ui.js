/* Report mode is opt-in; selection never performs the selected control's action. */
(function(){
'use strict';
const A=V5ContextFeedback,history=()=>V().drafts.contextFeedbackV5??=[];
const revision=()=>A.revision(document.querySelector('meta[name="companion-build-revision"]')?.content);
let selecting=false,dialog=null,owner=null,target=null;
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
function currentGuideTarget(control){
 const guide=content.querySelector('.guide-play'),note=guide?.querySelector('[data-guide-map-note]'),path=pathFor(control);
 if(!guide||!path?.length||currentModule!=='Adventure'||sub!=='Playthrough')return null;
 try{
  const data=JSON.parse(guide.dataset.guideReportContext),frame=guide.querySelector('.guide-map-frame iframe');let status=note?.dataset.mapReportStatus||data.status;
  // Read only the public map context committed by the visible same-origin
  // renderer. A pending floor or frame change cannot certify the old map.
  if(frame){
   status='unconfirmed';
   if(frame.dataset.guideReportPending!=='1')try{
    const expected=new URL(frame.src,location.href),actual=new URL(frame.contentWindow.location.href);
    if(expected.origin===location.origin&&expected.href===actual.href&&expected.pathname.endsWith('/unova-local-review.html')){
     const visible=[...frame.contentDocument.querySelectorAll('[data-guide-report-area][data-guide-report-section]')].filter(el=>el.getClientRects().length>0&&!el.hidden);
     const d=visible.length===1?visible[0].dataset:null,area=d?.guideReportArea,section=d?.guideReportSection;
     if(d?.guideReportRegion===data.region&&typeof area==='string'&&area.trim()&&area.length<=100&&typeof section==='string'&&section.trim()&&section.length<=160&&!/[\x00-\x1f\x7f]/.test(area+section)){
      data.mapArea=area;data.mapSection=section;
      if(Object.hasOwn(A.guideStatuses,d.guideReportStatus))status=d.guideReportStatus;
     }
    }
   }catch{} // Blocked, loading, or unavailable frame: retain requested map, unknown section.
  }
  return A.context({...pageTarget(),kind:'control',path,feature:'guide-map',guide:A.guideContext({...data,status})});
 }catch{return null}
}
function openReport(t){
 setMode(false);close();target=A.context(t);owner=state.current;
 const g=target.guide,guidePreview=g?'<p data-v5-guide-report-preview><b>'+esc(g.region+' · '+g.area)+'</b>'+(g.mapArea!==g.area?' · Map: '+esc(g.mapArea):'')+'<br>Map section: '+esc(g.mapSection||'Unknown (not confirmed)')+'<br>Guide objective: '+esc(g.step)+'<br>Map presentation: '+esc(A.guideStatuses[g.status])+'</p>':'';

 dialog=document.createElement('dialog');dialog.style.cssText='box-sizing:border-box;width:min(calc(100% - 16px),620px);max-height:88dvh;overflow:auto;background:var(--panel);color:var(--text);border:1px solid var(--border);border-radius:16px;padding:16px';
 dialog.innerHTML='<form data-v5-context-feedback><h2>'+(g?'Report map problem':'Report a problem')+'</h2><p><b>'+esc(t.module+' → '+t.page)+'</b> · '+esc(t.kind)+'</p><small>Position: '+esc(t.path.length?t.path.join(' / '):'Entire page')+' · Build '+esc(V5Beta.build)+(g&&revision()?' · Revision '+esc(revision().slice(0,8)):'')+'</small>'+guidePreview+field('component','Feature or section name (optional)',A.features.find(x=>x[0]===t.feature)?.[2]||'','text','maxlength="120"')+select('category','Problem type',A.categories,A.categories[0])+'<label class="vfield"><span>'+(g?'What differed? Include a nearby landmark if you know one.':'What went wrong? What should happen instead?')+'</span><textarea name="description" maxlength="2000" rows="5" required style="box-sizing:border-box;width:100%;font:inherit;font-size:16px;color:var(--text);background:var(--input);border:1px solid var(--border);border-radius:10px;padding:8px"></textarea></label><p class="muted">The build, page, fixed feature identifier (if available), component position, category, and your own explanation are saved in this report.'+(g?' The public Guide objective, map area, section and presentation above are also saved.':'')+' No screenshots, chat messages, account names, form values or private records are captured automatically. Do not include personal information.</p><label class="check"><input type="checkbox" name="confirmed">I reviewed the information above and want to save this local report.</label><p data-v5-report-error role="alert"></p><div class="flex"><button type="submit" class="primary">Save report</button><button type="submit" value="github">Save &amp; prepare GitHub issue</button><button type="button" data-v5-report-close>Cancel</button></div></form>';
 document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
}
// Explicit local-only tile correction. Do not attach map IDs, map titles, images or account data.
globalThis.V5OpenAtlasTileProblem=function(map,tile){
 const g=map?.tileGrid;
 if(sub!=='Map atlas'||!g||map.owner!==state.current||tile?.owner!==state.current||tile.mapId!==map.id||tile.revision!==g.revision||tile.cols!==g.cols||tile.rows!==g.rows||!Number.isInteger(tile.col)||!Number.isInteger(tile.row)||tile.col<0||tile.row<0||tile.col>=g.cols||tile.row>=g.rows)throw Error('Choose a current local map tile');
 openReport(pageTarget());
 const form=dialog.querySelector('form');
 form.elements.component.value='Map tile correction';
 form.elements.description.value='Local grid only (not a shared game coordinate): C'+(tile.col+1)+' R'+(tile.row+1)+'\nDescribe the problem: ';
 form.elements.description.focus();
};
function openGitHub(row){
 setMode(false);close();owner=state.current;
 const origin='Aalund21/pokemmo-companion';
 dialog=document.createElement('dialog');dialog.className='v5-github-report-dialog';dialog.setAttribute('aria-labelledby','v5-github-report-heading');
 dialog.innerHTML='<form data-v5-github-report><h2 id="v5-github-report-heading">Prepare GitHub issue</h2>'+
  '<p>Share a short, non-private summary for <b>'+origin+'</b>. GitHub issues may be visible to others. Opening the draft shares only the preview with GitHub. You create the issue there using your own account.</p>'+
  '<details><summary>Read your local notes (not sent)</summary><p class="v5-github-local-notes">'+esc(row.description)+'</p></details>'+
  field('title','GitHub issue title','','text','maxlength="100" required')+
  '<label class="vfield"><span>Description for GitHub</span><textarea name="summary" rows="4" maxlength="1200" required placeholder="What did you do, what happened, and what did you expect?"></textarea></label>'+
  '<p data-v5-github-title hidden></p><label class="vfield"><span>Exact GitHub body preview</span><textarea name="preview" rows="5" readonly placeholder="Type a title and description above."></textarea></label>'+
  '<label class="check"><input name="confirmed" type="checkbox" required>I reviewed the preview and removed private information.</label>'+
  '<p data-v5-github-fallback role="status" hidden></p><div class="flex"><button type="button" data-v5-github-copy hidden>Copy issue body</button>'+
  '<button type="submit" class="primary" disabled>Open GitHub issue draft</button><button type="button" data-v5-report-close>Close</button></div></form>';
 const d=dialog,form=d.querySelector('form'),e=form.elements,submit=form.querySelector('button[type="submit"]'),info=form.querySelector('[data-v5-github-fallback]'),copy=form.querySelector('[data-v5-github-copy]'),previewTitle=form.querySelector('[data-v5-github-title]');
 const refresh=()=>{
  let draft;
  try{draft=A.githubDraft(row,{title:e.title.value,summary:e.summary.value})}catch{}
  e.preview.value=draft?.body||'';previewTitle.hidden=!draft;previewTitle.textContent=draft?'GitHub title: '+draft.title:'';
  const allowed=!!draft&&e.confirmed.checked&&owner===state.current;
  submit.disabled=!allowed;copy.hidden=!!draft?.url||!allowed;
  info.hidden=!draft||!!draft.url;info.textContent=info.hidden?'':'This report is too long to prefill. Copy the body and paste it, along with your title, into GitHub.';
  return allowed?draft:null;
 };
 form.addEventListener('input',event=>{if(event.target!==e.confirmed&&event.target!==e.preview)e.confirmed.checked=false;refresh()});
 form.addEventListener('change',refresh);
 copy.addEventListener('click',async()=>{
  const draft=refresh();if(!draft)return;
  try{await navigator.clipboard.writeText(draft.body);info.textContent='Copied. Paste the body in GitHub.'}
  catch{e.preview.focus();e.preview.select();info.textContent='Select and copy the issue body manually.'}
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();const draft=refresh();if(!draft)return;
  // Open a native GitHub draft. This never creates an issue or marks a report submitted.
  const a=document.createElement('a');a.href=draft.url||A.githubIssues;a.target='_blank';a.rel='noopener noreferrer';
  document.body.appendChild(a);a.click();a.remove();
 });
 document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();
}
function reportsPanel(){const rows=history();return section('Problem reports','Saved locally for the current character. Nothing is sent automatically.')+card('Saved reports','<p>'+rows.length+' reports · Prepare a reviewed GitHub issue or export a local copy.</p>'+rows.slice().reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.target.module+' → '+x.target.page+' · '+x.target.kind)+'</b><small>'+esc(x.category+' · '+(x.component||'Unlabeled feature'))+'</small><p>'+esc(x.description)+'</p><small>'+esc(timeText(x.at))+'</small></div><button type="button" data-v5-report-github="'+esc(x.id)+'">Prepare GitHub issue</button><button type="button" data-v5-report-export="'+esc(x.id)+'">Export</button><button type="button" data-v5-report-delete="'+esc(x.id)+'">Delete</button></div>').join('')+'<button type="button" data-v5-report-page>Report this page</button>')}
moduleTabs.Settings.push('Problem reports');renderers['Problem reports']=reportsPanel;
const oldRender=render;render=function(){oldRender();if(startupPending)return;setMode(false);if(dialog&&owner!==state.current)close();const bar=document.createElement('details');bar.dataset.v5ReportToolbar='1';bar.style.cssText='margin:8px 0;color:var(--muted);font-size:12px';bar.innerHTML='<summary>Report a problem</summary><div class="flex" style="margin-top:8px"><button type="button" data-v5-report-page>Report page</button><button type="button" data-v5-report-pick>Select a feature</button></div><small data-v5-report-hint>Report this page or choose a specific feature.</small>';const guide=content.querySelector('.guide-play');if(guide){bar.querySelector('.flex').insertAdjacentHTML('afterbegin','<button type="button" data-v5-report-guide>Report map problem</button>');guide.after(bar)}else content.prepend(bar)};
document.addEventListener('click',e=>{
 const node=e.target instanceof Element?e.target:null;if(!node)return;
 if(node.closest('[data-v5-report-close]')){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(node.closest('[data-v5-report-pick]')){e.preventDefault();e.stopImmediatePropagation();setMode(!selecting);return}
 const guideReport=node.closest('[data-v5-report-guide]');if(guideReport){e.preventDefault();e.stopImmediatePropagation();const target=currentGuideTarget(guideReport);if(target){openReport(target);dialog.querySelector('[name="description"]')?.focus();}return}
 if(node.closest('[data-v5-report-page]')){e.preventDefault();e.stopImmediatePropagation();openReport(pageTarget());return}
 if(selecting&&content.contains(node)&&!node.closest('[data-v5-report-toolbar]')){e.preventDefault();e.stopImmediatePropagation();openReport(targetFor(node));return}
 const gh=node.closest('[data-v5-report-github]'),exp=node.closest('[data-v5-report-export]'),del=node.closest('[data-v5-report-delete]');
 if(gh){e.preventDefault();e.stopImmediatePropagation();const row=history().find(x=>x.id===gh.dataset.v5ReportGithub);if(row)openGitHub(row);return}
 if(exp||del){e.preventDefault();e.stopImmediatePropagation();const id=exp?.dataset.v5ReportExport??del.dataset.v5ReportDelete,row=history().find(x=>x.id===id);if(!row)return;if(exp){if(confirm('Export this report locally? Review the file before sharing.'))downloadText('pokemmo-context-report.json',JSON.stringify(A.exportReport(row),null,2),'application/json')}else if(confirm('Delete this local report?')){V().drafts.contextFeedbackV5=history().filter(x=>x.id!==id);save();rerender()}}
},true);
document.addEventListener('keydown',e=>{if(selecting&&e.key==='Escape'){e.preventDefault();setMode(false)}},true);
document.addEventListener('submit',e=>{if(!e.target.matches('[data-v5-context-feedback]'))return;e.preventDefault();e.stopImmediatePropagation();try{if(owner!==state.current)throw Error('Character changed; reopen the report');const f=formData(e.target);V().drafts.contextFeedbackV5=A.create({...f,target,build:V5Beta.build,revision:revision(),id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2)},history());const row=history().at(-1),prepare=e.submitter?.value==='github',guide=!!row.target.guide;save();close();if(guide){const hint=content.querySelector('[data-v5-report-hint]');if(hint){hint.setAttribute('role','status');hint.textContent='Map problem saved locally. No Guide progress changed.';}}else rerender();if(prepare)openGitHub(row);}catch(err){e.target.querySelector('[data-v5-report-error]').textContent=err.message}},true);
const style=document.createElement('style');style.textContent='.v5-report-selecting .card:not([data-v5-report-toolbar]),.v5-report-selecting details,.v5-report-selecting .vheading{outline:1px dashed var(--accent);outline-offset:2px}.v5-report-selecting{cursor:crosshair}.v5-report-selecting button,.v5-report-selecting input,.v5-report-selecting a{cursor:crosshair}dialog::backdrop{background:#0009}.v5-github-report-dialog{box-sizing:border-box;width:min(calc(100% - 16px),540px);max-height:90dvh;overflow-x:hidden;overflow-y:auto;background:var(--panel);color:var(--text);border:1px solid var(--border);border-radius:12px;padding:12px}.v5-github-report-dialog input:not([type=checkbox]),.v5-github-report-dialog textarea{box-sizing:border-box;min-width:0;width:100%;font:inherit;font-size:16px}.v5-github-report-dialog textarea{background:var(--input);color:var(--text);border:1px solid var(--border);border-radius:7px;padding:6px}.v5-github-local-notes{overflow-wrap:anywhere;white-space:pre-wrap}';document.head.append(style);
})();
