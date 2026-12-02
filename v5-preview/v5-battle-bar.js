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
return {measure,pair,videoPairTimes};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleBar;
