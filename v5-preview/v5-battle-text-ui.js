(function(){
'use strict';
const A=V5BattleText;
let preview=null,scan=null,serial=0,running=false;
const history=()=>V().drafts.battleMessagesV5??=[];
const moves=()=>v5Data('moves')||[];
function panel(){
 const rows=history(),version=V().drafts.patchReviewV5?.currentVersion||'',owner=state.current,q=preview?.owner===owner?preview:null;
 return section('Battle message review','Read visible messages from private gameplay evidence; no live game access.')+
 card('Manual transcription','<p>Use the exact text displayed in the recording, including punctuation. English patterns are provisional; exact move names are checked against your imported official move table. Actor names may be nicknames. Unrecognized text is not silently repaired or interpreted.</p><form data-battle-message-review="1">'+field('recordingRef','Private recording reference','','text','maxlength="100" required')+field('gameVersion','Recorded game version',version,'text','maxlength="160" required')+field('seconds','Recording timestamp (seconds)','','number','min="0" step="0.001" required')+'<label class="vfield">Visible battle message<textarea name="text" rows="3" maxlength="500" required style="width:100%"></textarea></label><button type="submit" name="action" value="preview">Preview message</button><label class="check"><input type="checkbox" name="confirmed">I checked the exact message and timestamp against the recording</label><button type="submit" name="action" value="save">Save reviewed message</button></form>'+'<p id="v5-battle-message-preview">'+esc(q?.result?JSON.stringify(q.result):'')+'</p>')+
 card('Optional local text detection','<p>Select a video and a normalized crop containing only battle dialogue, never chat. On browsers with the local TextDetector API, sample up to 40 frames and group adjacent repeated messages. Other browsers can use manual transcription. No external OCR service is used. Browser recognition can misread or omit text.</p><form id="v5-battle-text-scan"><label class="vfield">Local gameplay recording<input type="file" name="video" accept="video/*"></label>'+field('start','Start time (seconds)',0,'number','min="0" step="0.1"')+field('interval','Sample interval (seconds)',1,'number','min="0.5" max="5" step="0.1"')+field('count','Maximum samples',20,'number','min="1" max="40" step="1"')+['x','y','w','h'].map((k,i)=>field(k,['Crop left fraction','Crop top fraction','Crop width fraction','Crop height fraction'][i],[0,.7,1,.3][i],'number','min="0" max="1" step="0.01"')).join('')+'<button type="button" data-battle-text-scan="1">Scan local video</button><button type="button" data-battle-text-cancel="1">Cancel scan</button><p id="v5-battle-text-status" role="status"></p><div id="v5-battle-text-results"></div></form>')+
 card('Reviewed messages','<p>'+rows.length+' retained messages. Repeated messages at separate times can be the same displayed event; no attack count, target, stage total or HP attribution is inferred.</p>'+rows.slice(-50).reverse().map((r,i)=>'<details><summary>'+esc(r.recordingRef+' · '+r.seconds.toFixed(2)+' s · '+r.event.kind)+'</summary><p>'+esc(r.text)+'</p><p>'+esc(r.gameVersion+' · '+(r.event.move?.name||r.event.actor||'No actor assigned'))+'</p><button type="button" data-battle-text-remove="'+(rows.length-1-i)+'">Remove reviewed message</button></details>').join('')+'<button type="button" data-battle-text-export="1">Export private reviewed messages</button>');
}
function messageForm(){return document.querySelector('form[data-battle-message-review]')}
document.addEventListener('submit',e=>{if(!e.target.dataset.battleMessageReview)return;e.preventDefault();try{
 const v=formData(e.target);if(e.submitter?.value==='save'){const seconds=v.seconds===''?NaN:Number(v.seconds),r=A.confirmEvent(history(),{...v,seconds,confirmed:v.confirmed===true},moves());history().push(r);save();preview=null;rerender();return}
 const q=A.parse(v.text,moves());preview={owner:state.current,result:q};const el=document.getElementById('v5-battle-message-preview');if(el)el.textContent=q?JSON.stringify(q):'No candidate';
 }catch(err){alert(err.message)}});
function wait(v,event,action){return new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);v.removeEventListener(event,ok);v.removeEventListener('error',bad)};function ok(){cleanup();resolve()}function bad(){cleanup();reject(Error('Video decoding failed'))}v.addEventListener(event,ok,{once:true});v.addEventListener('error',bad,{once:true});timer=setTimeout(()=>{cleanup();reject(Error('Video seek timed out'))},12000);try{action()}catch(e){cleanup();reject(e)}})}
function show(f,q){const out=f.querySelector('#v5-battle-text-results');out.replaceChildren();if(!q)return;for(const [i,g] of q.groups.entries()){const line=document.createElement('p');line.textContent=g.first.toFixed(2)+'–'+g.last.toFixed(2)+' s · '+g.candidate.kind+' · '+g.candidate.status+' · '+g.candidate.text;out.append(line);const b=document.createElement('button');b.type='button';b.dataset.battleTextPick=String(i);b.textContent='Copy candidate to review form';out.append(b)}}
async function run(f){
 if(running)throw Error('Cancel or finish current scan first');
 if(typeof globalThis.TextDetector!=='function')throw Error('Local text detection unavailable in this browser. Use manual transcription.');
 const v=formData(f),file=f.elements.video.files?.[0],start=Number(v.start),step=Number(v.interval),count=Number(v.count),crop=['x','y','w','h'].map(k=>v[k]===''?NaN:Number(v[k]));
 if(!file||!file.size||file.size>512*1024*1024||!Number.isFinite(start)||start<0||!Number.isFinite(step)||step<.5||step>5||!Number.isInteger(count)||count<1||count>40||crop.some(x=>!Number.isFinite(x)||x<0||x>1)||crop[2]<.02||crop[3]<.02||crop[0]+crop[2]>1.00000001||crop[1]+crop[3]>1.00000001)throw Error('Choose valid video, time range and dialogue crop');
 const owner=state.current,id=++serial,active=()=>id===serial&&owner===state.current&&f.isConnected,st=f.querySelector('#v5-battle-text-status'),video=document.createElement('video'),url=URL.createObjectURL(file);running=true;scan=null;show(f,null);video.preload='auto';video.muted=true;video.playsInline=true;
 try{
  st.textContent='Opening local recording';await wait(video,'loadeddata',()=>{video.src=url;video.load()});if(!active())return;
  if(!Number.isFinite(video.duration)||start>=video.duration||video.videoWidth*video.videoHeight>16000000)throw Error('Video dimensions or start time outside limits');
  const detector=new globalThis.TextDetector(),cv=document.createElement('canvas'),[x,y,w,h]=crop,sw=w*video.videoWidth,sh=h*video.videoHeight,scale=Math.min(1,1600/Math.max(sw,sh));cv.width=Math.max(1,Math.round(sw*scale));cv.height=Math.max(1,Math.round(sh*scale));const cx=cv.getContext('2d'),rows=[],readCandidates=A.createCandidateReader(moves());
  for(let i=0;i<count;i++){const t=start+i*step;if(t>=video.duration||!active())break;st.textContent='Reading sample '+(i+1)+' / '+count;
   if(Math.abs(video.currentTime-t)>.001||video.readyState<2||video.seeking)await wait(video,'seeked',()=>{video.currentTime=t});if(!active())return;
   let candidates=[];if(video.readyState>=2&&Math.abs(video.currentTime-t)<=.1){cx.drawImage(video,x*video.videoWidth,y*video.videoHeight,sw,sh,0,0,cv.width,cv.height);const text=await detector.detect(cv);if(!active())return;candidates=readCandidates(text.slice(0,100).map(z=>z.rawValue))}
   rows.push({seconds:t,candidates});
  }
  if(active()){scan={owner,form:f,groups:A.groupSamples(rows,step)};show(f,scan);st.textContent=rows.length+' samples · '+scan.groups.length+' candidate message runs. Inspect actual footage before saving.'}
 }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);running=false}
}
document.addEventListener('input',e=>{if(e.target.closest('#v5-battle-text-scan')){serial++;scan=null;const f=e.target.closest('#v5-battle-text-scan');show(f,null);f.querySelector('#v5-battle-text-status').textContent='Scan settings changed. Scan again.'}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-battle-text-scan],[data-battle-text-cancel],[data-battle-text-pick],[data-battle-text-remove],[data-battle-text-export]');if(!b)return;try{
 if(b.dataset.battleTextCancel!==undefined){serial++;scan=null;const f=b.closest('form');show(f,null);f.querySelector('#v5-battle-text-status').textContent='Scan cancelled.';return}
 if(b.dataset.battleTextScan!==undefined){const f=b.closest('form');void run(f).catch(err=>{if(f.isConnected)f.querySelector('#v5-battle-text-status').textContent=err.message});return}
 if(b.dataset.battleTextPick!==undefined){const g=scan?.owner===state.current&&scan.form===b.closest('form')?scan.groups[Number(b.dataset.battleTextPick)]:null,f=messageForm();if(!g||!f)throw Error('Scan candidate unavailable');f.elements.text.value=g.candidate.text;f.elements.seconds.value=g.first;f.elements.confirmed.checked=false;f.scrollIntoView({block:'start'});return}
 if(b.dataset.battleTextExport!==undefined){if(confirm('Export private reviewed battle messages locally?'))downloadText('pokemmo-battle-messages.json',JSON.stringify({schema:1,messages:history()}),'application/json');return}
 const i=Number(b.dataset.battleTextRemove);if(Number.isInteger(i)&&history()[i]&&confirm('Remove this reviewed message only?')){history().splice(i,1);save();rerender()}
 }catch(err){alert(err.message)}});
moduleTabs.Settings.push('Battle message review');renderers['Battle message review']=panel;
})();
