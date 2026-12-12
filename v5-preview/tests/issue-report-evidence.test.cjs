const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-beta.js');
const at='2026-12-04T13:00:00.000Z',png=Uint8Array.from([137,80,78,71,13,10,26,10,0]);
const input={title:'Button did not open',location:'Adventure',description:'Expected an entry.\r\nActual: no entry.',
 links:'https://example.test/read#section\r\nhttps://example.test/read#section',
 privateProfile:'ignored',rawLogs:'never include'};
const screenshot=(name='private-path.png')=>({kind:'screenshot',file:new File([png],name,{type:'image/png'})});
const clip=seconds=>({kind:'clip',duration:seconds,file:new File([new Uint8Array([0,0,0,0,102,116,121,112])],'private-name.mp4',{type:'video/mp4'})});
test('issue manifest permits written details, HTTPS context and reviewed attachment roles only',()=>{
 const m=A.composeIssueReport(input,[screenshot(),clip(12.345)],at);
 assert.deepEqual(m.links,['https://example.test/read#section']);
 assert.equal(m.description,input.description);
 assert.deepEqual(m.attachments.map(x=>x.file),['screenshot-1.png','clip-1.mp4']);
 assert.equal(m.attachments[1].seconds,12.345);
 assert.doesNotMatch(JSON.stringify(m),/private|rawLogs|never include/);
 assert.deepEqual(A.composeIssueReport({title:'Text only',description:'A note'},[],at).attachments,[]);
});
test('reject unsafe link schemes, credentials and excess distinct links',()=>{
 for(const links of ['http://example.test','javascript:alert(1)','https://a:b@example.test/','https://a.test/bad link',
  Array.from({length:6},(_,i)=>'https://example.test/'+i).join('\n')]){
  assert.throws(()=>A.composeIssueReport({...input,links},[],at));
 }
});
test('enforce image count, checked clip duration, attachment kind and byte budgets',()=>{
 for(const files of [Array.from({length:4},()=>screenshot()),[clip(31)],[clip(undefined)],[clip(0)],[clip(3),clip(4)],
  [{kind:'screenshot',file:{type:'image/svg+xml',size:30}}],
  [{kind:'screenshot',file:{type:'image/png',size:5*1024*1024}}],
  [{kind:'clip',file:{type:'video/mp4',size:1},duration:Infinity}],
  [clip(3),...Array.from({length:3},()=>({kind:'screenshot',file:{type:'image/png',size:4*1024*1024}}))].map((x,i)=>i?x:{...x,file:{type:'video/mp4',size:12*1024*1024}})]){
  assert.throws(()=>A.composeIssueReport(input,files,at));
 }
});
test('ZIP needs review and refuses a spoofed media type',async()=>{
 await assert.rejects(()=>A.issueReportZip(input,[screenshot()],false,at),/confirm/);
 await assert.rejects(()=>A.issueReportZip(input,[{kind:'screenshot',file:new File(['wrong'],'x.png',{type:'image/png'})}],true,at),/media type/);
});
test('ZIP preserves selected bytes and contains only manifest and generated attachment names',async()=>{
 const blob=await A.issueReportZip(input,[screenshot(),clip(2)],true,at);
 assert.equal(blob.type,'application/zip');
 const bytes=new Uint8Array(await blob.arrayBuffer()),view=new DataView(bytes.buffer),decoder=new TextDecoder();
 let pos=0;const contents=new Map();
 while(view.getUint32(pos,true)===0x04034b50){
  const n=view.getUint16(pos+26,true),size=view.getUint32(pos+18,true),data=pos+30+n;
  contents.set(decoder.decode(bytes.slice(pos+30,data)),bytes.slice(data,data+size));pos=data+size;
 }
 assert.deepEqual([...contents.keys()],['report.json','screenshot-1.png','clip-1.mp4']);
 assert.deepEqual(contents.get('screenshot-1.png'),png);
 assert.equal(JSON.parse(decoder.decode(contents.get('report.json'))).attachments[1].seconds,2);
 assert.equal(view.getUint32(pos,true),0x02014b50);
 assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
 assert.equal(view.getUint32(bytes.length-6,true),pos);
});
