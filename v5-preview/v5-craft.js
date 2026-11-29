/* Local crafting calculation, no bundled recipes or prices. */
const V5Craft=(function crafting(){
 const integer=(x,min,max)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error('Invalid whole number');return x};
 const id=x=>integer(x,0,1000000000);
 function recipe(r){id(r.output);integer(r.yield,1,1000000);integer(r.fee,0,1000000000);if(!Array.isArray(r.ingredients)||!r.ingredients.length||r.ingredients.length>50||!String(r.source||'').trim())throw Error('Ingredients and source required');const seen=new Set();for(const i of r.ingredients){id(i.id);integer(i.qty,1,1000000);if(i.id===r.output||seen.has(i.id))throw Error('Duplicate or self ingredient');seen.add(i.id)}return r}
 function plan({target,quantity,recipes,stock={},prices={}}){id(target);integer(quantity,1,1000000);if(!Array.isArray(recipes)||recipes.length>1000)throw Error('Invalid recipe list');const map=new Map();for(const r of recipes){recipe(r);if(map.has(r.output))throw Error('Select one recipe per output');map.set(r.output,r)}let remaining=new Map(Object.entries(stock).map(([k,v])=>[id(Number(k)),integer(v,0,1000000000)])),original=new Map(remaining),usedOriginal=new Map(),used=new Map(),buy=new Map(),steps=[],fees=0,operations=0;
 const add=(m,k,n)=>m.set(k,integer((m.get(k)||0)+n,0,1000000000));
 function need(k,n,chain){if(++operations>10000||chain.length>40)throw Error('Crafting tree exceeds limits');integer(n,0,1000000000);let have=remaining.get(k)||0,take=Math.min(have,n);remaining.set(k,have-take);add(used,k,take);const originalTake=Math.min(original.get(k)||0,take);original.set(k,(original.get(k)||0)-originalTake);if(originalTake)add(usedOriginal,k,originalTake);n-=take;if(!n)return;let r=map.get(k);if(!r){add(buy,k,n);return}if(chain.includes(k))throw Error('Circular crafting dependency');let batches=Math.ceil(n/r.yield);for(const i of r.ingredients)need(i.id,integer(i.qty*batches,1,1000000000),[...chain,k]);let made=integer(batches*r.yield,1,1000000000);add(remaining,k,made-n);fees=integer(fees+batches*r.fee,0,Number.MAX_SAFE_INTEGER);steps.push({output:k,batches,made,fee:batches*r.fee,source:r.source})}
 need(target,quantity,[]);let unknown=[],knownCost=fees;for(const [k,n] of buy){let p=prices[k];if(p===undefined||p===null||p===''){unknown.push(k);continue}integer(p,0,1000000000);knownCost=integer(knownCost+p*n,0,Number.MAX_SAFE_INTEGER)}return {steps,usedOriginal:Object.fromEntries(usedOriginal),used:Object.fromEntries(used),buy:Object.fromEntries(buy),remaining:Object.fromEntries(remaining),fees,knownCost,total:unknown.length?null:knownCost,unknown}}
 function requirements(result){
 const out=new Map();for(const obj of [result.usedOriginal,result.buy])for(const [k,v] of Object.entries(obj||{})){if(v)out.set(id(Number(k)),integer((out.get(Number(k))||0)+v,0,1e9))}
 return [...out].map(([id,qty])=>({id,qty}));
}
function compare(input){
 const map=new Map();for(const r of input.recipes){recipe(r);if(map.has(r.output))throw Error('Select one recipe per output');map.set(r.output,r)}
 const seen=new Set(),queue=[input.target];for(let i=0;i<queue.length;i++){const k=queue[i];if(seen.has(k)||!map.has(k))continue;seen.add(k);for(const r of map.get(k).ingredients)if(!seen.has(r.id))queue.push(r.id)}
 const reachable=[...seen],branch=reachable.slice(0,8),policies=new Set(),rows=[],errors=[];let checked=0;
 function evaluate(ids,label){const key=ids.slice().sort((a,b)=>a-b).join(',');if(policies.has(key))return;policies.add(key);checked++;try{const r=plan({...input,recipes:ids.map(k=>map.get(k))});const needs=requirements(r);let stockValue=0,unknownStock=[];for(const [k,v] of Object.entries(r.usedOriginal)){const price=input.prices?.[k];if(price===undefined||price===null||price===''){unknownStock.push(Number(k));continue}stockValue=integer(stockValue+integer(price,0,1e9)*v,0,Number.MAX_SAFE_INTEGER)}
 const totalResourceCost=r.total===null||unknownStock.length?null:integer(r.total+stockValue,0,Number.MAX_SAFE_INTEGER);rows.push({label,recipeIds:ids,result:r,needs,stockValue,unknownStock,totalResourceCost})}catch(e){errors.push({label,reason:e.message})}}
 evaluate([],'Buy or use owned target');evaluate(reachable,'Craft all available steps');
 for(let bits=0;bits<2**branch.length;bits++)evaluate(branch.filter((_,i)=>bits&(1<<i)),'Mixed craft / buy');
 rows.sort((a,b)=>(a.result.total??Infinity)-(b.result.total??Infinity)||a.result.knownCost-b.result.knownCost||a.result.steps.length-b.result.steps.length);
 const distinct=new Map();for(const x of rows){const key=JSON.stringify([x.result.buy,x.result.usedOriginal,x.result.steps.map(y=>[y.output,y.batches])]);if(!distinct.has(key))distinct.set(key,x)}
 const ranked=[...distinct.values()],byResource=ranked.filter(x=>x.totalResourceCost!==null).sort((a,b)=>a.totalResourceCost-b.totalResourceCost||a.result.total-b.result.total);
 return {rows:ranked.slice(0,10),bestCash:ranked.find(x=>x.result.total!==null)||null,bestResource:byResource[0]||null,checked,limited:reachable.length>8,errors:errors.slice(0,5)};
}
 return {recipe,plan,requirements,compare};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Craft;
