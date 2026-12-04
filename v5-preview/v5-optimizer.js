/* Bounded owned-only breeding search: at most 5 generations; no game records bundled. */
const V5Optimizer=(function optimizer(P){
const checked=(v)=>{if(v===''||v==null||!Number.isFinite(+v)||+v<0)throw Error('Enter nonnegative costs');return +v};
function treeMoves(t){return Array.isArray(t?.requiredMoves)?t.requiredMoves:t?.requiredMove!=null?[t.requiredMove]:[]}
function hasTreeMoves(p,t){return treeMoves(t).every(id=>Array.isArray(p?.moves)&&p.moves.some(m=>m.move_id===id))}
// Historical community schedules disagree on the 7:1 minority price (21k vs 25k).
// Use conservative editable estimates, not a live verified daycare price.
function genderFeeReference(ratio){
 const groups=[[[31,32],12.5,5000,25000],[[63,64],25,5000,9000],[[127,128],50,5000,5000],[[191,192],75,9000,5000],[[223,224],87.5,25000,5000]];
 const row=groups.find(x=>x[0].includes(ratio));
 return row?{femalePercent:row[1],male:row[2],female:row[3],source:'Community ratio estimate — verify daycare'}:null;
}
function speciesGenderFee(species,g,costs,fallback){
 if(![0,1].includes(g))throw Error('Invalid selected gender');
 const entry=costs.speciesGenderFees?.[String(species.id)],key=g===0?'male':'female';
 if(entry&&entry[key]!=null)return {fee:checked(entry[key]),source:'Manual species-specific entry'};
 const row=costs.useRatioFees===true?genderFeeReference(species.gender_ratio):null;
 return row?{fee:row[key],source:row.source}:{fee:checked(fallback),source:'Manual fallback estimate'};
}
function possibleGenders(species){const r=species?.gender_ratio;return r===255?[-1]:r===0?[0]:r===254?[1]:Number.isInteger(r)&&r>0&&r<254?[0,1]:[]}
function supportedFamily(species){return possibleGenders(species).length>0&&species?.egg_groups?.length>0&&!species.egg_groups.includes('cannot breed')&&!species.egg_groups.includes('ditto')}
// Only direct, non-item evolutions with a breedable destination are modeled.
function babyEvolutionOptions(species,idx,g=null){
 if(!species?.egg_groups?.includes('cannot breed'))return [];
 return (species.evolutions||[]).filter(e=>['LEVEL','HAPPINESS','HAPPINESS_DAY','HAPPINESS_NIGHT','LEVEL_MALE','LEVEL_FEMALE'].includes(e.type)&&supportedFamily(idx.by.get(e.id))&&possibleGenders(idx.by.get(e.id)).some(x=>possibleGenders(species).includes(x)&&(g===null||g===x)&&(e.type!=='LEVEL_MALE'||x===0)&&(e.type!=='LEVEL_FEMALE'||x===1))).map(e=>({from:species.id,to:e.id,name:idx.by.get(e.id).name,type:e.type,val:e.val??null}));
}
function intermediateEvolution(project,stepId){return (project.intermediateEvolutionsV5||[]).find(x=>x.stepId===stepId)}
function recordIntermediateEvolution(project,input,{records,reference,projects=[],now=Date.now()}){
 const row=stepProgress(project).rows.find(x=>x.id===input.stepId),route=row?.node.beforeReuseEvolution,log=row?.record;
 if(project.closedForRecoveryV5||!route||!log?.matches||intermediateEvolution(project,row.id)||input.confirmed!==true)throw Error('Confirm the pending intermediate evolution once');
 const idx=P.familyIndex(reference),actual=records?.find(x=>x.object_id===log.offspring.id),at=Number(input.at),cash=checked(input.cash);
 if(!babyEvolutionOptions(idx.by.get(route.from),idx,log.offspring.gender).some(x=>x.to===route.to&&x.type===route.type&&x.val===route.val))throw Error('Evolution reference changed; review the plan');
 if(!actual||actual.form_id!==0||actual.species_id!==route.to||actual.gender!==log.offspring.gender||JSON.stringify(actual.iv)!==JSON.stringify(log.offspring.iv)||(actual.nature_name??'')!==log.offspring.nature||!hasTreeMoves(actual,row.node))throw Error('Import the same evolved Pokémon with matching IVs, gender, nature and required moves');
 if(consumedParents([project,...projects.filter(p=>p.id!==project.id)]).owned.has(actual.object_id)||reservationIndex(projects,project.id).owned.has(actual.object_id))throw Error('Offspring already consumed or reserved elsewhere');
 if(!Number.isSafeInteger(cash)||cash>1e9||!Number.isFinite(at)||at<log.at||at>now)throw Error('Enter actual expense and a time after hatch');
 return {...project,intermediateEvolutionsV5:[...(project.intermediateEvolutionsV5||[]),{stepId:row.id,at,cash,offspringId:actual.object_id,speciesId:actual.species_id}]};
}
function undoIntermediateEvolution(project,id){
 if(!intermediateEvolution(project,id))throw Error('No intermediate evolution record');
 if(stepProgress(project).rows.some(r=>r.record&&id.startsWith(r.id+'.')))throw Error('Correct dependent breed records first');
 return {...project,intermediateEvolutionsV5:project.intermediateEvolutionsV5.filter(x=>x.stepId!==id)};
}
// Rare search is explicitly limited to approved owned Alpha parents, excluding all other protections.
function alphaEligible(p,ids,approved){
 return approved.includes(p.object_id)&&p.alpha===true&&!P.protectedMon({...p,alpha:false,hidden_ability:false},ids)&&p.form_id===0;
}
function haEligible(p,ids,approved){return approved.includes(p.object_id)&&p.hidden_ability===true&&p.form_id===0&&[0,1].includes(p.gender)&&!P.protectedMon({...p,hidden_ability:false},ids)}
function shinyVariant(p){return p?.secret_shiny===true?'secret':p?.shiny===true?'shiny':'normal'}
function shinyEligible(p,ids,approved){return approved.includes(p.object_id)&&shinyVariant(p)!=='normal'&&p.form_id===0&&!P.protectedMon({...p,shiny:false,secret_shiny:false},ids)}
function combinedEligible(p,ids,approved){return approved.includes(p.object_id)&&p.alpha===true&&shinyVariant(p)!=='normal'&&p.form_id===0&&!P.protectedMon({...p,alpha:false,shiny:false,secret_shiny:false,hidden_ability:false},ids)}
function matchesRare(p,t){return (!t.alphaRequired||p?.alpha===true)&&(!t.haRequired||p?.hidden_ability===true)&&(!t.shinyRequired||shinyVariant(p)===t.shinyRequired)}
// Conservative same-species OT propagation; inputs are manually confirmed, not inferred from account data.
function shinyOTCarry(a,b,child,idx){
 return [[a,b],[b,a]].some(([p,q])=>p.ot===true&&p.p.species_id===child&&(p.p.gender===1&&q.p.gender===0||p.p.gender===0&&(idx.by.get(q.p.species_id)?.egg_groups?.includes('ditto')===true||q.p.gender===1&&q.p.species_id===child)));
}
function optimize({records,reference,targetId,wanted,nature='',requiredMove=null,requiredMoves=null,crossFamily=false,babyEvolution=false,voltTackle=false,alphaMode=false,requireHA=false,approvedHAIds=[],approvedAlphaIds=[],shinyMode='none',approvedShinyIds=[],requireOT=false,caughtOTIds=[],costs,protectedIds=[],maxParents=24,finalGender=null,generations=2,listings=[],budget=null,selection='diverse'}){
 if(![2,3,4,5].includes(generations))throw Error('Choose two to five generations');if(!['diverse','ranked'].includes(selection))throw Error('Invalid candidate strategy');const cap=budget===null?Infinity:checked(budget);if(!['none','shiny','secret'].includes(shinyMode))throw Error('Invalid shiny target');const shinySearch=shinyMode!=='none';if(requireOT&&!shinySearch)throw Error('Caught OT goal requires Shiny mode');if(requireOT&&(!Array.isArray(caughtOTIds)||caughtOTIds.length>100||new Set(caughtOTIds).size!==caughtOTIds.length||caughtOTIds.some(id=>typeof id!=='string'||!approvedShinyIds.includes(id))))throw Error('Caught OT IDs must be individually approved shiny parents');if(shinySearch&&(crossFamily||babyEvolution||listings.length))throw Error('Shiny search is owned-only, without cross-family chains or intermediate evolution');const combined=alphaMode&&shinySearch;if(shinySearch&&(!Array.isArray(approvedShinyIds)||approvedShinyIds.length>100||approvedShinyIds.some(x=>typeof x!=='string'||!x)||new Set(approvedShinyIds).size!==approvedShinyIds.length))throw Error('Enter distinct approved shiny parent IDs');const haOnly=requireHA&&!alphaMode&&!shinySearch;if(requireHA&&!alphaMode&&shinySearch)throw Error('Shiny-only hidden ability breeding is not modeled');if(haOnly&&(!Array.isArray(approvedHAIds)||approvedHAIds.length>100||new Set(approvedHAIds).size!==approvedHAIds.length||approvedHAIds.some(x=>typeof x!=='string'||!x)))throw Error('Enter distinct approved hidden ability parent IDs');if(haOnly&&(crossFamily||babyEvolution||voltTackle||listings.length))throw Error('HA-only search currently supports owned parents, ordinary same-hatch-family breeding and no special items');if(alphaMode&&(!Array.isArray(approvedAlphaIds)||approvedAlphaIds.length>100||approvedAlphaIds.some(x=>typeof x!=='string'||!x)||new Set(approvedAlphaIds).size!==approvedAlphaIds.length))throw Error('Enter distinct approved Alpha parent IDs');if(alphaMode&&(crossFamily||babyEvolution||listings.length))throw Error('Alpha search is currently owned-only, same target offspring family, without intermediate evolution');
 const idx=P.familyIndex(reference),roots=idx.roots(targetId);if(!idx.by.has(targetId)||roots.length!==1)throw Error('Ambiguous target family');const incenseRule=P.incenseRules.find(r=>r.baby===targetId),incenseTarget=!!incenseRule; if(incenseTarget&&(alphaMode||shinySearch||haOnly||crossFamily||babyEvolution))throw Error('Incense baby search currently supports ordinary same-family trees only');if(incenseTarget&&(!idx.by.has(incenseRule.normal)||P.defaultHatchRoot(targetId,idx)!==incenseRule.normal))throw Error('Incense family reference incomplete');if(incenseTarget&&incenseRule.note&&costs.confirmIncenseCondition!==true)throw Error('Confirm the special incense condition in game before planning: '+incenseRule.note);const incensePrice=incenseTarget?checked(costs.incense):0;const target=incenseTarget?targetId:P.breedingTarget(targetId,idx),targetRef=idx.by.get(target);const lightMode=voltTackle===true;if(lightMode&&(target!==172||![172,25,26].includes(targetId)||!idx.by.has(25)||alphaMode||shinySearch||crossFamily))throw Error('Light Ball planning currently supports ordinary Pichu, Pikachu or Raichu targets only');const lightPrice=lightMode?checked(costs.lightBall):0;const babyRoutes=babyEvolution===true||lightMode?babyEvolutionOptions(targetRef,idx):[];if(!incenseTarget&&!supportedFamily(targetRef)&&!babyRoutes.length)throw Error('Base offspring requires special breeding or an enabled supported baby evolution');const targetGenders=possibleGenders(targetRef);if(haOnly&&targetGenders.includes(-1))throw Error('Genderless hidden ability inheritance requires separate review');if(requireOT&&targetId!==target)throw Error('Caught OT optimization currently requires the exact hatch species; review evolution separately');
 if(!Array.isArray(wanted)||wanted.some(i=>!Number.isInteger(i)||i<0||i>5))throw Error('Invalid target IVs');const mask=wanted.reduce((m,i)=>m|(1<<i),0);const requested=requiredMoves??(requiredMove===null?[]:[requiredMove]);if(!Array.isArray(requested))throw Error('Invalid move goals');if(!lightMode&&requested.includes(344))throw Error('Use the Light Ball Volt Tackle option instead of ordinary egg move inheritance');const goals=lightMode?[...requested.filter(id=>id!==344),344]:requested;if(goals.length>4||new Set(goals).size!==goals.length||goals.some(id=>!Number.isInteger(id)||!(lightMode&&id===344)&&!targetRef.moves?.some(m=>m.id===id&&m.type==='EGG')))throw Error('Choose at most four total moves, including Volt Tackle if enabled');const lightBit=lightMode?1<<goals.indexOf(344):0;const fullMoves=(1<<goals.length)-1;if(!mask&&!nature&&!fullMoves&&!alphaMode&&!shinySearch&&!haOnly)throw Error('Choose IVs, nature or egg moves');const knows=p=>goals.reduce((m,id,i)=>m|(Array.isArray(p.moves)&&p.moves.some(x=>x.move_id===id)?1<<i:0),0),moveList=m=>goals.filter((_,i)=>m&(1<<i)),count=m=>m.toString(2).replace(/0/g,'').length;
 if(finalGender!==null&&!targetGenders.includes(finalGender))throw Error('Selected final gender is not possible for this offspring family');if(targetGenders.length===1)finalGender=targetGenders[0];
 const brace=checked(costs.brace),stone=checked(costs.stone),gender=checked(costs.gender),opportunity=checked(costs.parent),genderFees=[checked(costs.maleGender??gender),checked(costs.femaleGender??gender)],finalChoice=targetGenders.length===1?{fee:0,source:'Fixed offspring gender; no selection'}:finalGender===null?{fee:0,source:'No selected gender'}:costs.finalGender!=null?{fee:checked(costs.finalGender),source:'Final fee override'}:speciesGenderFee(targetRef,finalGender,costs,genderFees[finalGender]),finalFee=finalChoice.fee;
 const validIV=p=>Array.isArray(p.iv)&&p.iv.length===6&&p.iv.every(x=>Number.isInteger(x)&&x>=0&&x<=31);
 // Only ordinary base families with an explicit requested EGG move can be intermediate offspring.
 const ordinary=s=>s?.gender_ratio>0&&s.gender_ratio<254&&s.egg_groups?.some(g=>!['cannot breed','ditto','genderless'].includes(g))&&!s.egg_groups.includes('cannot breed');
 const bridgeMasks=new Map([[target,fullMoves]]);if(incenseTarget){const normal=idx.by.get(incenseRule.normal);bridgeMasks.set(normal.id,goals.reduce((m,id,i)=>m|(normal.moves?.some(x=>x.id===id&&x.type==='EGG')?1<<i:0),0))}
 if(crossFamily===true&&fullMoves)for(const s of reference){const m=goals.reduce((v,id,i)=>v|(s.moves?.some(x=>x.id===id&&x.type==='EGG')?1<<i:0),0);if(m&&s.obtainable&&ordinary(s)&&P.breedingTarget(s.id,idx)===s.id)bridgeMasks.set(s.id,m)}
 const bridgeFee=crossFamily===true&&fullMoves?checked(costs.bridgeGender??costs.gender):0;
 const groups=new Set([...bridgeMasks.keys(),...babyRoutes.map(e=>e.to)].flatMap(id=>idx.by.get(id).egg_groups).filter(g=>!['cannot breed','ditto','genderless'].includes(g)));
 const compatibleGroup=p=>{const s=idx.by.get(p.species_id),g=s?.egg_groups||[];if(g.includes('cannot breed'))return false;if(g.includes('ditto'))return p.gender===-1;if(!supportedFamily(s)||!possibleGenders(s).includes(p.gender))return false;if(p.gender===-1)return targetGenders[0]===-1&&P.breedingTarget(p.species_id,idx)===target;return g.some(x=>groups.has(x))};

 if(!Array.isArray(listings)||listings.length>100)throw Error('Maximum 100 manually reviewed listings');const market=listings.map(x=>listing(x,reference));if(new Set(market.map(x=>x.id)).size!==market.length)throw Error('Duplicate listing reference');const marketRows=market.map(x=>({object_id:'market:'+x.id,species_id:x.speciesId,species_name:idx.by.get(x.speciesId).name,form_id:0,gender:x.gender,iv:x.iv,nature_name:x.nature,location:'market',marketPrice:x.price,listingId:x.id}));if(marketRows.some(m=>records.some(p=>p.object_id===m.object_id)))throw Error('Listing identity conflicts with owned Pokémon');const candidate=[...records.filter(p=>(combined?combinedEligible(p,protectedIds,approvedAlphaIds)&&approvedShinyIds.includes(p.object_id)&&(shinyMode==='secret'||shinyVariant(p)==='shiny'):alphaMode?alphaEligible(p,protectedIds,approvedAlphaIds):shinySearch?shinyEligible(p,protectedIds,approvedShinyIds)&&(shinyMode==='secret'||shinyVariant(p)==='shiny'):haOnly?(p.hidden_ability===true?haEligible(p,protectedIds,approvedHAIds)&&P.breedingTarget(p.species_id,idx)===target:!P.protectedMon(p,protectedIds)):!P.protectedMon(p,protectedIds))&&p.form_id===0&&validIV(p)&&compatibleGroup(p)),...marketRows.filter(p=>!alphaMode&&!shinySearch&&!haOnly&&compatibleGroup(p))];
 const existing=records.filter(p=>p.species_id===targetId&&p.form_id===0&&(!alphaMode||p.alpha===true)&&(!shinySearch||shinyVariant(p)===shinyMode)&&(!requireOT||caughtOTIds.includes(p.object_id))&&(!requireHA||p.hidden_ability===true)&&validIV(p)&&wanted.every(i=>p.iv[i]===31)&&(!nature||p.nature_name===nature)&&(knows(p)===fullMoves)&&(finalGender===null||p.gender===finalGender)).map(p=>({id:p.object_id,name:p.species_name,gender:p.gender,ivs:p.iv,nature:p.nature_name,location:p.location}));
 if(new Set(candidate.map(p=>p.object_id)).size!==candidate.length)throw Error('Deduplicate owned records first');
 const score=p=>p.iv.reduce((s,x,i)=>s+((mask&(1<<i))&&x===31?1:0),0)+(nature&&p.nature_name===nature?1:0)+count(knows(p))+(requireHA&&p.hidden_ability===true?1:0);
 candidate.sort((a,b)=>score(b)-score(a)||(a.marketPrice??opportunity)-(b.marketPrice??opportunity)||String(a.object_id).localeCompare(String(b.object_id)));
 maxParents=Math.max(2,Math.min(30,Math.floor(Number(maxParents)||24)));const affordable=candidate.filter(p=>(p.marketPrice??opportunity)<=cap),selected=[],seen=new Set();if(selection==='diverse'){for(const p of affordable){const k=JSON.stringify([p.gender,crossFamily===true&&fullMoves?p.species_id:P.breedingTarget(p.species_id,idx)===target,idx.by.get(p.species_id)?.egg_groups?.includes('ditto')===true,p.iv.map((v,i)=>v===31&&!!(mask&(1<<i))),!!nature&&p.nature_name===nature,knows(p),(alphaMode||haOnly)&&p.hidden_ability===true,shinySearch?shinyVariant(p):'normal',requireOT&&caughtOTIds.includes(p.object_id)]);if(!seen.has(k)&&selected.length<maxParents){selected.push(p);seen.add(k)}}}const chosen=new Set(selected.map(p=>p.object_id));for(const p of affordable){if(selected.length>=maxParents)break;if(!chosen.has(p.object_id)){selected.push(p);chosen.add(p.object_id)}}
 const leaf=selected.map((p,i)=>({p,used:1<<i,mask:p.iv.reduce((m,x,j)=>m|((x===31)?1<<j:0),0)&mask,nat:!!nature&&p.nature_name===nature,move:knows(p),ha:(alphaMode||haOnly)&&p.hidden_ability===true,variant:shinySearch?shinyVariant(p):'normal',ot:requireOT&&caughtOTIds.includes(p.object_id),cost:p.marketPrice??opportunity,steps:0,tree:{kind:p.listingId?'market':'owned',price:p.marketPrice??0,opportunityCost:p.listingId?0:opportunity,id:p.listingId??p.object_id,name:p.species_name,speciesId:p.species_id,gender:p.gender,ivs:p.iv,nature:p.nature_name,...(alphaMode?{alphaRequired:true,haRequired:p.hidden_ability===true}:haOnly&&p.hidden_ability===true?{haRequired:true}:{}),...(shinySearch?{shinyRequired:shinyVariant(p)}:{}),...(requireOT&&caughtOTIds.includes(p.object_id)?{caughtOTRequired:true}:{}),...(knows(p)?{requiredMoves:moveList(knows(p))}:{})}}));
 let best=new Map();const complete=new Map();let evaluated=0,limited=false;
 function choices(a){return [-1,...[0,1,2,3,4,5].filter(i=>a.mask&(1<<i)),...(a.nat?[-2]:[])]}
 function pair(a,b,intermediate){if(a.used&b.used)return;const depth=1+Math.max(a.depth||0,b.depth||0);if(depth>generations)return;if(evaluated>=300000){limited=true;return}evaluated++;const hatch=P.compatibleHatch(a.p,b.p,idx);if(!bridgeMasks.has(hatch))return;const possible=incenseTarget&&hatch===incenseRule.normal?[hatch,target]:[hatch];for(const child of possible){const ot=requireOT&&shinyOTCarry(a,b,child,idx),variant=shinySearch?(a.variant==='secret'||b.variant==='secret'?'secret':'shiny'):'normal',childRef=idx.by.get(child),ha=(alphaMode||haOnly)&&[a,b].some(z=>z.ha&&P.breedingTarget(z.p.species_id,idx)===child);const special=incenseTarget&&child===target,opts=z=>special&&incenseRule.parents.includes(z.p.species_id)?[...choices(z),-3]:lightMode&&child===172&&z.p.species_id===25?[...choices(z),-4]:choices(z);for(const x of opts(a))for(const y of opts(b)){if(x>=0&&x===y)continue;if(special&&Number(x===-3)+Number(y===-3)!==1)continue;const lightCount=Number(x===-4)+Number(y===-4);if(lightCount>1)continue;const inherited=(a.mask&b.mask)|(x>=0?1<<x:0)|(y>=0?1<<y:0),nat=x===-2||y===-2,move=((a.move|b.move)&bridgeMasks.get(child)&~lightBit)|(lightCount===1?lightBit:0);if(child!==target&&!move&&!incenseTarget)continue;if(!inherited&&!nat&&!move&&!alphaMode&&!shinySearch&&!ha)continue;const itemCost=[x,y].reduce((n,i)=>n+(i>=0?brace:i===-2?stone:i===-3?incensePrice:i===-4?lightPrice:0),0),cost=a.cost+b.cost+itemCost;
 const done=child===target&&(inherited&mask)===mask&&(!nature||nat)&&(move===fullMoves)&&(!requireHA||ha)&&(!shinySearch||variant===shinyMode)&&(!requireOT||ot),make=(g,fee,feeSource)=>({p:{object_id:'virtual:'+a.used+':'+b.used+':'+child+':'+g,species_id:child,gender:g,form_id:0},used:a.used|b.used,depth,mask:inherited,nat,move,ha,variant,ot,cost:cost+fee,steps:a.steps+b.steps+1,tree:{kind:'breed',species:childRef.name,speciesId:child,gender:g,guaranteed:[0,1,2,3,4,5].filter(i=>inherited&(1<<i)),nature:nat?nature:null,...(alphaMode?{alphaRequired:true,haRequired:ha}:haOnly&&ha?{haRequired:true}:{}),...(shinySearch?{shinyRequired:variant}:{}),...(ot?{caughtOTRequired:true}:{}),...(move?{requiredMoves:moveList(move)}:{}),items:[x,y],genderFee:fee,genderFeeSource:feeSource,itemCost,...(lightCount===1?{lightBallMoveId:344,lightBallCost:lightPrice}:{}),...(special?{incenseItem:incenseRule.item,incenseCost:incensePrice,...(incenseRule.note?{incenseCondition:incenseRule.note}:{})}:{}),cost:cost+fee,parents:[a.tree,b.tree]}});
 if(done&&cost+finalFee<=cap){const z=make(finalGender,finalFee,finalChoice.source),k=z.used;const old=complete.get(k);if(!old||z.cost<old.cost||z.cost===old.cost&&z.steps<old.steps)complete.set(k,z)}
 if(intermediate&&!done&&(!incenseTarget||child!==target))for(const g of possibleGenders(childRef)){const quote=possibleGenders(childRef).length===1?{fee:0,source:'Fixed offspring gender; no selection'}:speciesGenderFee(childRef,g,costs,child===target||incenseTarget?genderFees[g]:bridgeFee),fee=quote.fee;if(cost+fee>cap)continue;const base=make(g,fee,quote.source),routes=supportedFamily(childRef)?[null]:babyEvolution===true?babyEvolutionOptions(childRef,idx,g):[];for(const route of routes){const z=route?{...base,p:{...base.p,species_id:route.to},tree:{...base.tree,beforeReuseEvolution:route}}:base,k=[z.used,child,z.p.species_id,g,z.mask,z.nat,z.move,z.ha,z.variant,z.ot,z.depth].join(':');const old=best.get(k);if(!old||z.cost<old.cost)best.set(k,z)}}
 }}}
 for(let i=0;i<leaf.length;i++)for(let j=i+1;j<leaf.length;j++)pair(leaf[i],leaf[j],true);
 const rank=(a,b)=>b.mask.toString(2).replace(/0/g,'').length-a.mask.toString(2).replace(/0/g,'').length||Number(b.nat)-Number(a.nat)||count(b.move)-count(a.move)||Number(b.ha)-Number(a.ha)||Number(b.ot)-Number(a.ot)||a.cost-b.cost||a.used-b.used;
 let stage=[...best.values()].sort(rank);
 if(stage.length>250){stage=stage.slice(0,250);limited=true}
 best=new Map();
 for(const a of stage)for(const b of leaf){if(evaluated>=300000)break;pair(a,b,generations>=3)}
 for(let i=0;i<stage.length;i++)for(let j=i+1;j<stage.length;j++){if(evaluated>=300000)break;pair(stage[i],stage[j],generations>=3)}
 let prior=[...leaf,...stage];for(let depth=3;depth<=generations;depth++){let next=[...best.values()].sort(rank);if(next.length>250){next=next.slice(0,250);limited=true}best=new Map();for(const a of next){if(evaluated>=300000)break;for(const b of prior){if(evaluated>=300000)break;pair(a,b,depth<generations)}}for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++){if(evaluated>=300000)break;pair(next[i],next[j],depth<generations)}prior.push(...next)}
 const direct=market.filter(p=>!alphaMode&&!shinySearch&&!haOnly&&fullMoves===0&&p.speciesId===targetId&&wanted.every(i=>p.iv[i]===31)&&(!nature||p.nature===nature)&&(finalGender===null||p.gender===finalGender)&&p.price<=cap).sort((a,b)=>a.price-b.price).slice(0,10);
 const rows=[...complete.values()].sort((a,b)=>a.cost-b.cost||a.steps-b.steps).slice(0,10);
 function breakdown(t){if(t.kind==='owned'||t.kind==='market')return {parents:1,purchased:t.kind==='market'?1:0,purchaseCost:t.price||0,braces:0,everstones:0,incenses:0,lightBalls:0,genderFees:0};const a=breakdown(t.parents[0]),b=breakdown(t.parents[1]);return {parents:a.parents+b.parents,purchased:a.purchased+b.purchased,purchaseCost:a.purchaseCost+b.purchaseCost,braces:a.braces+b.braces+t.items.filter(i=>i>=0).length,everstones:a.everstones+b.everstones+t.items.filter(i=>i===-2).length,incenses:a.incenses+b.incenses+t.items.filter(i=>i===-3).length,lightBalls:a.lightBalls+b.lightBalls+t.items.filter(i=>i===-4).length,genderFees:a.genderFees+b.genderFees+t.genderFee}}
 return {generations,direct,target:targetRef.name,existing,eligible:candidate.length,considered:selected.length,limited:limited||selected.length<affordable.length||evaluated>=300000,budget,selection,affordable:affordable.length,evaluated,rows:rows.map(z=>({cost:z.cost,steps:z.steps,tree:z.tree,resources:breakdown(z.tree),usedIds:selected.filter((_,i)=>z.used&(1<<i)).map(p=>p.object_id),ownedIds:selected.filter((p,i)=>(z.used&(1<<i))&&!p.listingId).map(p=>p.object_id),listingIds:selected.filter((p,i)=>(z.used&(1<<i))&&p.listingId).map(p=>p.listingId)}))};
}
function listing(input,reference){
 const species=reference.find(x=>x.id===Number(input.speciesId)),id=String(input.id??'').trim(),gender=Number(input.gender),nature=String(input.nature??'').trim(),raw=Array.isArray(input.iv)?input.iv:String(input.iv??'').split('/'),price=checked(input.price);
 if(!species||!species.obtainable||!id||id.length>100||![-1,0,1].includes(gender)||input.gender===''||raw.length!==6||raw.some(v=>v===''||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>31)||nature.length>50||price>1e9||input.confirmed!==true)throw Error('Confirm the actual listing, species, gender, six IVs and price');
 if(species.gender_ratio===255?gender!==-1:species.gender_ratio===0?gender!==0:species.gender_ratio===254?gender!==1:gender===-1)throw Error('Gender incompatible with species reference');
 return {id,speciesId:species.id,gender,iv:raw.map(Number),nature,price,confirmed:true};
}
// Saved plans are read-only forecasts, not records of actual breeding or purchases.
function leaves(tree){
 const out=[],seen=new Set();
 function walk(t,depth){
  if(!t||depth>5)throw Error('Invalid breeding tree');
  if(t.kind==='breed'){if(!Array.isArray(t.parents)||t.parents.length!==2)throw Error('Invalid breeding step');t.parents.forEach(p=>walk(p,depth+1));return}
  if(!['owned','market'].includes(t.kind)||typeof t.id!=='string'||!t.id||!Number.isInteger(t.speciesId)||!Array.isArray(t.ivs)||t.ivs.length!==6||t.ivs.some(x=>!Number.isInteger(x)||x<0||x>31)||![-1,0,1].includes(t.gender))throw Error('Invalid parent identity');
  const key=JSON.stringify([t.kind,t.id]);if(seen.has(key))throw Error('Parent appears more than once');seen.add(key);out.push(t);
 }
 walk(tree,0);if(out.length<2||out.length>30)throw Error('Invalid parent count');return out;
}
function savePlan(row,{id,targetId,targetName,at=Date.now(),snapshotAt=null}){
 if(typeof id!=='string'||!id||!Number.isInteger(targetId)||typeof targetName!=='string'||!targetName.trim()||!Number.isFinite(at)||at<=0||!Number.isFinite(row?.cost)||row.cost<0||!Number.isInteger(row.steps)||row.steps<1)throw Error('Invalid plan snapshot');
 const parents=leaves(row.tree);if(row.steps!==parents.length-1)throw Error('Inconsistent step count');
 return JSON.parse(JSON.stringify({id,targetId,targetName,at,snapshotAt,tree:row.tree,cost:row.cost,steps:row.steps}));
}
function reviewPlan(project,{records=null,listings=[],protectedIds=[],projects=[]}={}){
 const parents=leaves(project.tree),other=new Set(),consumed=consumedParents([project]),allConsumed=consumedParents([project,...projects.filter(p=>p.id!==project.id)]);
 for(const p of projects)if(p.id!==project.id)for(const q of projectClaims(p))other.add(JSON.stringify([q.kind,q.id]));
 const rows=parents.map(p=>{
  const overlap=!consumed[p.kind].has(p.id)&&other.has(JSON.stringify([p.kind,p.id]));
  const current=p.kind==='owned'?records?.find(x=>x.object_id===p.id):listings.find(x=>x.id===p.id);
  const same=(id,gender,iv,nature)=>id===p.speciesId&&gender===p.gender&&JSON.stringify(iv)===JSON.stringify(p.ivs)&&(nature??'')===(p.nature??'');
  let status;
  if(p.kind==='owned')status=records===null?'Inventory not imported':!current?'Missing from snapshot':(p.alphaRequired&&p.shinyRequired?!combinedEligible(current,protectedIds,[p.id]):p.alphaRequired?!alphaEligible(current,protectedIds,[p.id]):p.shinyRequired?!shinyEligible(current,protectedIds,[p.id]):p.haRequired?!haEligible(current,protectedIds,[p.id]):P.protectedMon(current,protectedIds))?'Protected — do not consume':current.form_id!==0||!same(current.species_id,current.gender,current.iv,current.nature_name)||!hasTreeMoves(current,p)||!matchesRare(current,p)?'Parent details changed':'Matches imported snapshot';
  else status=!current?'Listing missing from reviewed records':!same(current.speciesId,current.gender,current.iv,current.nature)||current.price!==p.price||current.confirmed!==true?'Listing details changed':'Reviewed listing — recheck availability';
  if(consumed[p.kind].has(p.id))status='Consumed — player confirmed';else if(allConsumed[p.kind].has(p.id))status='Consumed in another project — do not reuse';return {kind:p.kind,id:p.id,name:p.name,status,overlap};
 });
 return {rows,shared:rows.filter(x=>x.overlap).length,needsReview:rows.filter(x=>!['Matches imported snapshot','Consumed — player confirmed'].includes(x.status)).length};
}
// Stable postorder step IDs derived from the saved tree, never from a fresh search.
function projectSteps(project){
 leaves(project.tree);const rows=[];
 function walk(node,id){
  if(node.kind!=='breed')return {kind:node.kind,id:node.id,name:node.name};
  const parents=node.parents.map((p,i)=>walk(p,id+'.'+i));
  rows.push({id,node,parents});return {kind:'step',id,name:node.species};
 }
 walk(project.tree,'root');if(rows.length!==project.steps)throw Error('Invalid saved step count');return rows;
}
function stepProgress(project){
 const steps=projectSteps(project),logs=project.completedSteps??[];
 if(!Array.isArray(logs)||logs.length>steps.length||new Set(logs.map(x=>x.stepId)).size!==logs.length||logs.some(x=>!steps.some(s=>s.id===x.stepId)))throw Error('Invalid breeding step history');
 const by=new Map(logs.map(x=>[x.stepId,x]));
 const rows=steps.map(s=>({...s,record:by.get(s.id)||null,ready:!project.closedForRecoveryV5&&!by.has(s.id)&&s.parents.every(p=>p.kind!=='step'||(by.get(p.id)?.matches===true&&(!steps.find(x=>x.id===p.id)?.node.beforeReuseEvolution||!!intermediateEvolution(project,p.id))))}));
 return {rows,completed:logs.length,matched:logs.filter(x=>x.matches===true).length,actualCash:logs.reduce((n,x)=>n+x.cash,0)+(project.intermediateEvolutionsV5||[]).reduce((n,x)=>n+x.cash,0),complete:logs.length===steps.length&&logs.every(x=>x.matches===true)};
}
function recordStep(project,input,{records,reference,projects=[],protectedIds=[],now=Date.now()}){
 const progress=stepProgress(project),s=progress.rows.find(x=>x.id===input.stepId);
 if(!s?.ready||input.confirmed!==true)throw Error('Confirm an available breeding step after completing its prerequisites');
 const cash=checked(input.cash),at=Number(input.at);
 if(!Number.isSafeInteger(cash)||cash>1e9||!Number.isFinite(at)||at<project.at||at>now)throw Error('Enter actual cash spent and a valid completion time after saving the plan');
 const actual=records?.find(p=>p.object_id===input.offspringId);
 if(!actual||actual.form_id!==0||!Array.isArray(actual.iv)||actual.iv.length!==6||actual.iv.some(v=>!Number.isInteger(v)||v<0||v>31)||![-1,0,1].includes(actual.gender))throw Error('Import and select the actual base-form offspring');
 const known=new Map((project.completedSteps||[]).map(x=>[x.stepId,x]));
 const marketIds=Array.isArray(input.marketIds)?input.marketIds:[];
 const parentIds=s.parents.map((p,i)=>p.kind==='step'?known.get(p.id).offspring.id:p.kind==='owned'?p.id:String(marketIds[i]||'').trim());
 if(parentIds.some(id=>!id||id.length>150)||new Set(parentIds).size!==2||parentIds.includes(actual.object_id)||leaves(project.tree).some(p=>p.kind==='owned'&&p.id===actual.object_id))throw Error('Confirm two distinct actual parent IDs and a new offspring ID');
 const others=reservationIndex(projects,project.id),used=consumedParents([project,...projects.filter(p=>p.id!==project.id)]);
 if(others.owned.has(actual.object_id))throw Error('Selected offspring is reserved by another plan');
 if(parentIds.some(id=>others.owned.has(id))||s.parents.some(p=>p.kind==='market'&&others.market.has(p.id)))throw Error('Parent reserved by another plan; release that reservation before recording');
 if(s.parents.some(p=>p.kind==='market'&&used.market.has(p.id)))throw Error('Market listing already recorded as consumed; review actual parent identity');
 // An actual purchased parent must not substitute for another owned leaf in this tree.
 const ownedLeaves=new Set(leaves(project.tree).filter(p=>p.kind==='owned').map(p=>p.id));
 if(s.parents.some((p,i)=>p.kind==='market'&&ownedLeaves.has(parentIds[i])))throw Error('Purchased parent ID conflicts with a planned owned parent');
 if(s.parents.some((p,i)=>p.kind==='market'&&(project.completedSteps||[]).some(x=>x.offspring.id===parentIds[i])))throw Error('Purchased parent ID conflicts with a recorded intermediate');
 if(parentIds.some(id=>protectedIds.includes(id)))throw Error('A parent is manually protected; review the plan');
 // A post-breed export normally omits consumed parents. If a parent is still present, check its identity and attributes rather than treating stale records as proof of consumption.
 for(let i=0;i<2;i++){const current=records?.find(x=>x.object_id===parentIds[i]),planned=s.node.parents[i];if(!current)continue;
 const expectedSpecies=planned.beforeReuseEvolution?.to??planned.speciesId,expectedGender=planned.gender;
 if(current.form_id!==0||current.species_id!==expectedSpecies||(expectedGender!==null&&current.gender!==expectedGender)||!hasTreeMoves(current,planned)||!matchesRare(current,planned))throw Error('Parent snapshot no longer matches planned species, gender, moves or traits');
 if(planned.kind==='breed'){if(!planned.guaranteed.every(k=>current.iv?.[k]===31)||planned.nature&&current.nature_name!==planned.nature)throw Error('Intermediate parent IVs or nature changed');}
 else if(JSON.stringify(current.iv)!==JSON.stringify(planned.ivs)||(current.nature_name??'')!==(planned.nature??''))throw Error('Parent IVs or nature differ from saved snapshot');
 }
 const all=[...(project.completedSteps||[]),...projects.filter(p=>p.id!==project.id).flatMap(p=>p.completedSteps||[])];
 if(all.some(x=>x.offspring.id===actual.object_id||x.parentIds.includes(actual.object_id)||x.parentIds.some(id=>parentIds.includes(id))))throw Error('Offspring or consumed parent already recorded in a completed step');
 for(const p of s.parents)if(p.kind==='step'&&Math.max(known.get(p.id).at,intermediateEvolution(project,p.id)?.at??0)>at)throw Error('Completion precedes a prerequisite step');
 const expected=reference.filter(p=>Number.isInteger(s.node.speciesId)?p.id===s.node.speciesId:p.name===s.node.species);
 if(expected.length!==1)throw Error('Expected offspring species is unresolved in the imported reference');
 const matches=actual.species_id===expected[0].id&&s.node.guaranteed.every(i=>actual.iv[i]===31)&&(!s.node.nature||actual.nature_name===s.node.nature)&&(s.node.gender===null||actual.gender===s.node.gender)&&hasTreeMoves(actual,s.node)&&matchesRare(actual,s.node)&&(!s.node.caughtOTRequired||input.caughtOTConfirmed===true);
 const entry={stepId:s.id,at,cash,parentIds,offspring:{id:actual.object_id,speciesId:actual.species_id,name:actual.species_name,iv:actual.iv.slice(),nature:actual.nature_name??'',gender:actual.gender,alpha:actual.alpha===true,shinyVariant:shinyVariant(actual),caughtOTConfirmed:input.caughtOTConfirmed===true,hiddenAbility:actual.hidden_ability===true,moveIds:Array.isArray(actual.moves)?actual.moves.map(m=>m.move_id).filter(Number.isInteger):[]},matches};
 return {...project,completedSteps:[...(project.completedSteps||[]),entry]};
}
function undoStep(project,stepId,projects=[]){
 const p=stepProgress(project),row=p.rows.find(s=>s.id===stepId);
 if(!row?.record)throw Error('No recorded step');if(intermediateEvolution(project,stepId))throw Error('Remove the intermediate evolution record first');if(project.evolutionCompletion)throw Error('Remove the actual evolution record first');
 if(p.rows.some(s=>s.record&&row.id.startsWith(s.id+'.'))||projects.some(q=>q.id!==project.id&&(q.completedSteps||[]).some(x=>x.parentIds.includes(row.record.offspring.id))))throw Error('Remove dependent completed steps first');
 return {...project,completedSteps:project.completedSteps.filter(x=>x.stepId!==stepId)};
}
// Player-confirmed consumption persists even if a later import is stale.
function consumedParents(projects){
 const owned=new Set(),market=new Set();
 for(const p of projects||[]){
  if(!(p.completedSteps||[]).length)continue;
  const steps=projectSteps(p),by=new Map(steps.map(s=>[s.id,s]));
  for(const log of p.completedSteps){
   const step=by.get(log.stepId);
   if(!step||!Array.isArray(log.parentIds)||log.parentIds.length!==2||log.parentIds.some(id=>typeof id!=='string'||!id))throw Error('Invalid consumed parent history');
   for(const id of log.parentIds)owned.add(id);
   for(const parent of step.parents)if(parent.kind==='market')market.add(parent.id);
  }
 }
 return {owned,market};
}
function availableParents(records,listings,projects){
 const used=consumedParents(projects),reserved=reservationIndex(projects);
 return {records:records.filter(p=>!used.owned.has(p.object_id)&&!reserved.owned.has(p.object_id)),listings:listings.filter(p=>!used.market.has(p.id)&&!reserved.market.has(p.id)),excluded:records.filter(p=>used.owned.has(p.object_id)).length,excludedListings:listings.filter(p=>used.market.has(p.id)).length,reserved:records.filter(p=>!used.owned.has(p.object_id)&&reserved.owned.has(p.object_id)).length,reservedListings:listings.filter(p=>!used.market.has(p.id)&&reserved.market.has(p.id)).length};
}

// Reservations are local planning intentions, never proof of actual ownership or consumption.
// Close only a blocked plan; keep actual consumption and cash history intact.
function closeBlockedProject(project,now=Date.now()){
 const q=stepProgress(project);
 if(project.closedForRecoveryV5||!q.rows.some(x=>x.record&&x.record.matches===false)||!Number.isFinite(now)||now<project.at)throw Error('Only a blocked project can be closed for recovery');
 return {...project,closedForRecoveryV5:now,reservationV5:false};
}
function recoveryGoal(project){
 const t=project.tree;
 if(!project.closedForRecoveryV5||t?.kind!=='breed'||!Number.isInteger(project.targetId)||!Array.isArray(t.guaranteed)||t.guaranteed.some(i=>!Number.isInteger(i)||i<0||i>5)||!(t.gender===null||[-1,0,1].includes(t.gender)))throw Error('Close the blocked project and review its original goal');
 return {target:String(project.targetId),wanted:t.guaranteed.slice(),requiredMove:t.requiredMove??null,requiredMoves:treeMoves(t).filter(id=>id!==t.lightBallMoveId),voltTackle:t.lightBallMoveId===344,alphaMode:t.alphaRequired===true,shinyMode:t.shinyRequired||'none',requireOT:t.caughtOTRequired===true,requireHA:t.haRequired===true,crossFamily:!t.incenseItem&&projectSteps(project).some(s=>s.node.speciesId!==t.speciesId),babyEvolution:projectSteps(project).some(s=>s.node.beforeReuseEvolution)||false,nature:t.nature||'',finalGender:t.gender===null?'':String(t.gender),actualCash:stepProgress(project).actualCash};
}
function projectClaims(project){
 if(project.closedForRecoveryV5)return [];
 const progress=stepProgress(project),by=new Map(progress.rows.map(x=>[x.id,x])),claims=[];
 for(const s of progress.rows){if(s.record)continue;
  for(const p of s.parents){if(p.kind==='step'){const log=by.get(p.id)?.record;if(log?.matches===true)claims.push({kind:'owned',id:log.offspring.id,stepId:s.id,intermediate:true});}
   else claims.push({kind:p.kind,id:p.id,stepId:s.id,intermediate:false});}
 }
 const root=by.get('root')?.record;if(root?.matches===true&&root.offspring.speciesId!==project.targetId&&!project.evolutionCompletion)claims.push({kind:'owned',id:root.offspring.id,stepId:'evolution',intermediate:true});
 const seen=new Set();for(const x of claims){const k=JSON.stringify([x.kind,x.id]);if(seen.has(k))throw Error('Duplicate outstanding breeding parent');seen.add(k)}
 return claims;
}
function reservationIndex(projects,excludeId=null){
 const owned=new Map(),market=new Map();
 for(const p of projects||[]){if(p.id===excludeId||p.reservationV5!==true)continue;for(const x of projectClaims(p)){const m=x.kind==='owned'?owned:market,a=m.get(x.id)||[];a.push({projectId:p.id,targetName:p.targetName,stepId:x.stepId});m.set(x.id,a)}}
 return {owned,market};
}
function reservationReview(project,projects=[]){
 const claims=projectClaims(project),other=reservationIndex(projects,project.id),used=consumedParents([project,...projects.filter(p=>p.id!==project.id)]);
 const rows=claims.map(x=>({...x,conflicts:other[x.kind].get(x.id)||[],consumed:used[x.kind].has(x.id)}));
 return {active:project.reservationV5===true,rows,conflicts:rows.filter(x=>x.conflicts.length||x.consumed).length};
}
function reserveProject(project,enabled,projects=[]){
 if(typeof enabled!=='boolean')throw Error('Choose a reservation state');if(enabled&&project.closedForRecoveryV5)throw Error('Closed recovery project cannot reserve parents');
 if(enabled){const r=reservationReview(project,projects);if(!r.rows.length)throw Error('No outstanding parents to reserve');if(r.conflicts)throw Error('Parent already reserved or consumed in a project; review conflicts before reserving');}
 return {...project,reservationV5:enabled};
}

// Evolution routes are directed export relationships, not verified in-game access.
function evolutionRoutes(project,reference){
 const index=new Map(reference.map(p=>[p.id,p])),root=project.tree;
 if(!root||root.kind!=='breed'||!index.has(project.targetId))return {status:'Unresolved target',paths:[]};
 const candidates=Number.isInteger(root.speciesId)?reference.filter(p=>p.id===root.speciesId):reference.filter(p=>p.name===root.species);
 if(candidates.length!==1)return {status:'Unresolved offspring species',paths:[]};
 const from=candidates[0].id,target=project.targetId,actual=project.completedSteps?.find(x=>x.stepId==='root'&&x.matches===true)?.offspring,gender=actual?actual.gender:root.gender;
 if(from===target)return {status:'No evolution needed',from,target,paths:[{steps:[],genders:possibleGenders(index.get(from)).filter(g=>gender===null||gender===g)}]};
 const paths=[],queue=[{id:from,seen:[from],steps:[],genders:possibleGenders(index.get(from)).filter(g=>gender===null||gender===g)}];let checked=0,limited=false;
 while(queue.length){
  if(checked++>=10000||paths.length>=30){limited=true;break}
  const x=queue.shift();
  if(x.id===target){paths.push({steps:x.steps,genders:x.genders});continue}
  if(x.steps.length>=12){limited=true;continue}
  const dedup=new Set();
  for(const e of index.get(x.id)?.evolutions||[]){
   if(!index.has(e.id)||x.seen.includes(e.id))continue;
   const key=JSON.stringify([e.id,e.type,e.val,e.item_name]);if(dedup.has(key))continue;dedup.add(key);
   const required=['LEVEL_MALE','ITEM_MALE'].includes(e.type)?0:['LEVEL_FEMALE','ITEM_FEMALE'].includes(e.type)?1:null;
   const genders=x.genders.filter(g=>required===null||g===required);
   if(!genders.length)continue;
   queue.push({id:e.id,seen:[...x.seen,e.id],genders,steps:[...x.steps,{from:x.id,to:e.id,record:{...e}}]});
  }
 }
 return {status:paths.length?'Export path found':'No compatible export path found',from,target,paths,limited};
}
function evolutionKey(path){return JSON.stringify(path.steps.map(s=>[s.from,s.to,s.record.type??null,s.record.val??null,s.record.item_name??null]))}
function selectedEvolution(project,reference){
 const r=evolutionRoutes(project,reference),saved=project.evolutionPath;
 if(!saved)return {path:null,status:'No route selected'};
 const path=r.paths.find(x=>evolutionKey(x)===evolutionKey(saved));
 if(!path)return {path:null,status:'Selected route changed or is no longer compatible'};
 return {path,status:'Selected export route'};
}
function selectEvolution(project,key,reference){
 if(project.evolutionCompletion)throw Error('Remove the actual evolution record before changing the route');
 const path=evolutionRoutes(project,reference).paths.find(x=>x.steps.length&&evolutionKey(x)===key);
 if(!path)throw Error('Choose a current compatible evolution route');
 const same=project.evolutionPath&&evolutionKey(project.evolutionPath)===key;const next={...project,evolutionPath:JSON.parse(JSON.stringify(path))};if(!same)delete next.evolutionCashEstimate;return next;
}
function recordEvolution(project,input,{records,reference,projects=[],now=Date.now()}){
 if(project.closedForRecoveryV5||project.evolutionCompletion||input.confirmed!==true)throw Error('Confirm the actual evolution only once');
 if(!stepProgress(project).complete)throw Error('Complete the matching breeding steps first');
 const root=project.completedSteps.find(x=>x.stepId==='root'),selected=selectedEvolution(project,reference);
 if(!selected.path?.steps.length||!selected.path.genders.includes(root.offspring.gender))throw Error('Select a compatible evolution path for the confirmed offspring');
 const actual=records.find(x=>x.object_id===root.offspring.id),at=Number(input.at),cash=checked(input.cash);
 if(!actual||actual.form_id!==0||actual.species_id!==project.targetId||actual.gender!==root.offspring.gender||JSON.stringify(actual.iv)!==JSON.stringify(root.offspring.iv)||(actual.nature_name??'')!==root.offspring.nature||!hasTreeMoves(actual,project.tree)||!matchesRare(actual,project.tree))throw Error('Import the same offspring evolved to the exact target with matching IVs, gender and nature');
 if(consumedParents([project,...projects.filter(p=>p.id!==project.id)]).owned.has(actual.object_id))throw Error('This offspring has already been recorded as consumed');
 if(!Number.isSafeInteger(cash)||cash>1e9||!Number.isFinite(at)||at<root.at||at>now)throw Error('Enter actual evolution cash and a time after breeding');
 return {...project,evolutionCompletion:{at,cash,offspringId:actual.object_id,speciesId:actual.species_id,pathKey:evolutionKey(selected.path)}};
}
function undoEvolution(project){if(!project.evolutionCompletion)throw Error('No actual evolution record');const {evolutionCompletion,...rest}=project;return rest}
// Compare estimated cash separately from the value of owned parents.
function projectCosts(project){
 const progress=stepProgress(project),actualBreeding=(project.completedSteps||[]).reduce((n,x)=>n+x.cash,0),actualEvolution=(project.evolutionCompletion?.cash??0)+(project.intermediateEvolutionsV5||[]).reduce((n,x)=>n+x.cash,0);
 const total={actualBreeding,actualEvolution,actualCash:actualBreeding+actualEvolution,originalModeled:project.cost,estimatedBreedingCash:null,opportunityCost:null,remainingBreedingCash:null,completedBreedingEstimate:null,breedingVariance:null,remainingEvolutionCash:null,projectedCash:null};
 // Legacy saved trees did not record component prices. Do not infer them from subtotals.
 let cash=0,opportunity=0,remaining=0,completed=0,known=true;
 for(const s of progress.rows){
  const n=s.node;
  if(!Number.isFinite(n.itemCost)||n.itemCost<0||!Number.isFinite(n.genderFee)||n.genderFee<0){known=false;break}
  let direct=n.itemCost+n.genderFee;
  for(const p of n.parents){
   if(p.kind==='market'){if(!Number.isFinite(p.price)||p.price<0){known=false;break}direct+=p.price}
   else if(p.kind==='owned'){if(!Number.isFinite(p.opportunityCost)||p.opportunityCost<0){known=false;break}opportunity+=p.opportunityCost}
  }
  cash+=direct;if(s.record)completed+=direct;else remaining+=direct;
 }
 if(known&&Math.abs(cash+opportunity-project.cost)<1e-6){
  total.estimatedBreedingCash=cash;total.opportunityCost=opportunity;total.remainingBreedingCash=remaining;total.completedBreedingEstimate=completed;total.breedingVariance=actualBreeding-completed;
 }
 const root=project.tree,baseId=root.speciesId??project.completedSteps?.find(x=>x.stepId==='root')?.offspring.speciesId;
 const evolutionNeeded=baseId===undefined?null:baseId!==project.targetId;
 const quote=project.evolutionCashEstimate;
 const pendingIntermediate=progress.rows.filter(s=>s.node.beforeReuseEvolution&&!intermediateEvolution(project,s.id));
 total.pendingIntermediateEvolutions=pendingIntermediate.length;
 // No assumed zero cost for an unpriced intermediate evolution.
 total.remainingEvolutionCash=pendingIntermediate.length?null:project.evolutionCompletion||evolutionNeeded===false?0:project.evolutionPath&&Number.isFinite(quote)&&quote>=0?quote:null;
 // A mismatched child invalidates the remaining forecast, but preserves actual spending.
 total.blocked=!!project.closedForRecoveryV5||progress.rows.some(s=>s.record&&!s.record.matches);
 if(!total.blocked&&total.remainingBreedingCash!==null&&total.remainingEvolutionCash!==null)total.projectedCash=total.actualCash+total.remainingBreedingCash+total.remainingEvolutionCash;
 return total;
}
function setEvolutionEstimate(project,value){
 if(!project.evolutionPath||project.evolutionCompletion)throw Error('Select an unfinished evolution route first');
 if(value===''||value==null){const {evolutionCashEstimate,...rest}=project;return rest}
 const cash=checked(value);if(!Number.isSafeInteger(cash)||cash>1e9)throw Error('Enter a whole Pokéyen estimate');
 return {...project,evolutionCashEstimate:cash};
}
return {haEligible,combinedEligible,shinyOTCarry,shinyVariant,shinyEligible,alphaEligible,babyEvolutionOptions,intermediateEvolution,recordIntermediateEvolution,undoIntermediateEvolution,possibleGenders,supportedFamily,genderFeeReference,speciesGenderFee,treeMoves,closeBlockedProject,recoveryGoal,projectClaims,reservationIndex,reservationReview,reserveProject,optimize,listing,savePlan,reviewPlan,projectSteps,stepProgress,recordStep,undoStep,consumedParents,availableParents,evolutionRoutes,evolutionKey,selectedEvolution,selectEvolution,recordEvolution,undoEvolution,projectCosts,setEvolutionEstimate};
})(typeof module!=='undefined'&&module.exports?require('./v5-planner.js'):V5Planner);
if(typeof module!=='undefined'&&module.exports)module.exports=V5Optimizer;
