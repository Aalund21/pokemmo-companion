/* Test harness only. */
'use strict';
window.createTestClient=(token=null)=>V5SyncClient.localClient(location.origin,{token,browserTest:true});
