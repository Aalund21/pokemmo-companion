/* Private layout reuse and storyline-state evidence. No game access or automatic route assertions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LayoutReview=api})(globalThis,function(){
'use strict';
const states=['Unknown','Before gym completion','After gym completion','Other storyline state'],types=['House','Pokémon Center','Mart','Gym','Other interior'],kinds=['NPC dialogue','Trainer battle','Cannon / puzzle transition','Leader access','Entrance / exit','Item','Service','Other'];
function str(v,max){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw Error('Enter a short reviewed label');return v.trim()}
function addLayout(rows,input,id){if(!Array.isArray(rows)||rows.length>=500||input.confirmed!==true||!types.includes(input.type)||!id||rows.some(x=>x.id===id))throw Error('Confirm a distinct layout template');return [...rows,{id,name:str(input.name,100),type:input.type,source:str(input.source,150),note:str(input.note,300)}]}
function addPlace(rows,layouts,input,id){if(!Array.isArray(rows)||rows.length>=2000||input.confirmed!==true||!id||rows.some(x=>x.id===id))throw Error('Confirm a distinct reviewed place');const region=str(input.region,30),name=str(input.name,120),location=str(input.location,120),layout=layouts.find(x=>x.id===input.layoutId);if(!layout||input.geometryConfirmed!==true)throw Error('Verify the matching floor, walls, obstacles and entrances before associating a template');if(rows.some(x=>x.region===region&&x.location===location&&x.name===name))throw Error('Place already registered');return [...rows,{id,region,location,name,layoutId:layout.id,source:str(input.source,150),geometry:'Manually reviewed match; collision unverified'}]}
function addEvidence(rows,places,input,id){if(!Array.isArray(rows)||rows.length>=5000||input.confirmed!==true||!id||rows.some(x=>x.id===id)||!places.some(p=>p.id===input.placeId)||!states.includes(input.state)||!kinds.includes(input.kind))throw Error('Confirm evidence for a registered place and explicit storyline state');const seconds=Number(input.seconds);if(!Number.isFinite(seconds)||seconds<0||seconds>86400)throw Error('Invalid recording timestamp');return [...rows,{id,placeId:input.placeId,state:input.state,kind:input.kind,label:str(input.label,120),source:str(input.source,150),seconds,note:str(input.note,300)}]}
function view(place,rows,state){if(!states.includes(state))throw Error('Choose storyline state');return {matching:rows.filter(x=>x.placeId===place.id&&x.state===state),other:rows.filter(x=>x.placeId===place.id&&x.state!==state),routeVerified:false}}
// A state graph is a reviewed local reference, not a simulator or automatic game reader.
function puzzleNode(rows,places,input,id){
 if(!Array.isArray(rows)||rows.length>=1000||input.confirmed!==true||!id||rows.some(x=>x.id===id)||!places.some(p=>p.id===input.placeId)||!states.includes(input.story)||input.story==='Unknown')throw Error('Confirm a distinct place, position and explicit storyline state');
 const position=str(input.position,100),configuration=str(input.configuration,150),source=str(input.source,150),seconds=Number(input.seconds);
 if(!Number.isFinite(seconds)||seconds<0||seconds>86400||rows.some(x=>x.placeId===input.placeId&&x.story===input.story&&x.position===position&&x.configuration===configuration))throw Error('Use a unique position/configuration and valid timestamp');
 return [...rows,{id,placeId:input.placeId,story:input.story,position,configuration,source,seconds}];
}
function puzzleEdge(rows,nodes,input,id){
 if(!Array.isArray(rows)||rows.length>=2000||input.confirmed!==true||!id||rows.some(x=>x.id===id))throw Error('Confirm one directed observed puzzle action');
 const a=nodes.find(x=>x.id===input.from),b=nodes.find(x=>x.id===input.to);
 if(!a||!b||a.id===b.id||a.placeId!==b.placeId||a.story!==b.story)throw Error('Choose distinct states within the same place and storyline state');
 const action=str(input.action,200),source=str(input.source,150),first=Number(input.first),last=Number(input.last);
 if(!Number.isFinite(first)||!Number.isFinite(last)||first<0||last<=first||last>86400||last-first>300||rows.some(x=>x.from===a.id&&x.to===b.id&&x.action===action))throw Error('Use a distinct observed action and a valid clip interval');
 return [...rows,{id,from:a.id,to:b.id,action,source,first,last}];
}
function puzzlePath(nodes,edges,from,to){
 if(!Array.isArray(nodes)||nodes.length>1000||!Array.isArray(edges)||edges.length>2000)throw Error('Invalid puzzle graph');
 const a=nodes.find(x=>x.id===from),b=nodes.find(x=>x.id===to);
 if(!a||!b||a.placeId!==b.placeId||a.story!==b.story||a.story==='Unknown')throw Error('Choose states from the same place and storyline phase');
 const eligible=new Map(nodes.filter(x=>x.placeId===a.placeId&&x.story===a.story).map(x=>[x.id,x])),adj=new Map();
 for(const e of edges){if(!eligible.has(e.from)||!eligible.has(e.to)||typeof e.action!=='string'||!e.action.trim()||typeof e.source!=='string'||!e.source.trim()||!Number.isFinite(e.first)||!Number.isFinite(e.last)||e.first<0||e.last<=e.first||e.last>86400||e.last-e.first>300)continue;if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e);}
 const q=[from],prev=new Map([[from,null]]);
 for(let i=0;i<q.length;i++){let at=q[i];if(at===to){const steps=[];while(prev.get(at)){const e=prev.get(at);steps.unshift({...e,departure:eligible.get(e.from),arrival:eligible.get(e.to)});at=e.from;}return {status:'Recorded puzzle-state sequence',steps,tileVerified:false};}for(const e of adj.get(at)||[]){if(prev.has(e.to))continue;prev.set(e.to,e);q.push(e.to);}}
 return {status:'No recorded sequence for these configurations',steps:[],tileVerified:false};
}
// Reduced private screenshot descriptors; orientation and crop must be comparable.
const size=24,channels=size*size*3;
function signature(rgba,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<24||height<24||width>16384||height>16384||!rgba||rgba.length!==size*size*4)throw Error('Use a comparable cropped interior image');
 const rgb=[];for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]!==255)throw Error('Transparent interior crops are not supported');rgb.push(rgba[i],rgba[i+1],rgba[i+2])}
 return validateSignature({aspect:width/height,rgb});
}
function validateSignature(s){
 if(!s||!Number.isFinite(s.aspect)||s.aspect<.05||s.aspect>20||!Array.isArray(s.rgb)||s.rgb.length!==channels||s.rgb.some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Invalid interior descriptor');
 let diff=0,n=0;for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*3;for(const j of [x+1<size?i+3:-1,y+1<size?i+size*3:-1])if(j>=0){for(let k=0;k<3;k++)diff+=Math.abs(s.rgb[i+k]-s.rgb[j+k]);n+=3}}
 if(diff/(255*n)<.025)throw Error('Interior crop has insufficient distinctive detail');
 return {aspect:s.aspect,rgb:s.rgb.slice()};
}
function addExample(rows,layouts,input,id){
 if(!Array.isArray(rows)||rows.length>=120||!layouts.some(l=>l.id===input.layoutId)||input.confirmed!==true||!id||rows.some(r=>r.id===id)||rows.filter(r=>r.layoutId===input.layoutId).length>=6)throw Error('Confirm a registered layout, maximum six examples per layout and 120 total');
 return [...rows,{id,layoutId:input.layoutId,signature:validateSignature(input.signature)}];
}
function compare(a,b){
 if(Math.abs(Math.log(a.aspect/b.aspect))>Math.log(1.05))return null;
 const blocks=Array(16).fill(0);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*3,k=Math.floor(y/6)*4+Math.floor(x/6);for(let j=0;j<3;j++)blocks[k]+=Math.abs(a.rgb[i+j]-b.rgb[i+j])/(108*255)}
 const sorted=blocks.slice().sort((x,y)=>x-y),distance=sorted.slice(0,14).reduce((s,v)=>s+v,0)/14,matching=blocks.filter(v=>v<=.10).length;
 return {distance,matching,mean:blocks.reduce((s,v)=>s+v,0)/16};
}
function suggest(signature,examples,layouts){
 const q=validateSignature(signature);if(!Array.isArray(examples)||examples.length>120||!Array.isArray(layouts))throw Error('Invalid interior template library');
 const by=new Map(),eligible=new Map(layouts.map(l=>[l.id,l]));
 for(const e of examples){if(!eligible.has(e.layoutId))continue;let s;try{s=compare(q,validateSignature(e.signature))}catch{continue}if(!s)continue;
 const old=by.get(e.layoutId),row={layoutId:e.layoutId,name:eligible.get(e.layoutId).name,...s};
 if(!old||row.distance<old.distance)by.set(e.layoutId,row);
 }
 const ranked=[...by.values()].sort((a,b)=>a.distance-b.distance||b.matching-a.matching),first=ranked[0],second=ranked[1];
 const status=!first?'No compatible example':first.distance>.075||first.matching<14||first.mean>.15?'No close match':second&&second.distance-first.distance<.025?'Ambiguous':'Candidate — manual review';
 return {status,candidates:ranked.slice(0,5)};
}
return {puzzleNode,puzzleEdge,puzzlePath,states,types,kinds,addLayout,addPlace,addEvidence,view,size,signature,addExample,suggest};
});
