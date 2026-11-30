/* Official regional travel gates, independent of unverified tile routes. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Travel=a})(globalThis,function(){
'use strict';
const ports=Object.freeze({Kanto:'Vermilion City',Johto:'Olivine City',Hoenn:'Slateport City',Sinnoh:'Pastoria City',Unova:'Castelia City'}),regions=Object.keys(ports),source='https://support.pokemmo.com/knowledgebase/article/traveling-system';
const valid=r=>regions.includes(r);
function plan(f){
 if(!valid(f.start)||!valid(f.current)||!valid(f.destination))throw Error('Select all regions');
 const dest=f.destination,from=f.current,port=ports[from];
 if(dest===from)return {state:'local',method:null,steps:['Already in the destination region. Use local navigation.']};
 if(f.firstTravel==='yes'){
 if(from!==f.start)throw Error('First region change must start in your original region');
 const n=f.badges===''||f.badges==null?null:Number(f.badges);
 if(n!==null&&(!Number.isInteger(n)||n<0||n>8))throw Error('Invalid badge count');
 if(n===null||n<4)return {state:n===null?'unknown':'locked',method:null,steps:['Four badges in the starting region are required before first travel.']};
 }else if(f.firstTravel!=='no')return {state:'unknown',method:null,steps:['Confirm whether this is your first region change.']};
 if(f.portAccess==='yes')return {state:'available',method:'captain',steps:['Reach '+port+' using verified local routes.','Speak to the port Captain and select '+dest+'.','Verify destination arrival before using local directions.']};
 if(f.portAccess==='no'&&f.firstTravel==='no'){
 if(!valid(f.previous)||f.previous===from)return {state:'unknown',method:null,steps:['Confirm the previous region before planning the Mom return.']};
 if(f.starter!=='yes')return {state:'unknown',method:null,steps:['Retrieve your starter and verify the return option with Mom.']};
 if(f.previous===dest)return {state:'available',method:'mom',steps:['Speak with Mom to return to '+f.previous+'.','Verify arrival before using local directions.']};
 return {state:'conditional',method:'mom',steps:['Speak with Mom to return to '+f.previous+'.','Recheck port access there before planning onward travel to '+dest+'.']};
 }
 return {state:f.portAccess==='no'?'locked':'unknown',method:null,steps:['Confirm storyline access to '+port+' and the Captain. No interregional route assumed.']};
}
return {ports,regions,source,plan};
});
