/* Offline selected-crop HP bar measurement. Never accesses the running game. */
const V5BattleBar=(function(){
'use strict';
const rgb=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const distance=(a,b)=>Math.sqrt(a.reduce((n,v,i)=>n+(v-b[i])**2,0));
function measure({width,height,rgba,filled,empty,threshold=45,margin=12}={}){
 if(!Number.isInteger(width)||width<8||width>4096||!Number.isInteger(height)||height<1||height>32||rgba?.length!==width*height*4||!Array.isArray(filled)||!filled.length||filled.length>5||filled.some(x=>!rgb(x))||!rgb(empty)||!Number.isFinite(threshold)||threshold<5||threshold>120||!Number.isFinite(margin)||margin<1||margin>60)throw Error('Invalid crop or color calibration');
 if(filled.some(c=>distance(c,empty)<2*margin))throw Error('Filled and empty colors are too similar');
 const columns=[];for(let x=0;x<width;x++){
  let f=0,e=0;for(let y=0;y<height;y++){const i=(y*width+x)*4,p=[rgba[i],rgba[i+1],rgba[i+2]];if(!rgb(p)||rgba[i+3]!==255)continue;const df=Math.min(...filled.map(c=>distance(p,c))),de=distance(p,empty);if(df<=threshold&&df+margin<=de)f++;else if(de<=threshold&&de+margin<=df)e++}
  const quorum=Math.ceil(height*.75);columns.push(f>=quorum?'filled':e>=quorum?'empty':'unknown');
 }
 const firstEmpty=columns.indexOf('empty'),lastFilled=columns.lastIndexOf('filled'),min=lastFilled+1,max=firstEmpty<0?width:firstEmpty,unknown=columns.filter(x=>x==='unknown').length;
 if(min>max)return {accepted:false,reason:'Noncontiguous fill: verify the crop, left-to-right orientation and colors',width,unknown};
 if(max-min>Math.max(2,Math.floor(width*.08))||unknown>Math.max(2,Math.floor(width*.15)))return {accepted:false,reason:'Too many ambiguous pixels; recalibrate colors or choose a settled frame',width,unknown};
 const estimate=Math.round((min+max)/2),tolerance=Math.max(1,estimate-min,max-estimate)+1;
 return {accepted:true,width,estimate,min,max,tolerance,unknown,notice:'Pixel endpoint estimate, not exact HP. Verify the crop and both settled frames manually.'};
}
function pair(before,after){
 if(!before?.accepted||!after?.accepted||before.width!==after.width)throw Error('Require two accepted measurements of the same bar width');
 return {width:before.width,before:before.estimate,after:after.estimate,tolerance:Math.max(before.tolerance,after.tolerance),beforeFull:false,afterFainted:false,isolated:false};
}
function videoPairTimes(duration,before,after){
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(before)||!Number.isFinite(after)||before<0||after>=duration||after-before<0.05)throw Error('Choose ordered video times at least 0.05 seconds apart, within the recording');
 return {before,after,duration};
}
// Bounded sampling and stable plateaus, not attack or opponent identification.
function scanTimes(duration,start,end,step){
 videoPairTimes(duration,start,end);
 if(!Number.isFinite(step)||step<.1||step>5)throw Error('Sampling interval must be 0.1–5 seconds');
 const count=Math.floor((end-start)/step+1e-8)+1;if(count<4||count>120)throw Error('Choose a window containing 4–120 samples');
 return Array.from({length:count},(_,i)=>Math.round((start+i*step)*1000000)/1000000).filter(t=>t<duration);
}
function timeline(rows,{width,step,minStable=2,minChange=3}={}){
 if(!Array.isArray(rows)||rows.length>120||!Number.isInteger(width)||width<8||width>4096||!Number.isFinite(step)||step<.1||step>5||!Number.isInteger(minStable)||minStable<2||minStable>5||!Number.isInteger(minChange)||minChange<1||minChange>width)throw Error('Invalid timeline settings');
 const plateaus=[],changes=[];let run=null,previous=null,lastTime=-1,segment=0,rejected=0;
 const flush=()=>{if(run&&run.count>=minStable){
  const p={...run};plateaus.push(p);
  if(previous&&previous.segment===p.segment){
   const loss=previous.min-p.max,gain=p.min-previous.max;
   if(loss>=minChange||gain>=minChange)changes.push({kind:loss>=minChange?'decrease':'increase',before:previous.end,after:p.start,beforeBounds:[previous.min,previous.max],afterBounds:[p.min,p.max],minimumChangePixels:Math.max(loss,gain),width,reviewRequired:true});
  }
  previous=p;
 }run=null};
 for(const row of rows){
  const t=row?.seconds,m=row?.measurement;if(!Number.isFinite(t)||t<0||t<=lastTime)throw Error('Timeline samples must be strictly increasing');
  if(lastTime>=0&&t-lastTime>step*1.05){flush();segment++;previous=null}
  lastTime=t;
  if(!m?.accepted){flush();segment++;previous=null;rejected++;continue}
  if(m.width!==width||![m.min,m.max,m.estimate,m.tolerance].every(Number.isInteger)||m.min<0||m.max>width||m.min>m.estimate||m.max<m.estimate||m.tolerance<1||m.tolerance>width)throw Error('Invalid timeline measurement');
  const lo=Math.max(0,Math.min(m.min,m.estimate-m.tolerance)),hi=Math.min(width,Math.max(m.max,m.estimate+m.tolerance));
  // Require overlapping endpoint ranges AND at most two pixels drift in estimates over the entire run.
  if(run&&(lo>run.commonMax||hi<run.commonMin||Math.max(run.highEstimate,m.estimate)-Math.min(run.lowEstimate,m.estimate)>2))flush();
  if(!run)run={segment,start:t,end:t,count:1,min:lo,max:hi,commonMin:lo,commonMax:hi,lowEstimate:m.estimate,highEstimate:m.estimate};
  else{run.end=t;run.count++;run.min=Math.min(run.min,lo);run.max=Math.max(run.max,hi);run.commonMin=Math.max(run.commonMin,lo);run.commonMax=Math.min(run.commonMax,hi);run.lowEstimate=Math.min(run.lowEstimate,m.estimate);run.highEstimate=Math.max(run.highEstimate,m.estimate)}
 }
 flush();return {plateaus,changes,rejected,notice:'Candidate net HP-bar changes between sampled stable plateaus only. Not proof of an attack, healing, fainting, same opponent or settled animation. Unreadable frames break continuity. Review intermediate footage and extract exact endpoints manually.'};
}
return {measure,pair,videoPairTimes,scanTimes,timeline};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleBar;
