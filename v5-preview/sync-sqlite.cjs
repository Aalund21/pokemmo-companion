/* Transactional SQLite protocol prototype. No HTTP listener; never stores raw tokens.
 * Database directory must be operator-controlled and private. Node 22+ node:sqlite.
 * Do not deploy this prototype without enrollment, recovery, quotas, rate limiting and security review. */
'use strict';
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),{validateEnvelope}=require('./sync-protocol.cjs');
const fail=(code,message)=>{const e=new Error(message);e.code=code;throw e};
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const opaque=()=>crypto.randomBytes(32).toString('base64url');
function label(v){if(typeof v!=='string'||!v.trim()||v.length>80||/[\x00-\x1f\x7f]/.test(v))fail('INVALID','Invalid device label');return v.trim()}
function openSync(file,{clock=Date.now,maxAccounts=100,maxDevices=10,tokenLifetime=30*86400000}={}){
 if(typeof file!=='string'||!path.isAbsolute(file)||!Number.isSafeInteger(maxAccounts)||maxAccounts<1||maxAccounts>10000||!Number.isSafeInteger(maxDevices)||maxDevices<1||maxDevices>100||!Number.isSafeInteger(tokenLifetime)||tokenLifetime<1||tokenLifetime>365*86400000)fail('INVALID','Invalid storage options');
 // Fail closed on non-private directories/files, rather than chmod an unknown existing path.
 const parent=fs.lstatSync(path.dirname(file));if(!parent.isDirectory()||parent.isSymbolicLink()||(process.platform!=='win32'&&(parent.mode&0o077)))fail('INVALID','Use a private database directory');
 if(!fs.existsSync(file)){const fd=fs.openSync(file,'wx',0o600);fs.closeSync(fd)}
 const stat=fs.lstatSync(file);if(!stat.isFile()||stat.isSymbolicLink()||(process.platform!=='win32'&&(stat.mode&0o077)))fail('INVALID','Use a private regular database file');
 const db=new DatabaseSync(file);
 try{
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=DELETE;');
 db.exec('CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0), snapshot TEXT, updated_at INTEGER); CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, label TEXT NOT NULL, digest TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS devices_account ON devices(account_id);');
 }catch(e){db.close();throw e}
 function now(){const t=clock();if(!Number.isSafeInteger(t)||t<0||!Number.isSafeInteger(t+tokenLifetime))fail('INVALID','Invalid clock');return t}
 function tx(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 function auth(token){if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))fail('UNAUTHORIZED','Unauthorized');const d=db.prepare('SELECT id,account_id,label,created_at,expires_at FROM devices WHERE digest=?').get(hash(token));if(!d||d.expires_at<=now())fail('UNAUTHORIZED','Unauthorized');return d}
 function mint(accountId,name){name=label(name);if(db.prepare('SELECT count(*) AS n FROM devices WHERE account_id=?').get(accountId).n>=maxDevices)fail('LIMIT','Device limit reached; revoke an old device');const token=opaque(),deviceId=crypto.randomUUID(),createdAt=now(),expiresAt=createdAt+tokenLifetime;db.prepare('INSERT INTO devices(id,account_id,label,digest,created_at,expires_at) VALUES(?,?,?,?,?,?)').run(deviceId,accountId,name,hash(token),createdAt,expiresAt);return {accountId,deviceId,token,expiresAt}}
 function provision(name){return tx(()=>{if(db.prepare('SELECT count(*) AS n FROM accounts').get().n>=maxAccounts)fail('LIMIT','Account capacity reached');const accountId=crypto.randomUUID();db.prepare('INSERT INTO accounts(id) VALUES(?)').run(accountId);return mint(accountId,name)})}
 function addDevice(token,name){return tx(()=>mint(auth(token).account_id,name))}
 function listDevices(token){return tx(()=>{const d=auth(token);return db.prepare('SELECT id,label,created_at,expires_at FROM devices WHERE account_id=? ORDER BY created_at,id').all(d.account_id).map(x=>({deviceId:x.id,name:x.label,createdAt:x.created_at,expiresAt:x.expires_at,current:x.id===d.id}))})}
 function revoke(token,deviceId){return tx(()=>{const d=auth(token);if(d.id===deviceId)fail('INVALID','Revoke this device from another authorized device');const r=db.prepare('DELETE FROM devices WHERE id=? AND account_id=?').run(deviceId,d.account_id);if(r.changes!==1)fail('NOT_FOUND','Device not found');return true})}
 function rotate(token){return tx(()=>{const d=auth(token),next=opaque(),expiresAt=now()+tokenLifetime;db.prepare('UPDATE devices SET digest=?,expires_at=? WHERE id=? AND account_id=?').run(hash(next),expiresAt,d.id,d.account_id);return {accountId:d.account_id,deviceId:d.id,token:next,expiresAt}})}
 function get(token){return tx(()=>{const d=auth(token),a=db.prepare('SELECT version,snapshot,updated_at FROM accounts WHERE id=?').get(d.account_id);return {version:a.version,updatedAt:a.updated_at,snapshot:a.snapshot===null?null:validateEnvelope(JSON.parse(a.snapshot))}})}
 function write(token,expectedVersion,snapshot){return tx(()=>{const d=auth(token);if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0)fail('INVALID','Expected version required');const a=db.prepare('SELECT version FROM accounts WHERE id=?').get(d.account_id);if(a.version!==expectedVersion)fail('CONFLICT','Snapshot changed; review remote version before replacing');if(a.version>=Number.MAX_SAFE_INTEGER)fail('LIMIT','Version limit');const validated=snapshot===null?null:validateEnvelope(snapshot),updatedAt=now();const r=db.prepare('UPDATE accounts SET version=version+1,snapshot=?,updated_at=? WHERE id=? AND version=?').run(validated===null?null:JSON.stringify(validated),updatedAt,d.account_id,expectedVersion);if(r.changes!==1)fail('CONFLICT','Snapshot changed');return {version:expectedVersion+1,updatedAt,deleted:validated===null}})}
 return {provision,addDevice,listDevices,revoke,rotate,get,write,close:()=>db.close()};
}
module.exports={openSync};
