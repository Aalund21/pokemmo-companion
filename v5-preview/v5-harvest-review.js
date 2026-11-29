/* Reviewed harvest messages. No OCR, player names or raw screenshots stored. */
const V5HarvestReview=(function(){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function parse(text,items=[]){
 if(typeof text!=='string'||text.length>300)throw Error('Enter one reviewed harvest notification');
 const m=/^.{1,80}?\s+picked\s+([1-9]\d{0,3})\s+([\p{L}\p{N}][\p{L}\p{N} '\-]{0,79} Berry)\.$/iu.exec(text.trim());
 if(!m)throw Error('Expected a notification such as: Player picked 5 Chesto Berry.');
 const berry=m[2].trim(),matches=items.filter(x=>norm(x.name)===norm(berry)&&Number.isSafeInteger(x.id)&&x.id>=0);
 return {quantity:Number(m[1]),berry:matches.length===1?matches[0].name:berry,itemId:matches.length===1?matches[0].id:null};
}
function record(input,items,now=Date.now()){
 const result=parse(input.text,items),session=String(input.session??'').trim(),event=String(input.event??'').trim(),region=String(input.region??'').trim(),location=String(input.location??'').trim(),at=Number(input.at);
 if(!session||session.length>80||!event||event.length>80||!region||region.length>80||!location||location.length>120||!Number.isFinite(at)||at<=0||at>now||input.confirmed!==true)throw Error('Confirm a distinct harvest event, source reference, place and actual time');
 return {...result,session,event,region,location,at,method:'Reviewed notification'};
}
function append(rows,r){
 if(!Array.isArray(rows)||rows.length>=2000)throw Error('Export and clear older observations before adding more');
 if(rows.some(x=>x.session===r.session&&x.event===r.event))throw Error('This event reference was already recorded; repeated frames are not extra harvests');
 return [...rows,r];
}
function summary(rows){
 const by=new Map();for(const r of rows){const key=JSON.stringify([r.region,r.location,norm(r.berry)]),old=by.get(key)||{region:r.region,location:r.location,berry:r.berry,quantity:0,events:0};old.quantity+=r.quantity;old.events++;by.set(key,old)}
 return {events:rows.length,quantity:rows.reduce((n,r)=>n+r.quantity,0),groups:[...by.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.location.localeCompare(b.location)||a.berry.localeCompare(b.berry))};
}
return {parse,record,append,summary};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5HarvestReview;
