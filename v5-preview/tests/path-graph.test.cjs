const test=require('node:test'),A=require('../v5-path-graph.js');
test('directed paths, gated links, floor identities and sightings',()=>{
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))},r=[{region:'Unova',name:'Route 1',source:{url:'reviewed'},connections:[{name:'Town',direction:'south',requires:[]},{name:'Route 17',direction:'west',requires:['Surf']}]}],m=[{fromRegion:'Unova',from:'Town',toRegion:'Unova',to:'Cave B1F',direction:'stairs',requires:['Flash'],source:'observed',bidirectional:true},{fromRegion:'Unova',from:'Cave B1F',toRegion:'Unova',to:'Cave B2F',direction:'ledge',requires:[],source:'observed'}],g=A.graph(r,m),k=x=>A.key('Unova',x);
eq(g.nodes.length,5);eq(g.edges.length,5);eq(A.find(g,k('Route 1'),k('Town')).status,'connected');eq(A.find(g,k('Town'),k('Route 1')).status,'unknown');
eq(A.find(g,k('Route 1'),k('Route 17')).missing,['Surf']);eq(A.find(g,k('Route 1'),k('Route 17'),['surf']).status,'connected');
eq(A.find(g,k('Route 1'),k('Cave B2F'),['Flash']).steps.length,3);eq(A.find(g,k('Cave B2F'),k('Town'),['Flash']).status,'unknown');eq(A.find(g,k('Route 1'),k('Cave B2F'),['Flash'],false).status,'unknown');eq(A.find(g,k('Town'),k('Town')).steps,[]);
const s=A.sightings(g,[{kind:'Alpha',id:'a',species:'A',region:'Unova',location:'route 1',seen:1,ends:200},{kind:'Swarm',id:'b',region:'Unova',location:'Route 10',seen:1,ends:50},{kind:'Phenomenon',id:'c',region:'Unova',location:'Town',seen:1,ends:0},{kind:'Alpha',id:'d',region:'Unova',location:'Town',seen:101,ends:200}],100);
eq(s.map(x=>[x.id,x.status,x.nodeId]),[['b','Expired',null],['a','Reported active',k('Route 1')],['c','Expiry unknown',k('Town')]]);
});
test('sighting area lookup indexes once and refreshes every call',()=>{
 const assert=require('node:assert/strict'),id=A.key('Unova','Route 1');
 let reads=0;
 const nodes=[{get id(){reads++;return id;}},{get id(){reads++;return A.key('Kanto','Route 1');}}];
 const rows=Array.from({length:100},(_,i)=>({kind:'Alpha',id:String(i),region:'Unova',location:' route 1 ',seen:1,ends:200}));
 const result=A.sightings({nodes},[...rows,{kind:'Swarm',id:'bad',region:'',location:'Route 1',seen:1}],100);
 assert.equal(reads,2);
 assert.equal(result.filter(x=>x.nodeId===id).length,100);
 assert.equal(result.find(x=>x.id==='bad').nodeId,null);
 assert.equal(A.sightings({nodes:[]},rows,100).every(x=>x.nodeId===null),true);
});
