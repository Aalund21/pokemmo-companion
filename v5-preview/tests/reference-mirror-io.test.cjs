'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{syncMirror}=require('../tools/reference-mirror-io.cjs');
test('shared mirror CLI checks byte equality without mutation and rejects unsupported arguments',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reference-mirror-'));
 const target=path.join(dir,'mirror.js'),expected='record\n',script='sync-reference.cjs';
 try{
  a.equal(syncMirror(target,expected,['--check'],script),false);a.equal(fs.existsSync(target),false);
  a.equal(syncMirror(target,expected,[],script),true);a.equal(fs.readFileSync(target,'utf8'),expected);
  a.equal(syncMirror(target,expected,['--check'],script),true);a.equal(syncMirror(target,'changed',['--check'],script),false);
  a.equal(syncMirror(target,'changed',['--bad'],script),false);a.equal(fs.readFileSync(target,'utf8'),expected);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
