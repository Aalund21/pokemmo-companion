'use strict';
/* Prepare private visual imports without touching the database or the active profile. */
const V5AtlasImportPreparation=function({A,dims,prepareAtlasBlob,hash,isCurrent}){
async function prepareReviewPanels(chosen){const blobs=new Map();for(const r of chosen){const blob=new Blob([r.panel.bytes],{type:'image/png'}),[w,h]=await dims(blob);if(w!==r.panel.width||h!==r.panel.height)throw Error('Decoded source dimensions differ');await prepareAtlasBlob(blob);blobs.set(r.ref.key,blob)}return blobs;}
async function scanPack(file,name){if(!file||file.size>32*1024*1024)throw Error('Choose a private ZIP up to 32 MiB');const pack=await A.readVisualPack(await file.arrayBuffer(),hash);if(!isCurrent(name))throw Error('Profile changed');for(const p of pack.manifest.panels){const blob=new Blob([pack.images.get(p.image)],{type:'image/png'}),[width,height]=await dims(blob);if(width!==p.width||height!==p.height)throw Error('Decoded image dimensions differ: '+p.image)}if(!isCurrent(name))throw Error('Profile changed');return {...pack,owner:name};}
async function preparePackImages(pack){const prepared=new Map();for(const p of pack.manifest.panels){const blob=new Blob([pack.images.get(p.image)],{type:'image/png'});await prepareAtlasBlob(blob);prepared.set(p.image,blob)}return prepared;}
async function preparePanel(file){if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choose a supported original image up to 20 MB');const dimensions=await dims(file);await prepareAtlasBlob(file);return dimensions;}
return {prepareReviewPanels,scanPack,preparePackImages,preparePanel};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasImportPreparation;
