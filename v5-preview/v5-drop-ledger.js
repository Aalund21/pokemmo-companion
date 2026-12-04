(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-drop-evidence.js'));else root.V5DropLedger=factory(root.V5DropEvidence);})(typeof globalThis!=='undefined'?globalThis:this,function ledgerFactory(api){
  const fields=["item","region","area","method","unit","species","encounter","boost","patch","conditions"];
  const tidy=x=>typeof x==="string"?x.trim():"";
  const regions=["Kanto","Johto","Hoenn","Sinnoh","Unova"];
  function groupKey(r){return JSON.stringify(fields.map(f=>tidy(r[f]).toLowerCase()));}
  function createLedger(){
    const records=new Map();
    function insert(row){
      if(records.has(row.id)){
        if(JSON.stringify(records.get(row.id))!==JSON.stringify(row))throw Error("Conflicting observation ID");
        return false;
      }
      records.set(row.id,Object.freeze(row));return true;
    }
    function addSample(row){return insert({kind:"sample",...api.normalize(row)});}
    function addSighting(input){
      const row={kind:"sighting",id:tidy(input.id),date:tidy(input.date),item:tidy(input.item),region:tidy(input.region),area:tidy(input.area),species:tidy(input.species),circumstance:tidy(input.circumstance)};
      if(!row.id||!row.item||!regions.includes(row.region)||!row.area||!row.circumstance||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!Number.isFinite(Date.parse(row.date+"T00:00:00Z"))||new Date(row.date+"T00:00:00Z").toISOString().slice(0,10)!==row.date)throw Error("Item, region, area, date and observation required");
      return insert(row);
    }
    function query(filters={}){
      return [...records.values()].filter(r=>["item","region","area"].every(f=>!tidy(filters[f])||tidy(r[f]).toLowerCase().includes(tidy(filters[f]).toLowerCase()))).map(r=>({...r}));
    }
    function summarize(filters={}){
      const grouped=new Map();
      for(const r of query(filters)){
        if(r.kind!=="sample")continue;
        const k=groupKey(r);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r);
      }
      return [...grouped.values()].map(rows=>({context:Object.fromEntries(fields.map(f=>[f,rows[0][f]])),...api.estimate(rows)}));
    }
    return {addSample,addSighting,query,summarize,remove:id=>records.delete(id),clear:()=>records.clear()};
  }
  return {createLedger};
});
