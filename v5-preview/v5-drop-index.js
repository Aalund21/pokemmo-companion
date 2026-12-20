(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-drop-catalog.js'));else root.V5DropIndex=factory(root.V5DropCatalog);})(globalThis,function indexFactory(catalog){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase():"";
 function create(rows){
  const clean=rows.map((r,i)=>({...r,referenceId:String(i+1)}));
  // Index only on first relationship lookup; catalog search does not need these maps.
  let groups;
  function buildGroups(){
   const item=new Map(),species=new Map(),area=new Map();
   const append=(map,key,row)=>{let list=map.get(key);if(!list){list=[];map.set(key,list);}list.push(row);};
   for(const row of clean){
    append(item,catalog.itemKey(row.item),row);
    append(species,norm(row.species),row);
    let region=area.get(row.region);if(!region){region=new Map();area.set(row.region,region);}
    append(region,norm(row.area),row);
   }
   return {item,species,area};
  }
  function search(filters={}){
   // Reference search folds width and whitespace; the route form uses literal species text.
   const {species:query,...catalogFilters}=filters,species=norm(query);
   return catalog.search(clean,catalogFilters).filter(r=>!query||norm(r.species).includes(species));
  }
  function related(row,field){
   if(!["item","species","area"].includes(field))throw Error("Unsupported reference dimension");
   if(!row[field])return [];
   groups??=buildGroups();
   const matches=field==="item"?groups.item.get(catalog.itemKey(row.item)):field==="area"?groups.area.get(row.region)?.get(norm(row.area)):groups.species.get(norm(row.species));
   return (matches||[]).map(r=>({...r,requires:r.requires&&[...r.requires]}));
  }
  function routeQuery(row){
   if(!catalog.canDraft(row))return null;
   return Object.entries({region:row.region,item:row.item,area:row.area,method:row.method,species:row.species||""}).filter(([,v])=>v).map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
  }
  function gaps(){return clean.filter(r=>!r.node).reduce((out,r)=>{const k=JSON.stringify([r.region,r.area]);if(!out[k])out[k]={region:r.region,area:r.area,entries:0};out[k].entries++;return out;},Object.create(null));}
  return {search,related,routeQuery,gaps};
 }
 return {create};
});
