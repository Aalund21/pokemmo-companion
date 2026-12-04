(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-drop-catalog.js'));else root.V5DropIndex=factory(root.V5DropCatalog);})(globalThis,function indexFactory(catalog){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase():"";
 function create(rows){
  const clean=rows.map((r,i)=>({...r,referenceId:String(i+1)}));
  function search(filters={}){
   return catalog.search(clean,filters).filter(r=>!filters.species||norm(r.species).includes(norm(filters.species)));
  }
  function related(row,field){
   if(!["item","species","area"].includes(field))throw Error("Unsupported reference dimension");
   if(!row[field])return [];
   return clean.filter(r=>field==="item"?catalog.itemKey(r.item)===catalog.itemKey(row.item):field==="area"?r.region===row.region&&norm(r.area)===norm(row.area):norm(r.species)===norm(row.species)).map(r=>({...r,requires:r.requires&&[...r.requires]}));
  }
  function routeQuery(row){
   if(!row.node||row.status==="exchange-only")return null;
   return Object.entries({region:row.region,item:row.item,area:row.area,method:row.method,species:row.species||""}).filter(([,v])=>v).map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
  }
  function gaps(){return clean.filter(r=>!r.node).reduce((out,r)=>{const k=JSON.stringify([r.region,r.area]);if(!out[k])out[k]={region:r.region,area:r.area,entries:0};out[k].entries++;return out;},Object.create(null));}
  return {search,related,routeQuery,gaps};
 }
 return {create};
});
