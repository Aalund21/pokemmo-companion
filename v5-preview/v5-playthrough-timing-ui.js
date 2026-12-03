/* Standalone extension for the existing Playthrough panel. */
(function(){
'use strict';
const T=V5PlaythroughTiming;
const history=()=>V().drafts.playthroughTimingV5??=[];
const active=()=>V().drafts.challengeV5?.run;
const localTime=t=>{const d=new Date(t),pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())};
function timingPanel(){
 const run=active(),rows=history();
 let body='<p>Record actual regional storyline or custom-goal completion. Wall-clock elapsed time includes breaks and offline time. These are private self-reported records, not proof of challenge eligibility, a certified speedrun, or a story unlock.</p>';
 if(run){
 body+='<p>Run started '+esc(timeText(run.startedAt))+' · '+esc(T.elapsed(Math.max(0,Date.now()-run.startedAt)))+' elapsed as of this view.</p><form data-playthrough-timing="record">'+grid(select('region','Region',T.REGIONS,'')+select('goal','Completion goal',[['regional-story','Regional storyline'],['custom-challenge','Custom challenge goal']],'regional-story')+field('startedAt','Actual regional / goal start',localTime(run.startedAt),'datetime-local','step="1" required')+field('finishedAt','Actual completion time',localTime(Date.now()),'datetime-local','step="1" required'))+field('evidence','Actual milestone / review note','','text','required maxlength="240"')+'<label class="check"><input type="checkbox" name="confirmed"> I completed this exact goal during this run</label><button type="submit">Save completion time</button></form>';
 }else body+='<p>Start a playthrough run before recording completion.</p>';
 body+=rows.length?rows.slice().sort((a,b)=>b.finishedAt-a.finishedAt).map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.goal+' · '+x.runName)+'</b><small>'+esc(timeText(x.startedAt)+' → '+timeText(x.finishedAt))+'</small><small>'+esc(x.rules.mode+' · '+x.evidence+' · Self-reported')+'</small></div><span>'+esc(T.elapsed(x.elapsedMs))+'</span></div>').join(''):'<p>No saved completion times.</p>';
 return details('Playthrough completion history',body,'v5playthrough-timing');
}
const previous=renderers.Playthrough;
if(typeof previous==='function')renderers.Playthrough=()=>previous()+timingPanel();
document.addEventListener('submit',e=>{if(e.target.dataset.playthroughTiming!=='record')return;e.preventDefault();try{const old=history(),next=T.record(old,active(),formData(e.target));if(next===old)return alert('Already recorded');V().drafts.playthroughTimingV5=next;save();rerender()}catch(err){alert(err.message)}});
})();
