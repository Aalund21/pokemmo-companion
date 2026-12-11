'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
test('current shell registers six existing foreground tasks once and keeps disabled Alpha polling disabled',()=>{
 const shell=read('index.html'),discord=read('v5-discord-feed-ui.js'),egg=read('v5-optimizer-ui.js'),play=read('v5-playthrough-timing-ui.js');
 const sources=[shell,discord,egg,play];
 a.equal(sources.reduce((n,s)=>n+(s.match(/V5VisibleTicker\.add\(/g)||[]).length,0),6);
 a.ok(sources.every(s=>!s.includes('setInterval(')));
 a.ok(shell.indexOf('src="v5-visible-ticker.js"')<shell.indexOf('V5VisibleTicker.add('));
 a.match(shell,/function pollAlpha41\(manual=false\)\{return;/);
 a.match(shell,/if\(!document.hidden\)syncReminders41\(\)/);
 a.match(discord,/calendarDialogOpen\(\)\|\|document.hidden/);
 a.match(discord,/Date.now\(\)-lastAttempt<120000/);
});
test('browser lifecycle stops the shared timer and resumes once without replaying missed ticks',()=>{
 let now=0,id=0,hidden=false;const timers=new Map(),doc={},win={},seen=[];
 const frame={document:{get hidden(){return hidden},addEventListener:(n,f)=>doc[n]=f},window:{addEventListener:(n,f)=>win[n]=f},Date:{now:()=>now},setTimeout:(f,ms)=>{timers.set(++id,{f,ms});return id},clearTimeout:i=>timers.delete(i),console};
 vm.runInNewContext(read('v5-visible-ticker.js'),frame);
 frame.V5VisibleTicker.add(1000,t=>seen.push(t));a.equal(timers.size,1);
 hidden=true;doc.visibilitychange();a.equal(timers.size,0);
 now=130000;hidden=false;doc.visibilitychange();a.deepEqual(seen,[130000]);a.equal(timers.size,1);
 win.pageshow();a.deepEqual(seen,[130000]);win.pagehide();a.equal(timers.size,0);
 now=200000;win.pageshow();a.deepEqual(seen,[130000,200000]);a.equal(timers.size,1);
});