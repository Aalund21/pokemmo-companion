/* Local-only synthetic reference card video. No game access, capture or audio. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.V5PiPLab=api;api.mount(root.document)}})(globalThis,function(){
'use strict';
const cards=Object.freeze({
 directions:Object.freeze({title:'EXAMPLE DIRECTIONS',lines:Object.freeze(['Up 4 tiles','Right 6 tiles','Down 2 tiles']),foot:'Manual reference • invented example'}),
 trainer:Object.freeze({title:'EXAMPLE TRAINER',lines:Object.freeze(['Water-type opponent','Review Electric / Grass moves','Confirm the actual battle']),foot:'Synthetic example • no live detection'}),
 collect:Object.freeze({title:'EXAMPLE COLLECTION',lines:Object.freeze(['Key: recorded','Hidden item: not recorded','Exit: check requirements']),foot:'Synthetic example • no progress updates'})
});
function card(id){if(!Object.hasOwn(cards,id))throw Error('Unknown synthetic reference');return cards[id]}
function draw(canvas,id){
 const c=card(id),x=canvas.getContext('2d');if(!x)throw Error('Canvas unavailable');
 x.fillStyle='#10222e';x.fillRect(0,0,640,360);x.fillStyle='#83dcb8';x.font='bold 32px system-ui,sans-serif';x.fillText(c.title,24,46);
 x.fillStyle='#a3b5c5';x.font='19px system-ui,sans-serif';x.fillText('COMPANION • TEST CARD',24,77);
 for(const [i,line] of c.lines.entries()){x.fillStyle='#294052';x.fillRect(24,100+i*65,592,53);x.fillStyle='#edf5f8';x.font='bold 28px system-ui,sans-serif';x.fillText(line,40,136+i*65,560)}
 x.fillStyle='#a3b5c5';x.font='20px system-ui,sans-serif';x.fillText(c.foot,24,334,592);
}
function support(canvas,video,doc){
 let webkit=false;try{webkit=video.webkitSupportsPresentationMode?.('picture-in-picture')===true}catch{}
 return {canvasStream:typeof canvas.captureStream==='function',standard:typeof video.requestPictureInPicture==='function'&&doc.pictureInPictureEnabled!==false,webkit,ready:video.readyState>=2&&video.videoWidth>0,standalone:doc.defaultView?.navigator?.standalone===true||doc.defaultView?.matchMedia?.('(display-mode: standalone)').matches===true};
}
function makeStream(canvas,video,id){
 if(typeof canvas.captureStream!=='function')throw Error('Canvas-generated video is unsupported in this browser.');
 const stream=canvas.captureStream(1);try{if(stream.getVideoTracks().length!==1||stream.getAudioTracks().length!==0)throw Error('Expected one local video track and no audio.');video.srcObject=stream;draw(canvas,id);stream.getVideoTracks()[0].requestFrame?.();return stream}catch(e){release(video,stream);throw e}
}
function release(video,stream){try{video.pause()}catch{}for(const t of stream?.getTracks()||[])t.stop();video.srcObject=null}
function enter(video,doc,canvas){
 const s=support(canvas,video,doc);if(!s.ready)throw Error('Video is not ready. Prepare and wait for the preview.');
 // Called directly from a real user tap: do not await another operation first.
 if(s.webkit){video.webkitSetPresentationMode('picture-in-picture');return Promise.resolve('requested-webkit')}
 if(s.standard)return Promise.resolve(video.requestPictureInPicture()).then(()=> 'requested-standard');
 throw Error('Native PiP is not exposed for this video. Try the video’s native controls.');
}
function mount(doc){
 const el=id=>doc.getElementById(id),canvas=el('canvas'),video=el('video'),select=el('card'),prepare=el('prepare'),pip=el('pip'),stop=el('stop'),status=el('status'),diagnostics=el('diagnostics');if(!canvas||!video)return;
 let stream=null,generation=0,active=false;
 const say=t=>{status.textContent=t},refresh=()=>{const s=support(canvas,video,doc);diagnostics.textContent=JSON.stringify({...s,pipActive:active,videoWidth:video.videoWidth,videoHeight:video.videoHeight},null,2);pip.disabled=!stream||!s.ready||!(s.standard||s.webkit);stop.disabled=!stream;prepare.disabled=!!stream};
 const clean=()=>{generation++;active=false;release(video,stream);stream=null;video.hidden=true;refresh()};
 const finish=()=>{if(active){clean();say('PiP closed. Local video released.')}else refresh()};
 const paint=()=>{draw(canvas,select.value);stream?.getVideoTracks()[0]?.requestFrame?.()};
 select.addEventListener('change',paint);
 prepare.addEventListener('click',async()=>{if(stream)return;const token=++generation;try{stream=makeStream(canvas,video,select.value);video.hidden=false;refresh();say('Preparing local silent video…');await video.play();if(token!==generation)return;paint();refresh();say(support(canvas,video,doc).ready?'Video prepared. Tap Open native Picture-in-Picture or use the video controls.':'Waiting for video data; if it stays blank, generated video may not work on this device.')}catch(e){if(token!==generation)return;clean();say('Could not prepare video: '+e.message)}});
 pip.addEventListener('click',()=>{try{const p=enter(video,doc,canvas);say('PiP requested. Confirm the actual floating window appears.');p.catch(e=>{say('PiP request rejected: '+e.message);refresh()})}catch(e){say(e.message);refresh()}});
 stop.addEventListener('click',async()=>{try{if(doc.pictureInPictureElement===video&&doc.exitPictureInPicture)await doc.exitPictureInPicture();else if(video.webkitPresentationMode==='picture-in-picture')video.webkitSetPresentationMode('inline')}catch{}finally{clean();say('Stopped. Local video released.')}});
 video.addEventListener('loadeddata',refresh);video.addEventListener('playing',refresh);
 video.addEventListener('error',()=>{clean();say('Local video playback failed; this browser may not support canvas-generated video.')});
 video.addEventListener('enterpictureinpicture',()=>{active=true;say('Native PiP opened.');refresh()});video.addEventListener('leavepictureinpicture',finish);
 video.addEventListener('webkitpresentationmodechanged',()=>{if(video.webkitPresentationMode==='picture-in-picture'){active=true;say('Native PiP opened.');refresh()}else finish()});
 doc.defaultView?.addEventListener('pagehide',clean);
 paint();refresh();
}
return {card,draw,support,makeStream,release,enter,mount};
});