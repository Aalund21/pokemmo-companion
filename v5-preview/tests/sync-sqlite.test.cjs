const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{openSync}=require('../sync-sqlite.cjs'),P=require('../v5-portable.js');
test('durable encrypted snapshots, isolated accounts, stale CAS, durable revocation and tombstone',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-sync-')),file=path.join(dir,'sync.sqlite');let x,y;
 try{
 x=openSync(file);const pc=x.provision('Synthetic PC'),phone=x.addDevice(pc.token,'Synthetic phone'),other=x.provision('Other synthetic account');
 const pass='synthetic passphrase only',env=await P.seal({synthetic:'profile'},pass);
 x.write(pc.token,0,env);y=openSync(file);a.deepEqual(await P.unseal(y.get(phone.token).snapshot,pass),{synthetic:'profile'});a.equal(y.get(other.token).snapshot,null);
 a.throws(()=>y.write(phone.token,0,env),{code:'CONFLICT'});a.throws(()=>y.revoke(other.token,phone.deviceId),{code:'NOT_FOUND'});
 const rotated=y.rotate(phone.token);a.throws(()=>x.get(phone.token),{code:'UNAUTHORIZED'});x.revoke(pc.token,rotated.deviceId);a.throws(()=>y.get(rotated.token),{code:'UNAUTHORIZED'});
 x.write(pc.token,1,null);x.close();x=null;y.close();y=null;x=openSync(file);a.equal(x.get(pc.token).version,2);a.equal(x.get(pc.token).snapshot,null);a.throws(()=>x.write(pc.token,1,env),{code:'CONFLICT'});a.throws(()=>x.get(rotated.token),{code:'UNAUTHORIZED'});a.ok(!fs.readFileSync(file).includes(Buffer.from(pc.token)));
 }finally{x?.close();y?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('failed provisioning rolls back, device bounds, expiry and file permissions',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-sync-')),file=path.join(dir,'sync.sqlite');let s,now=1000;
 try{s=openSync(file,{clock:()=>now,maxAccounts:1,maxDevices:1,tokenLifetime:100});a.throws(()=>s.provision(''),{code:'INVALID'});const p=s.provision('Synthetic device');a.throws(()=>s.provision('Other'),{code:'LIMIT'});a.throws(()=>s.addDevice(p.token,'Other'),{code:'LIMIT'});now=1100;a.throws(()=>s.get(p.token),{code:'UNAUTHORIZED'});s.close();s=null;if(process.platform!=='win32'){fs.chmodSync(file,0o644);a.throws(()=>openSync(file),{code:'INVALID'})}}
 finally{s?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
