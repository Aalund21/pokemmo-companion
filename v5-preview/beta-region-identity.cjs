'use strict';
// Stable region IDs are distinct from display labels. The prelaunch namespace cannot
// be activated by URL, imported data, environment variables or a guessed name.
const records=Object.freeze([
 ['kanto','Kanto','live'],['johto','Johto','live'],['hoenn','Hoenn','live'],
 ['sinnoh','Sinnoh','live'],['unova','Unova','live'],['unova2','Unova 2','prerelease']
].map(([id,label,status])=>Object.freeze({id,label,status})));
const byId=new Map(records.map(r=>[r.id,r]));
const live=Object.freeze(records.filter(r=>r.status==='live'));
function regionById(id){return byId.get(id)||null}
function liveRegionByLabel(label){return live.find(r=>r.label===label)||null}
function liveRegionById(id){const r=regionById(id);return r?.status==='live'?r:null}
// Candidate records need an explicit namespace; never infer it from the area label.
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function areaKey(regionId,areaId){
 if(!regionById(regionId)||typeof areaId!=='string'||areaId.length>100||!slug.test(areaId))throw Error('Invalid area identity');
 return regionId+':'+areaId;
}
function sectionKey(regionId,areaId,sectionId){
 const area=areaKey(regionId,areaId);
 if(typeof sectionId!=='string'||sectionId.length>100||!slug.test(sectionId))throw Error('Invalid section identity');
 return area+':section:'+sectionId;
}
// Story progress and map records are never interchangeable across versions.
function objectiveKey(regionId,areaId,objectiveId){
 const area=areaKey(regionId,areaId);
 if(typeof objectiveId!=='string'||objectiveId.length>100||!slug.test(objectiveId))throw Error('Invalid objective identity');
 return area+':objective:'+objectiveId;
}
module.exports=Object.freeze({records,live,regionById,liveRegionByLabel,liveRegionById,areaKey,sectionKey,objectiveKey});
