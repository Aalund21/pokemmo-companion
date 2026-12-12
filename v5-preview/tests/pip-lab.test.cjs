const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-pip-lab.js');
function fixture(){
 const calls=[],track={stop(){calls.push('stop')},requestFrame(){calls.push('frame')}},stream={getVideoTracks:()=>[track],getAudioTracks:()=>[],getTracks:()=>[track]};
 const canvas={captureStream(n){calls.push(n);return stream},getContext(){return {fillRect(){},fillText(){}}}},video={readyState:2,videoWidth:640,pause(){calls.push('pause')}},doc={pictureInPictureEnabled:true};
 return {canvas,video,doc,stream,calls};
}
test('only fixed synthetic cards and silent local video are accepted',()=>{
 const {canvas,video,stream,calls}=fixture();
 assert.throws(()=>P.card('unknown'));
 assert.equal(P.makeStream(canvas,video,'directions'),stream);
 assert.equal(video.srcObject,stream);assert.deepEqual(calls,[1,'frame']);
 P.release(video,stream);assert.equal(video.srcObject,null);assert.deepEqual(calls,[1,'frame','pause','stop']);
});
test('native Safari PiP is requested directly; standard fallback is supported',async()=>{
 const {canvas,video,doc,calls}=fixture();
 video.webkitSupportsPresentationMode=()=>true;video.webkitSetPresentationMode=x=>calls.push(x);
 assert.equal(await P.enter(video,doc,canvas),'requested-webkit');assert.deepEqual(calls,['picture-in-picture']);
 video.webkitSupportsPresentationMode=()=>false;video.requestPictureInPicture=()=>{calls.push('standard');return Promise.resolve()};
 assert.equal(await P.enter(video,doc,canvas),'requested-standard');assert.deepEqual(calls,['picture-in-picture','standard']);
});
test('unsupported or unready video cannot be requested',()=>{
 const {canvas,video,doc}=fixture();
 assert.throws(()=>P.enter(video,doc,canvas),/not exposed/);
 video.readyState=0;assert.throws(()=>P.enter(video,doc,canvas),/not ready/);
 assert.throws(()=>P.makeStream({},video,'collect'),/unsupported/);
});
test('unexpected audio track is rejected and released',()=>{
 const {canvas,video,stream,calls}=fixture();stream.getAudioTracks=()=>[{}];
 assert.throws(()=>P.makeStream(canvas,video,'trainer'),/no audio/);assert.equal(video.srcObject,null);assert.deepEqual(calls,[1,'pause','stop']);
});
