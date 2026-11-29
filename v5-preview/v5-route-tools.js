/* Route data validation and exact-name item acquisition index. */
const V5RouteTools=(function routeTools(){
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function validate(routes){const ids=new Set();for(const r of routes){if(ids.has(r.id)||!r.region||!r.name||!r.source?.url||!r.source?.licenseUrl)throw Error('Invalid route');ids.add(r.id);for(const kind of ['items','trainers']){const seen=new Set();for(const x of r[kind]){if(seen.has(x.id)||!x.name)throw Error('Duplicate checkpoint');seen.add(x.id);if(kind==='items'&&x.quantity!==null&&(!Number.isInteger(x.quantity)||x.quantity<1))throw Error('Invalid quantity');if(kind==='trainers'&&x.listedReward!==null&&(!Number.isInteger(x.listedReward)||x.listedReward<0))throw Error('Invalid reward')}}}return routes}
function acquisition(routes,itemName){return routes.flatMap(r=>r.items.filter(x=>norm(x.name)===norm(itemName)).map(x=>({route:r,item:x})))}
function summary(routes,checks){let out={items:0,trainers:0,itemsDone:0,trainersDone:0};for(const r of routes)for(const k of ['items','trainers'])for(const x of r[k]){out[k]++;if(checks[JSON.stringify([r.id,k,x.id])]===true)out[k+'Done']++}return out}
return {validate,acquisition,summary};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RouteTools;
