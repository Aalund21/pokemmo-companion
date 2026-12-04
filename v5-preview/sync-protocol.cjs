/* Offline protocol prototype; deliberately not wired to HTTP or deployed.
 * Random bearer credentials, account isolation and encrypted snapshot CAS.
 * In-memory storage is for test use only. Never persist raw bearer tokens. */
'use strict';
const crypto=require('node:crypto');
const MAX_CIPHER=16*1024*1024+16;
const fail=(code,message)=>{const e=new Error(message);e.code=code;throw e};
const opaque=()=>crypto.randomBytes(32).toString('base64url');
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const id=()=>crypto.randomUUID();
function label(v){if(typeof v!=='string'||!v.trim()||v.length>80||/[\x00-\x1f\x7f]/.test(v))fail('INVALID','Invalid device label');return v.trim()}
function encoded(v,max,exact){if(typeof v!=='string'||v.length>Math.ceil(max/3)*4||v.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(v))fail('INVALID','Invalid encrypted encoding');const b=Buffer.from(v,'base64');if(b.toString('base64')!==v||b.length>max||exact!==undefined&&b.length!==exact)fail('INVALID','Invalid encrypted size');return b.length}
function validateEnvelope(v){
 const keys=['format','version','kdf','cipher','salt','iv','ciphertext'];
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k))||v.format!=='pokemmo-v5-encrypted'||v.version!==1||v.kdf!=='PBKDF2-SHA256-310000'||v.cipher!=='AES-256-GCM')fail('INVALID','Unsupported encrypted snapshot');
 encoded(v.salt,16,16);encoded(v.iv,12,12);if(encoded(v.ciphertext,MAX_CIPHER)<16)fail('INVALID','Invalid ciphertext');
 return Object.fromEntries(keys.map(k=>[k,v[k]]));
}
function createMemorySync({clock=Date.now,maxAccounts=100,maxDevices=10,tokenLifetime=30*86400000}={}){
 const accounts=new Map(),credentials=new Map();
 function now(){const t=clock();if(!Number.isSafeInteger(t)||t<0)fail('INVALID','Invalid clock');return t}
 function mint(a,name){name=label(name);if(a.devices.size>=maxDevices)fail('LIMIT','Device limit reached; revoke an old device');const token=opaque(),deviceId=id(),createdAt=now(),expiresAt=createdAt+tokenLifetime;const record={deviceId,name,createdAt,expiresAt,digest:hash(token)};a.devices.set(deviceId,record);credentials.set(record.digest,{accountId:a.accountId,deviceId});return {accountId:a.accountId,deviceId,token,expiresAt}}
 function auth(token){if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))fail('UNAUTHORIZED','Unauthorized');const entry=credentials.get(hash(token)),a=entry&&accounts.get(entry.accountId),d=a?.devices.get(entry.deviceId);if(!d||d.expiresAt<=now())fail('UNAUTHORIZED','Unauthorized');return {a,d}}
 // Trusted operator provisioning only. No public registration endpoint.
 function provision(name){name=label(name);if(accounts.size>=maxAccounts)fail('LIMIT','Account capacity reached');const a={accountId:id(),devices:new Map(),version:0,snapshot:null,updatedAt:null};const result=mint(a,name);accounts.set(a.accountId,a);return result}
 function addDevice(token,name){return mint(auth(token).a,name)}
 function listDevices(token){const {a,d}=auth(token);return [...a.devices.values()].map(({deviceId,name,createdAt,expiresAt})=>({deviceId,name,createdAt,expiresAt,current:deviceId===d.deviceId}))}
 function revoke(token,deviceId){const {a,d}=auth(token),target=a.devices.get(deviceId);if(!target)fail('NOT_FOUND','Device not found');if(target===d)fail('INVALID','Revoke this device from another authorized device');credentials.delete(target.digest);a.devices.delete(deviceId);return true}
 function rotate(token){const {a,d}=auth(token),next=opaque(),digest=hash(next);credentials.delete(d.digest);d.digest=digest;d.expiresAt=now()+tokenLifetime;credentials.set(digest,{accountId:a.accountId,deviceId:d.deviceId});return {accountId:a.accountId,deviceId:d.deviceId,token:next,expiresAt:d.expiresAt}}
 function get(token){const {a}=auth(token);return {version:a.version,updatedAt:a.updatedAt,snapshot:a.snapshot?{...a.snapshot}:null}}
 function snapshotStatus(token){const {a}=auth(token);return {version:a.version,updatedAt:a.updatedAt,hasSnapshot:a.snapshot!==null}}
 function write(token,expectedVersion,snapshot){const {a}=auth(token);if(!Number.isSafeInteger(expectedVersion)||expectedVersion<0)fail('INVALID','Expected version required');if(expectedVersion!==a.version)fail('CONFLICT','Snapshot changed; review remote version before replacing');if(a.version>=Number.MAX_SAFE_INTEGER)fail('LIMIT','Version limit');const validated=snapshot===null?null:validateEnvelope(snapshot);a.version++;a.updatedAt=now();a.snapshot=validated;return {version:a.version,updatedAt:a.updatedAt,deleted:validated===null}}
 return {provision,addDevice,listDevices,revoke,rotate,get,snapshotStatus,write};
}
module.exports={createMemorySync,validateEnvelope};
