function fixtureZip(entries){
 const {deflateRawSync}=require('node:zlib'),local=[],central=[];let offset=0,size=0;
 function crc(data){let n=0xffffffff;for(const b of data){n^=b;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0)}return (n^0xffffffff)>>>0}
 for(const [name,value] of entries){
  const filename=Buffer.from(name),raw=Buffer.from(JSON.stringify(value)),zip=deflateRawSync(raw),sum=crc(raw),a=Buffer.alloc(30),b=Buffer.alloc(46);
  a.writeUInt32LE(0x04034b50);a.writeUInt16LE(20,4);a.writeUInt16LE(8,8);a.writeUInt32LE(sum,14);a.writeUInt32LE(zip.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(filename.length,26);
  b.writeUInt32LE(0x02014b50);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(8,10);b.writeUInt32LE(sum,16);b.writeUInt32LE(zip.length,20);b.writeUInt32LE(raw.length,24);b.writeUInt16LE(filename.length,28);b.writeUInt32LE(offset,42);
  local.push(a,filename,zip);central.push(b,filename);offset+=a.length+filename.length+zip.length;size+=b.length+filename.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(size,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,...central,end]);
}
module.exports={fixtureZip};
