/* Bounded owned-only breeding search: at most 4 generations; no game records bundled. */
const V5Optimizer=(function optimizer(P){
const checked=(v)=>{if(v===''||v==null||!Number.isFinite(+v)||+v<0)throw Error('Enter nonnegative costs');return +v};
function optimize({records,reference,targetId,wanted,nature='',costs,protectedIds=[],maxParents=24,finalGender=null,generations=2,listings=[]}){
 if(![2,3,4].includes(generations))throw Error('Choose two to four generations');
 const idx=P.familyIndex(reference),roots=idx.roots(targetId);if(!idx.by.has(targetId)||roots.length!==1)throw Error('Ambiguous target family');const target=roots[0],targetRef=idx.by.get(target);if(!targetRef.egg_groups?.some(g=>!['cannot breed','ditto','genderless'].includes(g))||!(targetRef.gender_ratio>0&&targetRef.gender_ratio<254))throw Error('This optimizer handles ordinary mixed-gender families only');
 if(!Array.isArray(wanted)||wanted.some(i=>!Number.isInteger(i)||i<0||i>5))throw Error('Invalid target IVs');const mask=wanted.reduce((m,i)=>m|(1<<i),0);if(!mask&&!nature)throw Error('Choose IVs or nature');
 if(finalGender!==null&&![0,1].includes(finalGender))throw Error('Invalid final gender');
 const brace=checked(costs.brace),stone=checked(costs.stone),gender=checked(costs.gender),opportunity=checked(costs.parent),finalFee=finalGender===null?0:checked(costs.finalGender??costs.gender);
 const validIV=p=>Array.isArray(p.iv)&&p.iv.length===6&&p.iv.every(x=>Number.isInteger(x)&&x>=0&&x<=31);
 const compatibleGroup=p=>{const s=idx.by.get(p.species_id),g=s?.egg_groups||[];if(g.includes('cannot breed'))return false;if(g.includes('ditto'))return p.gender===-1;return [0,1].includes(p.gender)&&s.gender_ratio>0&&s.gender_ratio<254&&g.some(x=>targetRef.egg_groups.includes(x)&&!['cannot breed','ditto','genderless'].includes(x))};
 if(!Array.isArray(listings)||listings.length>100)throw Error('Maximum 100 manually reviewed listings');const market=listings.map(x=>listing(x,reference));if(new Set(market.map(x=>x.id)).size!==market.length)throw Error('Duplicate listing reference');const marketRows=market.map(x=>({object_id:'market:'+x.id,species_id:x.speciesId,species_name:idx.by.get(x.speciesId).name,form_id:0,gender:x.gender,iv:x.iv,nature_name:x.nature,location:'market',marketPrice:x.price,listingId:x.id}));if(marketRows.some(m=>records.some(p=>p.object_id===m.object_id)))throw Error('Listing identity conflicts with owned Pokémon');const candidate=[...records.filter(p=>!P.protectedMon(p,protectedIds)&&p.form_id===0&&validIV(p)&&compatibleGroup(p)),...marketRows.filter(compatibleGroup)];
 const existing=records.filter(p=>p.species_id===targetId&&p.form_id===0&&validIV(p)&&wanted.every(i=>p.iv[i]===31)&&(!nature||p.nature_name===nature)&&(finalGender===null||p.gender===finalGender)).map(p=>({id:p.object_id,name:p.species_name,gender:p.gender,ivs:p.iv,nature:p.nature_name,location:p.location}));
 if(new Set(candidate.map(p=>p.object_id)).size!==candidate.length)throw Error('Deduplicate owned records first');
 const score=p=>p.iv.reduce((s,x,i)=>s+((mask&(1<<i))&&x===31?1:0),0)+(nature&&p.nature_name===nature?1:0);
 candidate.sort((a,b)=>score(b)-score(a)||(a.marketPrice??opportunity)-(b.marketPrice??opportunity)||String(a.object_id).localeCompare(String(b.object_id)));
 maxParents=Math.max(2,Math.min(24,Number(maxParents)||24));const selected=candidate.slice(0,maxParents);
 const leaf=selected.map((p,i)=>({p,used:1<<i,mask:p.iv.reduce((m,x,j)=>m|((x===31)?1<<j:0),0)&mask,nat:!!nature&&p.nature_name===nature,cost:p.marketPrice??opportunity,steps:0,tree:{kind:p.listingId?'market':'owned',price:p.marketPrice??0,id:p.listingId??p.object_id,name:p.species_name,gender:p.gender,ivs:p.iv,nature:p.nature_name}}));
 let best=new Map();const complete=new Map();let evaluated=0,limited=false;
 function choices(a){return [-1,...[0,1,2,3,4,5].filter(i=>a.mask&(1<<i)),...(a.nat?[-2]:[])]}
 function pair(a,b,intermediate){if(a.used&b.used)return;if(++evaluated>300000){limited=true;return}const child=P.compatible(a.p,b.p,idx);if(child!==target)return;for(const x of choices(a))for(const y of choices(b)){if(x>=0&&x===y)continue;const inherited=(a.mask&b.mask)|(x>=0?1<<x:0)|(y>=0?1<<y:0),nat=x===-2||y===-2;if(!inherited&&!nat)continue;const cost=a.cost+b.cost+(x>=0?brace:x===-2?stone:0)+(y>=0?brace:y===-2?stone:0);
 const done=(inherited&mask)===mask&&(!nature||nat),make=(g,fee)=>({p:{object_id:'virtual:'+a.used+':'+b.used+':'+g,species_id:target,gender:g,form_id:0},used:a.used|b.used,mask:inherited,nat,cost:cost+fee,steps:a.steps+b.steps+1,tree:{kind:'breed',species:targetRef.name,gender:g,guaranteed:[0,1,2,3,4,5].filter(i=>inherited&(1<<i)),nature:nat?nature:null,items:[x,y],genderFee:fee,cost:cost+fee,parents:[a.tree,b.tree]}});
 if(done){const z=make(finalGender,finalFee),k=z.used;const old=complete.get(k);if(!old||z.cost<old.cost||z.cost===old.cost&&z.steps<old.steps)complete.set(k,z)}
 if(intermediate&&!done)for(const g of [0,1]){const z=make(g,gender),k=[z.used,g,z.mask,z.nat].join(':');const old=best.get(k);if(!old||z.cost<old.cost)best.set(k,z)}
 }}
 for(let i=0;i<leaf.length;i++)for(let j=i+1;j<leaf.length;j++)pair(leaf[i],leaf[j],true);
 const rank=(a,b)=>b.mask.toString(2).replace(/0/g,'').length-a.mask.toString(2).replace(/0/g,'').length||Number(b.nat)-Number(a.nat)||a.cost-b.cost||a.used-b.used;
 let stage=[...best.values()].sort(rank);
 if(stage.length>250){stage=stage.slice(0,250);limited=true}
 best=new Map();
 for(const a of stage)for(const b of leaf){if(evaluated>300000)break;pair(a,b,generations>=3)}
 for(let i=0;i<stage.length;i++)for(let j=i+1;j<stage.length;j++){if(evaluated>300000)break;pair(stage[i],stage[j],generations>=3)}
 let prior=[...leaf,...stage];for(let depth=3;depth<=generations;depth++){let next=[...best.values()].sort(rank);if(next.length>250){next=next.slice(0,250);limited=true}best=new Map();for(const a of next){if(evaluated>300000)break;for(const b of prior){if(evaluated>300000)break;pair(a,b,depth<generations)}}for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++){if(evaluated>300000)break;pair(next[i],next[j],depth<generations)}prior.push(...next)}
 const rows=[...complete.values()].sort((a,b)=>a.cost-b.cost||a.steps-b.steps).slice(0,10);
 function breakdown(t){if(t.kind==='owned'||t.kind==='market')return {parents:1,purchased:t.kind==='market'?1:0,purchaseCost:t.price||0,braces:0,everstones:0,genderFees:0};const a=breakdown(t.parents[0]),b=breakdown(t.parents[1]);return {parents:a.parents+b.parents,purchased:a.purchased+b.purchased,purchaseCost:a.purchaseCost+b.purchaseCost,braces:a.braces+b.braces+t.items.filter(i=>i>=0).length,everstones:a.everstones+b.everstones+t.items.filter(i=>i===-2).length,genderFees:a.genderFees+b.genderFees+t.genderFee}}
 return {generations,target:targetRef.name,existing,eligible:candidate.length,considered:selected.length,limited:limited||selected.length<candidate.length,evaluated,rows:rows.map(z=>({cost:z.cost,steps:z.steps,tree:z.tree,resources:breakdown(z.tree),usedIds:selected.filter((_,i)=>z.used&(1<<i)).map(p=>p.object_id),ownedIds:selected.filter((p,i)=>(z.used&(1<<i))&&!p.listingId).map(p=>p.object_id),listingIds:selected.filter((p,i)=>(z.used&(1<<i))&&p.listingId).map(p=>p.listingId)}))};
}
function listing(input,reference){
 const species=reference.find(x=>x.id===Number(input.speciesId)),id=String(input.id??'').trim(),gender=Number(input.gender),nature=String(input.nature??'').trim(),raw=Array.isArray(input.iv)?input.iv:String(input.iv??'').split('/'),price=checked(input.price);
 if(!species||!species.obtainable||!id||id.length>100||![-1,0,1].includes(gender)||input.gender===''||raw.length!==6||raw.some(v=>v===''||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>31)||nature.length>50||price>1e9||input.confirmed!==true)throw Error('Confirm the actual listing, species, gender, six IVs and price');
 if(species.gender_ratio===255?gender!==-1:species.gender_ratio===0?gender!==0:species.gender_ratio===254?gender!==1:gender===-1)throw Error('Gender incompatible with species reference');
 return {id,speciesId:species.id,gender,iv:raw.map(Number),nature,price,confirmed:true};
}
return {optimize,listing};
})(typeof module!=='undefined'&&module.exports?require('./v5-planner.js'):V5Planner);
if(typeof module!=='undefined'&&module.exports)module.exports=V5Optimizer;
