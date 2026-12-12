/* Private character-local foreground reminders; no device push, new network polling, or game access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ForegroundAlerts=api})(globalThis,function(){
'use strict';
function eligibleReports(rows,{now=Date.now(),enabled=false,fresh=()=>false,completion=()=>''}={}){
 if(!enabled)return [];
 return (rows||[]).filter(r=>r&&['alpha','swarm','pheno'].includes(r.kind)&&typeof r.id==='string'&&Number.isFinite(r.observedAt)&&r.observedAt<=now&&Number.isFinite(r.expiresAt)&&r.expiresAt>now&&fresh(r.kind)&&completion(r)!=='done');
}
function candidates(schedules,reports,{now=Date.now(),lead=10,categories=[],world=true}={}){
 const allowed=new Set(categories),minutes=Number.isFinite(Number(lead))?Math.max(0,Math.min(120,Number(lead))):10,horizon=now+minutes*60000,out=[];
 for(const e of schedules||[]){
  if(!e||typeof e.id!=='string'||typeof e.name!=='string'||e.cat==='World reports'||!allowed.has(e.cat)||!Number.isFinite(e.at)||e.at<=now-7200000||e.at>horizon)continue;
  out.push({key:JSON.stringify(['schedule',e.id,e.at]),title:e.name,detail:e.cat,at:e.at,expires:e.at+7200000,kind:'schedule'});
 }
 if(world)for(const r of reports||[]){
  if(!r||!['alpha','swarm','pheno'].includes(r.kind)||typeof r.id!=='string'||!Number.isFinite(r.observedAt)||r.observedAt>now||!Number.isFinite(r.expiresAt)||r.expiresAt<=now)continue;
  const title=r.title||r.species||r.phenomenonType;
  if(typeof title!=='string'||!title.trim())continue;
  out.push({key:JSON.stringify(['world',r.id,r.kind,r.species,r.region,r.area,r.observedAt]),title,detail:[r.region,r.area,'Reported window'].filter(Boolean).join(' · '),at:r.expiresAt,expires:r.expiresAt,kind:'world',reportKind:r.kind});
 }
 return [...new Map(out.map(x=>[x.key,x])).values()].sort((a,b)=>Number(b.kind==='world')-Number(a.kind==='world')||a.at-b.at||a.key.localeCompare(b.key));
}
function active(rows,dismissed,now){return rows.filter(x=>x.expires>now&&!(Object.hasOwn(dismissed||{},x.key)&&Number.isFinite(dismissed[x.key])&&dismissed[x.key]>now))}
function dismiss(dismissed,row,now){
 const next=Object.fromEntries(Object.entries(dismissed||{}).filter(([,t])=>Number.isFinite(t)&&t>now).slice(-499));
 if(row&&row.expires>now)next[row.key]=row.expires;
 return next;
}
return {eligibleReports,candidates,active,dismiss};
});
(function(){
'use strict';
if(typeof document==='undefined'||typeof renderers==='undefined')return;
const A=V5ForegroundAlerts,prefs=()=>V().ui.foregroundAlertsV5??={enabled:false,world:true,dismissed:{}};
const previousNotifications=renderers.Notifications;
function settings(){
 const p=prefs();
 return card('On-screen alerts','<p>Optional character-local inbox while the companion is visible. Uses the existing reminder categories and lead time below. No sound, device permissions, push or automatic game tracking.</p><form data-foreground-alert-settings><label class="check"><input type="checkbox" name="enabled" '+(p.enabled===true?'checked':'')+'> Show on-screen alerts</label><label class="check"><input type="checkbox" name="world" '+(p.world!==false?'checked':'')+'> Include current community sightings</label><button type="submit">Save on-screen settings</button></form><button type="button" data-foreground-alert-reset>Restore dismissed alerts</button>');
}
if(typeof previousNotifications==='function')renderers.Notifications=()=>settings()+previousNotifications();
let owner=null,signature='';
function rows(now){
 const p=prefs();
 if(p.enabled!==true)return [];
 const n=notif41(),cats=REM_CATS.filter(k=>n.cats?.[k]===true);
 return A.active(A.candidates(schedules41(now),p.world!==false?(window.v5ForegroundWorldReports?.(now)||[]):[],{now,lead:n.lead,categories:cats,world:p.world!==false}),p.dismissed,now);
}
function refresh(){
 if(document.hidden||startupPending)return;
 const host=document.getElementById('content');if(!host)return;
 const p=prefs(),profile=V();
 let banner=host.querySelector('[data-foreground-alert-inbox]');
 if(p.enabled!==true){banner?.remove();owner=null;signature='';return}
 const all=rows(Date.now()),next=all.slice(0,8),key=JSON.stringify([next,all.length]);
 if(!next.length){banner?.remove();owner=null;signature='';return}
 if(owner===profile&&signature===key&&banner)return;
 const focused=owner===profile&&banner?.contains(document.activeElement)?document.activeElement:null;
 const focusKey=focused?.dataset.foregroundAlertKey,focusAction=focused?.dataset.foregroundAlertAction;
 if(!banner){banner=document.createElement('aside');banner.dataset.foregroundAlertInbox='1';banner.className='card';banner.setAttribute('aria-label','On-screen alerts');host.prepend(banner)}
 owner=profile;signature=key;
 banner.innerHTML='<h3>On-screen alerts · '+next.length+'</h3><small>Current reports and reminders, not verified game state.'+(all.length>next.length?' '+(all.length-next.length)+' more after dismissal.':'')+'</small>'+next.map(x=>'<div class="vrow"><div><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+' · '+esc(timeText(x.at))+'</small></div><div class="flex"><button type="button" data-foreground-alert-key="'+esc(x.key)+'" data-foreground-alert-action="open">Open</button><button type="button" data-foreground-alert-key="'+esc(x.key)+'" data-foreground-alert-action="dismiss">Dismiss</button></div></div>').join('')+'<button type="button" data-foreground-alert-settings-open>Alert settings</button>';
 if(focusKey){const match=[...banner.querySelectorAll('[data-foreground-alert-key]')].find(b=>b.dataset.foregroundAlertKey===focusKey&&b.dataset.foregroundAlertAction===focusAction);(match||banner.querySelector('[data-foreground-alert-settings-open]'))?.focus({preventScroll:true})}
}
const previousRender=window.render;
window.render=function(){previousRender.apply(this,arguments);refresh()};
document.addEventListener('submit',e=>{
 if(sub!=='Notifications'||!e.target.hasAttribute('data-foreground-alert-settings'))return;
 e.preventDefault();const f=formData(e.target),p=prefs();p.enabled=!!f.enabled;p.world=!!f.world;save();signature='';rerender();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-foreground-alert-key],[data-foreground-alert-reset],[data-foreground-alert-settings-open]');if(!b)return;
 if(b.hasAttribute('data-foreground-alert-settings-open')){go('Settings','Notifications');return}
 if(b.hasAttribute('data-foreground-alert-reset')){if(sub==='Notifications'){prefs().dismissed={};save();signature='';rerender()}return}
 if(owner!==V())return;
 const now=Date.now(),r=rows(now).find(x=>x.key===b.dataset.foregroundAlertKey);if(!r){refresh();return}
 if(b.dataset.foregroundAlertAction==='open'){
  if(r.kind==='world'){go('Dashboard','Overview');document.querySelector('[data-discord-latest="'+r.reportKind+'"]')?.scrollIntoView({block:'nearest'})}
  else if(r.detail==='Tasks')go('Settings','Personal tasks');
  else if(r.detail==='Watering'||r.detail==='Harvest')go('Workshop','Farming');
  else go('Dashboard','Timers');
  return;
 }
 if(b.dataset.foregroundAlertAction!=='dismiss')return;
 const p=prefs();p.dismissed=A.dismiss(p.dismissed,r,now);save();signature='';refresh();
});
V5VisibleTicker.add(15000,refresh);
})();
