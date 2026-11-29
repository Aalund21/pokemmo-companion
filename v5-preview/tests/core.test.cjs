const test=require('node:test');const assert=require('node:assert/strict');const c=require('../v5-core.js');
const p=(id,over={})=>({object_id:id,species_id:9999,species_name:'Synthetic test',ivs:'31/0/1/2/3/4',evs:'0/252/0/0/0/252',...over});
test('deduplicate by string identity and prefer party location',()=>{const v=c.owned({accountPC:[p('9007199254740993'),p('9007199254740994')],pc:[p('9007199254740993')],party:[p('9007199254740993')]});assert.equal(v.records.length,2);assert.equal(v.duplicates,2);assert.equal(v.records[0].location,'party');assert.deepEqual(v.records[0].locations,['accountPC','pc','party']);});
test('reject invalid records without partial import',()=>{assert.throws(()=>c.owned({pc:[p('1',{ivs:'32/0/0/0/0/0'})],accountPC:[],party:[]}));assert.throws(()=>c.owned({pc:[p('1',{evs:'252/252/252/0/0/0'})],accountPC:[],party:[]}));assert.throws(()=>c.owned({pc:[p('1')],accountPC:[p('1',{species_id:12})],party:[]}));});
test('EV finder respects region, purity and horde flags',()=>{const loc={region_name:'Test',location_name:'Test field',is_horde_5x:true,is_horde_3x:false};const a={name:'Synthetic',obtainable:true,yields:{ev_attack:2},locations:[loc]};const b={...a,name:'Mixed',yields:{ev_attack:2,ev_hp:1}};assert.equal(c.evSpots([a,b],'attack','Test').length,1);assert.equal(c.evSpots([a,b],'attack','Test')[0].total,10);assert.equal(c.evSpots([a,b],'attack','Other').length,0);assert.equal(c.evSpots([a,b],'attack','Test',true,false).length,2);});
test('invalid ZIP and unsupported JSON fail',async()=>{await assert.rejects(c.unzipSelected(new Uint8Array(50)));await assert.rejects(c.parseFile({name:'bad.json',size:2,text:async()=> '[]'}));});

test('ZIP parser rejects mismatched local headers and ignores inherited object keys',async()=>{
 const name=Buffer.from('info/items.json'),raw=Buffer.from('[{"id":1,"name":"Synthetic","desc":"Test","icon_id":0}]');
 function zip(name,raw){const local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);let crc=0xffffffff;for(const b of raw){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0;
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt32LE(crc,14);local.writeUInt32LE(raw.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);
 central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt32LE(crc,16);central.writeUInt32LE(raw.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(name.length,28);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(46+name.length,12);end.writeUInt32LE(30+name.length+raw.length,16);return Buffer.concat([local,name,raw,central,name,end])}
 const good=zip(name,raw);assert.equal((await c.unzipSelected(good)).items[0].name,'Synthetic');
 const method=Buffer.from(good);method.writeUInt16LE(8,8);await assert.rejects(c.unzipSelected(method),/Inconsistent ZIP local header/);
 const path=Buffer.from(good);path[30]=120;await assert.rejects(c.unzipSelected(path),/Inconsistent ZIP local header/);
 const sizes=Buffer.from(good);sizes.writeUInt32LE(1,22);await assert.rejects(c.unzipSelected(sizes),/Inconsistent ZIP local sizes/);
 await assert.rejects(c.unzipSelected(zip(Buffer.from('constructor'),raw)),/No supported structured data/);
 await assert.rejects(c.parseFile({name:'bad.json',size:6,text:async()=>'[null]'}),/Unsupported JSON export/);
});
