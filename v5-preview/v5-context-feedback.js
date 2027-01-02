/* Local, user-reviewed contextual reports. No automatic submission or private state capture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ContextFeedback=api})(globalThis,function(){
'use strict';
const categories=Object.freeze(['Incorrect information','Missing information','Timer or progression','Layout or controls','Crash or error','Other']);
const kinds=Object.freeze(['page','section','control','timer']);
 // Fixed application-owned identifiers only; never capture arbitrary attribute values.
const features=Object.freeze([
 ['playthrough-clock','[data-playthrough-clock-strip]','Playthrough timer'],
 ['guide-map','[data-v5-report-guide]','Guide map'],
 ['playthrough-session','[data-playthrough-timing="login"],[data-playthrough-timing="logout"]','Character session controls'],
 ['playthrough-completion','[data-playthrough-timing="record"]','Completion record'],
 ['playthrough-rules','[data-challenge="rules"],[data-challenge="new"]','Playthrough settings'],
 ['playthrough-catch','[data-challenge="catch"]','Challenge catch record'],
 ['berry-schedule','[data-berry-schedule="plan"]','Berry schedule'],
 ['berry-comparison','[data-compare="1"]','Berry comparison'],
 ['ev-goal','[data-evgoal-save]','EV training goal'],
 ['story-build','[data-story-build-train]','Story build training'],
 ['rematch-log','[data-rematch-review="win"]','Rematch victory'],
 ['rematch-run','[data-rematch-run]','Rematch earnings run'],
 ['rematch-route','[data-rematch-recommend]','Rematch route'],
 ['gtl-production','[data-gtl-production]','Market production estimate'],
 ['gtl-cost','[data-gtl-cost-link]','Market cost allocation'],
 ['beta-check','[data-beta-check]','Beta verification checklist']
].map(x=>Object.freeze(x)));
const featureIds=new Set(features.map(x=>x[0]));
function label(v,max){return typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)}
function description(v){return typeof v==='string'&&v.trim()&&v.length<=2000&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)}
function context(input){
 if(!input||!label(input.module,60)||!label(input.page,80)||!kinds.includes(input.kind))throw Error('Choose a page or reportable component');
 const path=input.path??[];
 if(!Array.isArray(path)||path.length>32||path.some(x=>!Number.isSafeInteger(x)||x<0||x>100000)||(input.kind==='page'?path.length!==0:path.length===0))throw Error('Invalid component position');
 const feature=input.feature??null;
 if(feature!==null&&(!featureIds.has(feature)||input.kind==='page'||(feature==='playthrough-clock')!==(input.kind==='timer')))throw Error('Invalid stable feature identifier');
 const guide=feature==='guide-map'&&input.guide!==undefined?guideContext(input.guide):null;
 if(guide&&(input.module!=='Adventure'||input.page!=='Playthrough'||input.kind!=='control'))throw Error('Guide context belongs only to a current Adventure map');
 return {module:input.module.trim(),page:input.page.trim(),kind:input.kind,path:path.slice(),...(feature===null?{}:{feature}),...(guide?{guide}:{})};
}
const guideStatuses=Object.freeze({walk:'Original-map reference line',partial:'Partial reference line',pin:'Destination pin only','doorway-walk':'Reference line to next doorway','doorway-pin':'Next doorway only','navigation-arrival':'Previous area arrival only','gate-arrival':'Gate arrival reference','cave-arrival':'Cave arrival reference','gym-door':'Gym doorway reference',boundary:'Original map boundary reference','same-interaction':'Same interaction reference',landmark:'Story landmark only',scene:'NPC appearance only',room:'Room reference only',trigger:'Original trigger only',unavailable:'No line or marker',unconfirmed:'Map presentation not confirmed','local-reference':'Local reviewed map reference'});
function guideContext(input){
 if(!input||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(input.region)||!label(input.area,100)||!label(input.mapArea,100)||!label(input.step,200)||!Object.hasOwn(guideStatuses,input.status))throw Error('Choose the current Guide map step');
 if(input.mapSection!==undefined&&!label(input.mapSection,160))throw Error('Invalid public map section');
 return {region:input.region,area:input.area.trim(),mapArea:input.mapArea.trim(),step:input.step.trim(),status:input.status,...(input.mapSection===undefined?{}:{mapSection:input.mapSection.trim()})};
}
function revision(value){return typeof value==='string'&&/^[a-f0-9]{40}$/.test(value)?value:null}
function create(input,history=[],now=Date.now()){
 if(!Array.isArray(history)||history.length>=500)throw Error('Local report limit reached; export and clear reviewed reports');
 if(!label(input.id,120)||history.some(x=>x.id===input.id)||!label(input.build,40)||!categories.includes(input.category)||!description(input.description)||input.confirmed!==true||!Number.isSafeInteger(now)||now<=0)throw Error('Describe the problem and confirm the report preview');
 const target=context(input.target),component=typeof input.component==='string'?input.component.trim():'';
 if(component&&!label(component,120))throw Error('Use a short non-private feature label');
 const row={id:input.id,build:input.build,revision:revision(input.revision),at:now,target,component,category:input.category,description:input.description.trim()};
 return [...history,row];
}
function exportReport(row){
 if(!row||!label(row.id,120)||!label(row.build,40)||!Number.isSafeInteger(row.at)||row.at<=0||!categories.includes(row.category)||!description(row.description)||typeof row.component!=='string'||row.component&&!label(row.component,120))throw Error('Invalid report');
 return {format:'pokemmo-v5-context-feedback-v1',report:{id:row.id,build:row.build,revision:revision(row.revision),at:row.at,target:context(row.target),component:row.component,category:row.category,description:row.description}};
}
const githubIssues='https://github.com/Aalund21/pokemmo-companion/issues/new';
function githubDraft(row,{title,summary}={}){
 const {report}=exportReport(row);
 if(!label(title,100)||!description(summary)||summary.length>1200)throw Error('Enter a title and a short, non-private description for GitHub.');
 // Quote user-written report text as plain Markdown, not commands, images, or mentions.
 const quote=v=>v.replace(/[\\`*_{}\[\]()#+\-.!|~<>]/g,'\\$&').replace(/@/g,'&#64;');
 const t=report.target,build=/^\d{1,8}(?:\.\d{1,8}){1,4}$/.test(report.build)?report.build:'Unspecified';
 const body=[
  '### Companion report', '',
  '- Build: '+build,
  '- Revision: '+(report.revision||'Unknown (not recorded)'),
  '- Page: '+quote(t.module+' → '+t.page),
  '- Target: '+t.kind,
  ...(t.feature?['- Feature: '+t.feature]:[]),
  ...(t.path.length?['- Position: '+t.path.join(' / ')]:[]),
  ...(t.guide?['- Region: '+t.guide.region,'- Area: '+quote(t.guide.area),'- Map area: '+quote(t.guide.mapArea),'- Map section: '+(t.guide.mapSection?quote(t.guide.mapSection):'Unknown (not confirmed)'),'- Guide objective: '+quote(t.guide.step),'- Map presentation: '+guideStatuses[t.guide.status]]:[]),
  '- Category: '+report.category,
  '', '### What happened and what should happen instead?', '',
  ...summary.trim().split(/\r?\n/).map(x=>'> '+quote(x))
 ].join('\n');
 const cleanTitle=title.trim().replace(/@/g,'＠');
 const draft=githubIssues+'?'+new URLSearchParams({title:cleanTitle,body});
 // Do not silently truncate longer (especially multilingual) reports.
 return {title:cleanTitle,body,url:draft.length<=3800?draft:null};
}
return {categories,kinds,features,context,guideContext,guideStatuses,revision,create,exportReport,githubIssues,githubDraft};
});
