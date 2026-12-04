(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-reference.js'),require('./v5-locations.js'),require('./v5-evolution-guard.js'));else root.V5BuildDex=factory(V5Reference,V5Locations,root.V5EvolutionGuard);})(globalThis,function factory(ref,loc,guard){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const arr=x=>Array.isArray(x)?x:[];
 const methodReview=m=>["prevo","tm??"].includes(norm(m))||!norm(m);
 const relevant=(rule,input)=>rule.kind==="move-before-evolution"?input.moves.some(m=>norm(m)===norm(rule.move)):norm(input.ability)===norm(rule.ability);
 function hazards(from,to,input){return guard.list().filter(r=>norm(r.from)===norm(from)&&norm(r.to)===norm(to)&&relevant(r,input)).map(r=>({...r,status:"must-cancel",conditional:true}));}
 const abilityListed=(p,ability)=>!norm(ability)||!p||!Array.isArray(p.abilities)||!p.abilities.length||p.abilities.some(a=>!norm(a?.name))?null:p.abilities.some(a=>norm(a.name)===norm(ability));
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
   const ability=input.ability?{name:input.ability,status:abilityListed(p,input.ability)===true?"listed":abilityListed(p,input.ability)===false?"not-listed":"unknown"}:null;
   const prevo=(target,m)=>{const ids=byName(idx.mv,m.name);if(ids.length!==1||!target||!Array.isArray(target.moves)||!target.moves.length)return false;const rows=target.moves.filter(r=>r.id===ids[0].id);return rows.some(r=>norm(r.type)==="prevo")||(!rows.length&&m.status==="listed");};
   const stepsFor=a=>a.steps.map(s=>{const from=idx.sp.get(s.from)?.name??null,to=idx.sp.get(s.to)?.name??null;return {from,to,method:ref.evolutionText(s.record,idx),hazards:hazards(from,to,input)};});
   const c=coverage.records.get(p.id),locations=(s,ls)=>ls.map(l=>({species:s.name,region:l.region_name??null,location:l.location_name_full||l.location_name||null,method:l.type??null,season:l.season??null,levelMin:l.min_level??null,levelMax:l.max_level??null,areaId:[...assignment.byRoute.entries()].find(([,map])=>arr(map.get(s.id)).includes(l))?.[0]??null}));
   return {status:"reference-only",species:{id:p.id,name:p.name,obtainable:p.obtainable??null},moves,ability,direct:locations(p,c.direct),ancestors:c.ancestors.map(a=>({species:a.species.name,steps:stepsFor(a),locations:locations(a.species,a.locations)})),evolution:arr(p.evolutions).map(e=>({to:idx.sp.get(e.id)?.name??e.name??null,method:ref.evolutionText(e,idx),requiredAbilityListed:abilityListed(idx.sp.get(e.id),input.ability),preEvolutionMoveReview:moves.filter(m=>prevo(idx.sp.get(e.id),m)).map(m=>m.name),hazards:hazards(p.name,idx.sp.get(e.id)?.name??e.name,input)})),routeEligible:false};
  }
  function substitutes(input){
   if(!input||!Array.isArray(input.moves)||!input.moves.length||input.moves.length>4||input.moves.some(m=>!norm(m))||new Set(input.moves.map(norm)).size!==input.moves.length)throw Error("Enter 1–4 distinct exact move names");
   const ids=input.moves.map(n=>byName(idx.mv,n));if(ids.some(x=>x.length!==1))return [];
   return [...idx.sp.values()].filter(p=>p.obtainable===true&&ids.every(([m])=>arr(p.moves).some(r=>r.id===m.id))&&(!input.ability||abilityListed(p,input.ability)===true)).map(p=>{
    const c=coverage.records.get(p.id),unresolvedMethods=ids.filter(([m])=>arr(p.moves).filter(r=>r.id===m.id).every(r=>methodReview(r.type))).map(([m])=>m.name);
    const known=guard.list().filter(r=>norm(r.to)===norm(p.name)&&relevant(r,input)&&arr(idx.incoming.get(p.id)).some(e=>norm(e.species.name)===norm(r.from))).map(r=>({...r,status:"must-cancel",conditional:true}));
    return {species:p.name,id:p.id,locationCount:c.direct.length,ancestorLocationCount:c.ancestors.reduce((n,a)=>n+a.locations.length,0),status:"listed-compatibility-only",unresolvedMethods,hazards:known,routeEligible:false};
   }).sort((a,b)=>a.species.localeCompare(b.species));
  }
  return {inspect,substitutes,counts:{species:idx.sp.size,moves:idx.mv.size,items:idx.it.size}};
 }
 return {open};
});
