/* Foreground-only private reminders. No permission prompt, push subscription, or game access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ForegroundAlerts=api})(globalThis,function(){
'use strict';
function candidates(schedules,reports,{now=Date.now(),lead=10,world=true,categories=[]}={}){
 const allowed=new Set(categories),horizon=now+Math.max(0,Math.min(120,Number(lead)||0))*60000,out=[];
 for(const e of schedules||[]){
  if(!e||typeof e.id!=='string'||typeof e.title!=='string'||!allowed.has(e.category)||!Number.isFinite(e.target)||e.target<now-7200000||e.target>horizon)continue;
  out.push({key:JSON.stringify(['schedule',e.id,e.target]),title:e.title,detail:e.label,at:e.target,expires:e.target+7200000,link:e.link,kind:'schedule'});
 }
 if(world)for(const r of reports||[]){
  if(!r||!['alpha','swarm'].includes(r.kind)||typeof r.id!=='string'||typeof r.title!=='string'||!Number.isFinite(r.observedAt)||r.observedAt>now||!Number.isFinite(r.expiresAt)||r.expiresAt<=now)continue;
  out.push({key:JSON.stringify(['world',r.id,r.kind,r.species,r.region,r.area,r.observedAt]),title:r.title,detail:[r.region,r.area,'Reported window'].filter(Boolean).join(' · '),at:r.expiresAt,expires:r.expiresAt,link:'World|Sightings',kind:'world'});
 }
 const unique=new Map(out.map(x=>[x.key,x]));
 return [...unique.values()].sort((a,b)=>Number(b.kind==='world')-Number(a.kind==='world')||a.at-b.at||a.key.localeCompare(b.key));
}
function active(rows,dismissed,now){return rows.filter(x=>x.expires>now&&!Object.hasOwn(dismissed||{},x.key))}
return {candidates,active};
});
(function(){
'use strict';
if(typeof document==='undefined'||typeof renderers==='undefined')return;
const A=V5ForegroundAlerts,types=['Rematches','Raids','Farming','Rotations','Personal'],prefs=()=>V().ui.foregroundAlertsV5??={enabled:false,world:true,lead:10,categories:[...types],dismissed:{}};
const oldNotifications=renderers.Notifications;
function settings(){
 const p=prefs(),cats=Array.isArray(p.categories)?p.categories:types;
 return card('On-screen alert inbox','<p>Shows current community encounter reports and upcoming personal reminders while this companion is open and visible. No sound, system permission, device push, background delivery or automatic game tracking. Dismissing an alert does not complete the encounter.</p><form data-foreground-alert-settings><label class="check"><input type="checkbox" name="enabled" '+(p.enabled?'checked':'')+'> Enable on-screen alerts for this character</label><label class="check"><input type="checkbox" name="world" '+(p.world!==false?'checked':'')+'> Current Alpha and Swarm reports (when feed connected)</label>'+field('lead','Minutes before personal reminder',p.lead??10,'number','min="0" max="120"')+types.map(k=>'<label class="check"><input type="checkbox" name="'+k+'" '+(cats.includes(k)?'checked':'')+'> '+esc(k)+'</label>').join('')+'<button type="submit">Save on-screen alert settings</button></form><button type="button" data-foreground-alert-reset>Restore dismissed alerts</button>');
}
if(typeof oldNotifications==='function')renderers.Notifications=()=>settings()+oldNotifications();
let shown=[],signature='',owner=null;
function refresh(){
 if(document.hidden||typeof startupPending!=='undefined'&&startupPending)return;
 const p=prefs(),host=document.getElementById('content');if(!host)return;
 let banner=host.querySelector('[data-foreground-alert-inbox]');
 if(!p.enabled){banner?.remove();shown=[];signature='';return}
 const now=Date.now(),rows=A.candidates(typeof v5CalendarAlertRecords==='function'?v5CalendarAlertRecords(now):[],p.world!==false&&typeof rootForegroundWorldReports==='function'?rootForegroundWorldReports():[],{now,lead:p.lead,world:p.world!==false,categories:Array.isArray(p.categories)?p.categories:types});
 const active=A.active(rows,p.dismissed,now),next=active.slice(0,8);
 if(!next.length){banner?.remove();shown=[];signature='';return}
 const key=JSON.stringify([state.current,next,active.length]);
 if(owner===state.current&&signature===key&&banner)return;
 if(owner===state.current&&banner?.contains(document.activeElement))return;
 shown=next;owner=state.current;signature=key;
 if(!banner){banner=document.createElement('aside');banner.dataset.foregroundAlertInbox='1';banner.className='card';banner.setAttribute('aria-label','On-screen alerts');host.prepend(banner)}
 banner.innerHTML='<h3>On-screen alerts · '+shown.length+'</h3><small>Visible while the companion is open · '+(active.length>shown.length?(active.length-shown.length)+' additional alerts remain.':'Current reports and reminders, not verified game state.')+'</small>'+shown.map((x,i)=>'<div class="vrow"><div><b>'+esc(x.title)+'</b><small>'+esc(x.detail||'')+' · '+esc(timeText(x.at))+'</small></div><div class="flex"><button type="button" data-foreground-alert-open="'+i+'">Open</button><button type="button" data-foreground-alert-dismiss="'+i+'">Dismiss</button></div></div>').join('')+'<button type="button" data-foreground-alert-settings-open>Alert settings</button>';
}
const previous=render;render=function(){previous();refresh()};
document.addEventListener('submit',e=>{if(sub!=='Notifications'||!e.target.hasAttribute('data-foreground-alert-settings'))return;e.preventDefault();const f=formData(e.target),p=prefs();p.enabled=!!f.enabled;p.world=!!f.world;p.lead=Math.max(0,Math.min(120,Number(f.lead)||0));p.categories=types.filter(k=>!!f[k]);save();signature='';rerender()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-foreground-alert-dismiss],[data-foreground-alert-open],[data-foreground-alert-reset],[data-foreground-alert-settings-open]');if(!b)return;
 if(b.hasAttribute('data-foreground-alert-settings-open')){go('Settings','Notifications');return}
 if(b.hasAttribute('data-foreground-alert-reset')&&sub==='Notifications'){prefs().dismissed={};save();signature='';rerender();return}
 if(owner!==state.current)return;
 const idx=Number(b.dataset.foregroundAlertDismiss??b.dataset.foregroundAlertOpen),r=shown[idx];if(!Number.isInteger(idx)||!r)return;
 if(b.hasAttribute('data-foreground-alert-open')){const [m,s]=String(r.link||'').split('|');if(moduleTabs[m]?.includes(s))go(m,s);return}
 const p=prefs(),now=Date.now();p.dismissed??={};for(const [k,t] of Object.entries(p.dismissed))if(!Number.isFinite(t)||t<=now)delete p.dismissed[k];
 if(Object.keys(p.dismissed).length>=500)delete p.dismissed[Object.keys(p.dismissed)[0]];
 p.dismissed[r.key]=r.expires;save();signature='';b.blur();refresh();
});
setInterval(refresh,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
