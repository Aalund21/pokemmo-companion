/* Standalone extension for the existing Playthrough panel. */
(function(){
'use strict';
const T=V5PlaythroughTiming;
const history=()=>V().drafts.playthroughTimingV5??=[];
const sessions=()=>V().drafts.playthroughSessionsV5??=[];
const active=()=>V().drafts.challengeV5?.run;
const localTime=t=>{const d=new Date(t),pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())};
const timestamp=(name,label,at)=>field(name,label,localTime(at),'datetime-local','step="1" required');
function timingPanel(){
 const run=active(),rows=history(),log=sessions(),now=Date.now(),open=log.at(-1)?.logoutAt===null;
 let body='<p>Only time logged into this character counts, including idle time while still logged in. Offline gaps do not count. Record actual login/logout times, not companion app open/close times. Automatic game session detection is not enabled. A chat message may establish observed activity, but silence does not establish logout.</p>';
 body+='<p><b>'+ (open?'Open session — actual logout not yet confirmed':'No open session')+'</b></p>';
 body+='<form data-playthrough-timing="'+(open?'logout':'login')+'">'+timestamp('at',open?'Actual logout time':'Actual login time',now)+'<label class="check"><input type="checkbox" name="confirmed"> I confirm this character '+(open?'logged out':'logged in')+' at this time</label><button type="submit">'+(open?'Record logout':'Record login')+'</button></form>';
 if(run){
 let total;try{total=T.sessionTime(log,run.startedAt,now,now)}catch(err){body+='<p>'+esc(err.message)+'</p>'}
 if(total)body+='<p>Confirmed closed-session time since run start: '+esc(T.elapsed(total.elapsedMs))+(open?' · Open session time pending confirmation':'')+'</p>';
 body+='<form data-playthrough-timing="record">'+grid(select('region','Region',T.REGIONS,'')+select('goal','Completion goal',[['regional-story','Regional storyline'],['custom-challenge','Custom challenge goal']],'regional-story')+timestamp('startedAt','Actual regional / goal start',run.startedAt)+timestamp('finishedAt','Actual completion time',now))+field('evidence','Actual milestone / review note','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="confirmed"> I completed this exact goal and recorded all character sessions in this interval</label>'+(open?'<label class="check"><input type="checkbox" name="confirmOpen"> I confirm this open session remained logged in through the entered completion time</label>':'')+'<button type="submit">Save completion time</button></form>';
 }else body+='<p>Start a playthrough run before recording completion.</p>';
 body+='<details><summary>Recent character sessions</summary>'+log.slice(-20).reverse().map(x=>'<div class="vrow"><span>'+esc(timeText(x.loginAt)+' → '+(x.logoutAt===null?'Unconfirmed logout':timeText(x.logoutAt)))+'</span><span>'+esc(x.logoutAt===null?'Pending':T.elapsed(x.logoutAt-x.loginAt))+'</span></div>').join('')+'</details>';
 body+=rows.length?rows.slice().sort((a,b)=>b.finishedAt-a.finishedAt).map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.goal+' · '+x.runName)+'</b><small>'+esc(timeText(x.startedAt)+' → '+timeText(x.finishedAt))+'</small><small>'+esc(x.rules.mode+' · '+x.evidence+' · Self-reported')+'</small></div><span>'+esc(x.clock==='login-sessions-v1'?T.elapsed(x.elapsedMs)+' · '+x.sessionCount+' sessions':'Legacy wall-clock time — not comparable')+'</span></div>').join(''):'<p>No saved completion times.</p>';
 return details('Character sessions and playthrough completion history',body,'v5playthrough-timing');
}
// Compact readout stays visible at the top of gameplay reference pages.
function timerStrip(){
 const run=active();if(!run)return '';
 try{
 const now=Date.now(),snap=T.clock(sessions(),run.startedAt,now),running=snap.status==='provisional';
 const status=running?'Running estimate — confirm logout':'Paused — no open session';
 return '<div class="card" data-playthrough-clock-strip><div class="spread"><div><small>'+esc(run.name)+' · '+esc(run.rules.mode)+'</small><div style="font-size:1.65rem;font-variant-numeric:tabular-nums;font-weight:700" data-playthrough-clock="'+snap.confirmedMs+'" data-open-at="'+(snap.openAt??'')+'">'+esc(T.elapsed(snap.estimatedMs))+'</div></div>'+pill(status,running?'waiting':'neutral')+'</div><small>Confirmed: '+esc(T.elapsed(snap.confirmedMs))+' · Offline gaps excluded'+(running?' · Open session time provisional':'')+'</small><div>'+btn('go','Session controls & completion history','Adventure|Playthrough')+'</div></div>';
 }catch(err){return card('Playthrough timer','<p>'+esc(err.message)+'</p>')}
}
const previous=renderers.Playthrough;
if(typeof previous==='function')renderers.Playthrough=()=>timerStrip()+previous()+timingPanel();
for(const name of ['Map atlas','Map','Area reference','Routes','Overview']){
 const renderPage=renderers[name];if(typeof renderPage==='function')renderers[name]=()=>timerStrip()+renderPage();
}
// One foreground display update, no re-render, storage writes, game access or network.
function tick(){
 const nodes=document.querySelectorAll('[data-playthrough-clock]');
 if(!nodes.length||document.hidden)return;
 const now=Date.now();
 for(const node of nodes){const snap={confirmedMs:Number(node.dataset.playthroughClock),openAt:node.dataset.openAt===''?null:Number(node.dataset.openAt)};
 try{node.textContent=T.elapsed(T.clockValue(snap,now))}catch{node.textContent='Timing needs review'}
 }
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',tick);
document.addEventListener('submit',e=>{const action=e.target.dataset.playthroughTiming;if(!action)return;e.preventDefault();try{const input=formData(e.target),now=Date.now();if(action==='login'||action==='logout'){V().drafts.playthroughSessionsV5=T[action](sessions(),input,now)}else if(action==='record'){const old=history(),next=T.record(old,active(),input,now,sessions());if(next===old)return alert('Already recorded');V().drafts.playthroughTimingV5=next}else throw Error('Unknown timing action');save();rerender()}catch(err){alert(err.message)}});
})();
