(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-reference.js'),require('./v5-locations.js'));else root.V5BuildDex=factory(V5Reference,V5Locations);})(globalThis,function factory(ref,loc){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const arr=x=>Array.isArray(x)?x:[];
 function open(data,routes){
  if(!data||!Array.isArray(data.species)||!Array.isArray(data.moves)||!Array.isArray(data.items)||data.species.length>5000||data.moves.length>5000||data.items.length>20000)throw Error("Use the three official reference arrays, within size limits");
  const idx=ref.index(data.species,data.items,data.moves),assignment=loc.encounterAssignments(routes,data.species),coverage=ref.speciesCoverage(idx);
  const byName=(map,name)=>[...map.values()].filter(x=>norm(x.name)===norm(name));
  function inspect(input){
   if(!input||!Array.isArray(input.moves)||input.moves.length>4||input.moves.some(m=>!norm(m))||new Set(input.moves.map(norm)).size!==input.moves.length)throw Error("Enter up to four distinct exact move names");
   const hits=byName(idx.sp,input.species);if(hits.length!==1)return {status:hits.length?"ambiguous-species":"species-not-listed",species:null};
   const p=hits[0],moves=input.moves.map(name=>{
    const ids=byName(idx.mv,name),records=ids.length===1?arr(p.moves).filter(r=>r.id===ids[0].id):[];
    return {name,status:ids.length!==1?"unresolved-move-id":records.length?"listed":"not-listed",methods:records.map(r=>({type:r.type??null,level:r.level??null})),pp:ids.length===1?ids[0].base_pp??null:null};
   });
   const ability=input.ability?{name:input.ability,status:arr(p.abilities).some(a=>norm(a.name)===norm(input.ability))?"listed":"not-listed"}:null;
   const c=coverage.records.get(p.id),locations=(s,ls)=>ls.map(l=>({species:s.name,region:l.region_name??null,location:l.location_name_full||l.location_name||null,method:l.type??null,season:l.season??null,levelMin:l.min_level??null,levelMax:l.max_level??null,areaId:[...assignment.byRoute.entries()].find(([,map])=>arr(map.get(s.id)).includes(l))?.[0]??null}));
   return {status:"reference-only",species:{id:p.id,name:p.name,obtainable:p.obtainable??null},moves,ability,direct:locations(p,c.direct),ancestors:c.ancestors.map(a=>({species:a.species.name,steps:a.steps.map(s=>({from:idx.sp.get(s.from)?.name??null,to:idx.sp.get(s.to)?.name??null,method:ref.evolutionText(s.record,idx)})),locations:locations(a.species,a.locations)})),evolution:arr(p.evolutions).map(e=>({to:idx.sp.get(e.id)?.name??e.name??null,method:ref.evolutionText(e,idx),requiredAbilityListed:input.ability&&idx.sp.has(e.id)?arr(idx.sp.get(e.id).abilities).some(a=>norm(a.name)===norm(input.ability)):null,preEvolutionMoveReview:moves.filter(m=>m.status==="listed"&&idx.sp.has(e.id)&&!arr(idx.sp.get(e.id).moves).some(r=>byName(idx.mv,m.name).some(v=>v.id===r.id))).map(m=>m.name)})),routeEligible:false};
  }
  function substitutes(input){
   if(!input||!Array.isArray(input.moves)||!input.moves.length||input.moves.length>4||input.moves.some(m=>!norm(m)))throw Error("Enter 1–4 exact move names");
   const ids=input.moves.map(n=>byName(idx.mv,n));if(ids.some(x=>x.length!==1))return [];
   return [...idx.sp.values()].filter(p=>p.obtainable===true&&ids.every(([m])=>arr(p.moves).some(r=>r.id===m.id))&&(!input.ability||arr(p.abilities).some(a=>norm(a.name)===norm(input.ability)))).map(p=>({species:p.name,id:p.id,locationCount:coverage.records.get(p.id).direct.length,status:"listed-compatibility-only"})).sort((a,b)=>a.species.localeCompare(b.species));
  }
  return {inspect,substitutes,counts:{species:idx.sp.size,moves:idx.mv.size,items:idx.it.size}};
 }
 return {open};
});
