const test=require('node:test'),A=require('../v5-path-graph.js');
test('directed paths, gated links, floor identities and sightings',()=>{
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))},r=[{region:'Unova',name:'Route 1',source:{url:'reviewed'},connections:[{name:'Town',direction:'south',requires:[]},{name:'Route 17',direction:'west',requires:['Surf']}]}],m=[{fromRegion:'Unova',from:'Town',toRegion:'Unova',to:'Cave B1F',direction:'stairs',requires:['Flash'],source:'observed',bidirectional:true},{fromRegion:'Unova',from:'Cave B1F',toRegion:'Unova',to:'Cave B2F',direction:'ledge',requires:[],source:'observed'}],g=A.graph(r,m),k=x=>A.key('Unova',x);
eq(g.nodes.length,5);eq(g.edges.length,5);eq(A.find(g,k('Route 1'),k('Town')).status,'connected');eq(A.find(g,k('Town'),k('Route 1')).status,'unknown');
eq(A.find(g,k('Route 1'),k('Route 17')).missing,['Surf']);eq(A.find(g,k('Route 1'),k('Route 17'),['surf']).status,'connected');
eq(A.find(g,k('Route 1'),k('Cave B2F'),['Flash']).steps.length,3);eq(A.find(g,k('Cave B2F'),k('Town'),['Flash']).status,'unknown');eq(A.find(g,k('Route 1'),k('Cave B2F'),['Flash'],false).status,'unknown');eq(A.find(g,k('Town'),k('Town')).steps,[]);
const s=A.sightings(g,[{kind:'Alpha',id:'a',species:'A',region:'Unova',location:'route 1',seen:1,ends:200},{kind:'Swarm',id:'b',region:'Unova',location:'Route 10',seen:1,ends:50},{kind:'Phenomenon',id:'c',region:'Unova',location:'Town',seen:1,ends:0},{kind:'Alpha',id:'d',region:'Unova',location:'Town',seen:101,ends:200}],100);
eq(s.map(x=>[x.id,x.status,x.nodeId]),[['b','Expired',null],['a','Reported active',k('Route 1')],['c','Expiry unknown',k('Town')]]);
});

test('unknown connection access is never treated as open, but the route stays visible',()=>{
 const assert=require('node:assert/strict'),R=require('../v5-route-alternatives.js');
 const route=(name,connections)=>({region:'Johto',name,connections,source:{url:'reviewed'}});
 const conn=(name,requires)=>({name,requires,direction:'east'});
 const input=[route('Start',[conn('Goal',null),conn('Detour',[]),conn('Unconfirmed only',null)]),route('Detour',[conn('Goal',[])])];
 const g=A.graph(input),k=x=>A.key('Johto',x),start=k('Start'),end=k('Goal'),unknown=k('Unconfirmed only');
 assert.equal(A.find(g,start,end).steps.length,2,'choose the longer known-open alternative');
 assert.equal(A.find(g,start,unknown).status,'unconfirmed');
 assert.deepEqual(A.find(g,start,unknown).missing,[],'unknown is not a specific missing HM');
 const r=R.areas(g,start,end,{unlocked:['Surf','Access requirements unverified']});
 assert.equal(r.available[0].steps.length,2);
 assert.equal(r.locked[0].steps.length,1);
 assert.equal(r.locked[0].missing[0].kind,'unknown-access');
 const u=R.areas(g,start,unknown,{});
 assert.equal(u.available.length,0);
 assert.match(u.status,/unconfirmed/i);
 const manual={fromRegion:'Johto',from:'Start',toRegion:'Johto',to:'Unconfirmed only',requires:[],source:'fixture'};
 assert.equal(A.find(A.graph(input,[manual]),start,unknown).status,'connected');
 assert.equal(A.find(A.graph(input,[manual]),start,unknown,[],false).status,'unconfirmed');
});
