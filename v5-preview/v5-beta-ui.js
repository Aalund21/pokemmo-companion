(function(){
'use strict';
const A=V5Beta,history=()=>V().drafts.betaVerificationByBuildV5??={},legacy=()=>V().drafts.betaVerificationV5||{},prefs=()=>V().ui.betaFiltersV5??={group:'all',status:'all',query:''};
const reportForm=()=>card('Report a problem','<p>Describe what happened and what you expected. Optional screenshots, a short clip, or reference links can help reproduce it. This only prepares a local download; it does not send a report.</p>'+
 '<form id="issue-evidence-form">'+grid(field('title','Issue title','','text','required maxlength="120"')+field('location','Page or feature (optional)','','text','maxlength="120"'))+
 '<label class="vfield"><span>What happened? Include steps and what you expected.</span><textarea name="description" required maxlength="4000" rows="4"></textarea></label>'+
 '<label class="vfield"><span>Reference links (up to 5 HTTPS links, one per line)</span><textarea name="links" maxlength="8192" rows="3"></textarea></label>'+
 grid('<label class="vfield"><span>Screenshots (optional, up to 3 × 4 MiB)</span><input name="screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple></label>'+
 '<label class="vfield"><span>Short clip (optional, up to 30 seconds and 12 MiB)</span><input name="clip" type="file" accept="video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm"></label>')+
 '<p class="muted">Trim or crop outside the app first. The 16 MiB packet limit includes all attachments. Files retain their original video, audio and metadata, though original filenames are omitted. Check for account names, chat, notifications, and anything else you do not want to share. Drafts are cleared when you leave this screen.</p>'+
 '<button type="submit">Review issue report</button> <button type="button" data-issue-clear>Clear draft</button>'+
 '<div data-issue-status role="status" aria-live="polite"></div><div data-issue-preview hidden></div>'+
 '<div data-issue-approval hidden><label class="check"><input type="checkbox" name="checkedShare"> I reviewed the text, links, and attachments and they are safe to share.</label></div>'+
 '<button type="button" data-issue-download hidden disabled>Download reviewed report ZIP</button></form>');
let pendingReport=null;
function reportNode(parent,tag,text){
 const el=document.createElement(tag);
 if(text!==undefined)el.textContent=text;
 parent.append(el);return el;
}
function reportStatus(form,s){form.querySelector('[data-issue-status]').textContent=s}
function clearReport(form){
 if(pendingReport?.form===form){
  for(const url of pendingReport.urls)URL.revokeObjectURL(url);
  pendingReport=null;
 }
 const panel=form.querySelector('[data-issue-preview]');panel.replaceChildren();panel.hidden=true;
 form.querySelector('[data-issue-approval]').hidden=true;
 form.elements.namedItem('checkedShare').checked=false;
 const btn=form.querySelector('[data-issue-download]');btn.disabled=true;btn.hidden=true;
}
new MutationObserver(()=>{
 if(pendingReport&&!pendingReport.form.isConnected)clearReport(pendingReport.form);
}).observe(document.body,{childList:true,subtree:true});
async function readLocalAttachment(file,kind,state){
 A.reportAttachment(file,kind);
 const url=URL.createObjectURL(file);
 state.urls.push(url);
 const node=document.createElement(kind==='clip'?'video':'img');
 const duration=await new Promise((resolve,reject)=>{
  const event=kind==='clip'?'loadedmetadata':'load';
  const done=()=>{clearTimeout(timer);resolve(kind==='clip'?node.duration:null)};
  const fail=()=>{clearTimeout(timer);reject(Error('This browser could not preview that file. Try a PNG screenshot or an MP4 clip.'))};
  const timer=setTimeout(fail,6000);
  if(kind==='clip')node.preload='metadata';
  node.addEventListener(event,done,{once:true});node.addEventListener('error',fail,{once:true});node.src=url;
 });
 A.reportAttachment(file,kind,duration);
 return {file,kind,duration,url};
}
function showReport(form,manifest,files){
 const p=form.querySelector('[data-issue-preview]');p.hidden=false;
 reportNode(p,'h3','What the ZIP will contain');
 reportNode(p,'strong',manifest.title);
 if(manifest.location)reportNode(p,'p','Page or feature: '+manifest.location);
 const description=reportNode(p,'p',manifest.description);description.style.whiteSpace='pre-wrap';description.style.overflowWrap='anywhere';
 if(manifest.links.length){
  reportNode(p,'p','Reference links (not opened automatically):');
  const list=reportNode(p,'ul');
  for(const link of manifest.links)reportNode(list,'li',link).style.overflowWrap='anywhere';
 }
 manifest.attachments.forEach((a,i)=>{
  reportNode(p,'p',a.file+(a.kind==='clip'?' · '+a.seconds.toFixed(1)+' seconds':'')+' · '+(a.bytes/1024/1024).toFixed(2)+' MiB');
  const isClip=a.kind==='clip', el=reportNode(p,isClip?'video':'img');
  el.src=files[i].url;el.style.maxWidth='100%';el.style.maxHeight='320px';
  if(isClip){el.controls=true;el.playsInline=true;el.preload='metadata';el.setAttribute('aria-label','Selected issue clip')}
  else el.alt='Selected screenshot '+(i+1);
 });
 form.querySelector('[data-issue-approval]').hidden=false;
 form.querySelector('[data-issue-download]').hidden=false;
 reportStatus(form,'Review the packet before downloading.');
}
document.addEventListener('input',e=>{
 const form=e.target.closest('#issue-evidence-form');if(!form)return;
 if(e.target.name==='checkedShare'){
  form.querySelector('[data-issue-download]').disabled=!(pendingReport?.form===form&&pendingReport.blob&&e.target.checked);
  return;
 }
 clearReport(form);reportStatus(form,'');
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(form.id!=='issue-evidence-form')return;e.preventDefault();
 clearReport(form);
 const state={form,urls:[],blob:null};pendingReport=state;
 try{
  const fields=new FormData(form),input={title:fields.get('title'),location:fields.get('location'),description:fields.get('description'),links:fields.get('links')};
  const images=Array.from(form.elements.namedItem('screenshots').files),videos=Array.from(form.elements.namedItem('clip').files),at=new Date().toISOString();
  if(images.length>A.reportLimits.screenshots||videos.length>1)throw Error('Choose up to three screenshots and one clip.');
  const chosen=[...images.map(file=>({file,kind:'screenshot'})),...videos.map(file=>({file,kind:'clip'}))];
  if(chosen.reduce((n,x)=>n+x.file.size,0)>A.reportLimits.totalBytes)throw Error('Report attachments exceed 16 MiB combined.');
  reportStatus(form,'Checking the selected files locally…');
  const files=[];
  for(const x of chosen){
   if(pendingReport!==state||!form.isConnected)return;
   files.push(await readLocalAttachment(x.file,x.kind,state));
  }
  if(pendingReport!==state||!form.isConnected)return;
  const manifest=A.composeIssueReport(input,files,at);
  const blob=await A.issueReportZip(input,files,true,at);
  if(pendingReport!==state||!form.isConnected)return;
  state.blob=blob;showReport(form,manifest,files);
 }catch(err){if(pendingReport===state&&form.isConnected){clearReport(form);reportStatus(form,err.message)}}
});
document.addEventListener('click',e=>{
 const form=e.target.closest('#issue-evidence-form');if(!form)return;
 if(e.target.closest('[data-issue-clear]')){clearReport(form);form.reset();reportStatus(form,'Draft cleared.');return}
 if(!e.target.closest('[data-issue-download]')||pendingReport?.form!==form||!pendingReport.blob||!form.elements.namedItem('checkedShare').checked)return;
 const url=URL.createObjectURL(pendingReport.blob),a=document.createElement('a');
 a.href=url;a.download='pokemmo-companion-issue-report.zip';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 reportStatus(form,'ZIP prepared. Nothing was uploaded or sent.');
});
window.addEventListener('pagehide',()=>{if(pendingReport)clearReport(pendingReport.form)});

function panel(){const d=A.current(history()),c=A.summary(d),u=prefs(),rows=A.filtered(d,u),older=A.summary(legacy()),previous=Object.keys(history()).filter(k=>k!==A.build);
return section('Private beta testing','Build '+A.build+' · test independently of the live companion.')+
card('Before testing','<p>Back up the existing companion and use a disposable trainer for destructive or restore tests. No live sync, automatic gameplay or server deployment. Unknown gameplay evidence is not a confirmed route or timer. For encrypted backups use a secure context (localhost or HTTPS).</p>'+btn('go','Game exports','Settings|Game exports')+' '+btn('go','Profile transfer','Settings|Profile transfer'))+
reportForm()+
card('Verification checklist','<p>'+c.pass+' passed · '+c.issue+' issues · '+c.blocked+' blocked · '+c.untested+' untested on this build.</p><p>Results are specific to the current build. Older results remain available for reference, but are not automatically counted as passing this build.</p>'+A.groupSummary(d).map(x=>'<div class="vrow"><b>'+esc(x.group)+'</b><small>'+x.pass+'/'+x.total+' passed · '+x.issue+' issues · '+x.blocked+' blocked</small></div>').join('')+'<form data-beta-filter="1">'+grid(select('group','Test group',[['all','All groups'],...Object.keys(A.groups)],u.group)+select('status','Result',[['all','All results'],...A.statuses],u.status)+field('query','Search tests',u.query))+'<button type="submit">Filter checklist</button></form><p>'+rows.length+' matching checks. Save one result at a time. Notes are optional; avoid personal or account information.</p>'+rows.map(([id,label,description])=>{const x=d[id]||{status:'untested',note:''},old=A.clean(legacy())[id];return '<form data-beta-check="'+id+'" class="card"><h3>'+esc(label)+'</h3><p>'+esc(description)+'</p>'+(old&&old.status!=='untested'?'<small>Unversioned earlier result: '+esc(old.status)+' — retest before marking this build.</small>':'')+'<label>Result <select name="status">'+A.statuses.map(s=>'<option value="'+s+'"'+(s===x.status?' selected':'')+'>'+s+'</option>').join('')+'</select></label><label>Optional issue or observation <textarea name="note" maxlength="1000" rows="3" style="width:100%;font:inherit;color:var(--text);background:var(--input);border:1px solid var(--border);border-radius:10px;padding:8px">'+esc(x.note)+'</textarea></label><button type="submit">Save result</button></form>'}).join('')+(!rows.length?'<p>No matching checks.</p>':'')+
'<p>Export includes only current build results, build number, export time and your notes. Review notes before sharing. No automatic upload.</p><button type="button" data-beta-export="current">Export current beta feedback JSON</button>')+
card('Earlier verification history','<p>Unversioned earlier checklist: '+older.pass+' passed · '+older.issue+' issues · '+older.blocked+' blocked.</p>'+previous.map(k=>{const s=A.summary(history()[k]);return '<div class="vrow"><span>'+esc(k)+'</span><small>'+s.pass+' passed · '+s.issue+' issues</small></div>'}).join('')+'<p>Earlier results remain local; export separately if needed. No earlier results are overwritten by retesting.</p>') }
document.addEventListener('submit',e=>{if(e.target.dataset.betaFilter){e.preventDefault();const f=formData(e.target);Object.assign(prefs(),{group:f.group,status:f.status,query:f.query});rerender();return}const id=e.target.dataset.betaCheck;if(!id)return;e.preventDefault();try{const f=new FormData(e.target);V().drafts.betaVerificationByBuildV5=A.update(history(),id,f.get('status'),f.get('note'));save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{if(!e.target.closest('[data-beta-export]'))return;if(!confirm('Export current build checklist results and your notes? Review the file before sharing.'))return;downloadText('pokemmo-v5-beta-feedback-'+A.build+'.json',JSON.stringify(A.report(A.current(history())),null,2),'application/json')});
moduleTabs.Settings.push('Beta testing');renderers['Beta testing']=panel;
})();