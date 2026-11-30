/* Rebuild the browser data bundle from standalone JSON without changing existing order.
 Usage: node rebuild-route-data.cjs
 No external sources are fetched; no private game files are read. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('./v5-route-tools.js');
const file=path.join(__dirname,'v5-route-data.js'),dir=path.join(__dirname,'routes');
const old=vm.runInNewContext(fs.readFileSync(file,'utf8')+'\nV5Routes;');
const rows=new Map();
for(const name of fs.readdirSync(dir).filter(x=>x.endsWith('.json')).sort()){
 const r=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
 if(name!==r.id.replace(':','-')+'.json'||rows.has(r.id))throw Error('Invalid or duplicate canonical route: '+name);
 rows.set(r.id,r);
}
for(const r of old)if(!rows.has(r.id))throw Error('Refusing to silently remove existing route '+r.id);
const ids=[...old.map(r=>r.id),...[...rows.keys()].filter(id=>!old.some(r=>r.id===id))];
const records=A.validate(ids.map(id=>rows.get(id)));
fs.writeFileSync(file,'const V5Routes='+'[\n'+records.map(r=>JSON.stringify(r)).join(',\n')+'\n]'+';\n');
console.log('Rebuilt '+records.length+' routes from standalone records.');
