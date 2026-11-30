/* Synthetic account UI rehearsal only; no credentials, storage or network. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5AccountPractice=a})(globalThis,function(){
'use strict';
function start(){return {devices:[{id:1,label:'Practice PC',current:true}],next:2,pendingUntil:null,recoveryReady:false}}
function apply(s,action,now=Date.now()){
 if(!s||!action||action.confirmed!==true||!Number.isSafeInteger(now))throw Error('Confirm the practice action');
 switch(action.kind){
 case 'invite':return {...s,pendingUntil:now+600000};
 case 'cancel':return {...s,pendingUntil:null};
 case 'redeem':if(s.pendingUntil===null||s.pendingUntil<=now)throw Error('Practice invitation is missing or expired');if(s.devices.length>=10)throw Error('Practice device limit reached');return {...s,pendingUntil:null,next:s.next+1,devices:[...s.devices,{id:s.next,label:'Practice device '+s.next,current:false}]};
 case 'revoke':if(!s.devices.some(d=>d.id===action.id&&!d.current))throw Error('Choose a different linked practice device');return {...s,devices:s.devices.filter(d=>d.id!==action.id)};
 case 'prepareRecovery':return {...s,recoveryReady:true};
 case 'recover':if(!s.recoveryReady)throw Error('Prepare a practice recovery first');return {...s,pendingUntil:null,recoveryReady:false,next:s.next+1,devices:[{id:s.next,label:'Practice replacement device',current:true}]};
 default:throw Error('Unknown practice action');
 }
}
return {start,apply};
});
