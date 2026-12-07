/* Offline PokeMMO guidance, not a catch calculator or game integration. */
const V5CatchBall=(function(){
 'use strict';
 const sources=[
  ['PokeMMO ball reference','https://forums.pokemmo.com/index.php?/topic/111967-pokemmo-item-dex-2nd-edition/'],
  ['PokeMMO Repeat Ball update','https://forums.pokemmo.com/index.php?/topic/159797-pokemmo-heartgoldsoulsilver-12082023/']
 ];
 function advise(input={}){
  const mode=input.mode??'wild';
  if(!['wild','alpha','roamer','safari','contest','special'].includes(mode))return {kind:'restricted',options:[],note:'Choose an encounter type. Special encounters may restrict the balls you can use.'};
  if(mode==='safari'||mode==='contest'||mode==='special')return {kind:'restricted',options:[],note:mode==='safari'?'Use the Safari Balls supplied by the area. Normal wild-battle picks do not apply.':mode==='contest'?'Use the balls supplied by the contest and follow its rules.':'Follow the encounter’s capture prompt. Raid, scripted, or event rules can differ from wild battles.'};
  const options=[],add=(ball,reason)=>options.push({ball,reason});
  if(input.stage==='opening')add('Quick Ball','Try it on turn 1, before using an attack or status move.');
  if(input.stage==='long')add('Timer Ball','Consider it after a long battle; its bonus grows as turns pass. Do not stall a risky target just to use one.');
  if(input.dark==='yes')add('Dusk Ball','Useful in a cave or at night in the game.');
  if(input.waterMethod==='yes')add('Dive Ball','Matches an encounter started while surfing, diving, or fishing. This is about how the encounter started, not its type.');
  if(input.netTarget==='yes')add('Net Ball','Matches a Water- or Bug-type target. Standing on water alone is not enough.');
  if(input.repeat==='yes')add('Repeat Ball','Prior catches of this exact species build its bonus. A single Pokédex check is not proof of a strong bonus.');
  add('Ultra Ball','A general fallback when no special condition is met or the right ball is out of stock.');
  if(mode==='wild')add('Great Ball or Poké Ball','Budget options for an easier target when another throw is safe.');
  return {kind:'advice',options,note:mode==='alpha'||mode==='roamer'
   ?'Bring backups. If the target can faint itself, flee, or end the battle, prioritize a safe throw over waiting. Check any encounter-specific restrictions before using a scarce ball.'
   :'When safe, lower HP and use a status move the target can actually receive. If it can faint itself or end the battle, do not stall.'};
 }
 return {advise,sources};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5CatchBall;
const V5CatchBallUI=(function(){
 'use strict';
 const choices=(name,label,values,initial)=>select(name,label,values,initial);
 const yn=(name,label,initial='unknown')=>choices(name,label,[['unknown','Not sure'],['yes','Yes'],['no','No']],initial);
 function results(form){
  const pick=V5CatchBall.advise(form);
  return '<p>'+esc(pick.note)+'</p>'+pick.options.map(x=>'<div class="vrow"><div><b>'+esc(x.ball)+'</b><small>'+esc(x.reason)+'</small></div></div>').join('');
 }
 function panel(types=[]){
  const names=Array.isArray(types)?types.filter(x=>typeof x==='string').map(x=>x.trim().toLowerCase()).filter(Boolean):[];
  const net=names.some(x=>x==='water'||x==='bug')?'yes':names.length?'no':'unknown';
  return card('Which Poké Ball should I use?',
    '<p>Compare options for this encounter. These are situational tips, not exact odds, stock checks, or a ranking by price.</p>'+
    '<form data-v5-catch-ball>'+grid(
      choices('mode','Encounter type',[['wild','Ordinary wild Pokémon'],['alpha','Wild Alpha'],['roamer','Roaming legendary'],['safari','Safari'],['contest','Catching contest with supplied balls'],['special','Raid / scripted / special capture']],'wild')+
      choices('stage','Battle stage',[['unknown','Not sure'],['opening','Turn 1'],['early','Already started'],['long','Long battle']],'unknown')+
      yn('netTarget','Target is Water or Bug type',net)+
      yn('dark','Cave or nighttime in-game')+
      yn('waterMethod','Encounter began surfing, diving, or fishing')+
      yn('repeat','You have caught this species many times')
    )+'<button type="submit">Recommend Poké Balls</button>'+
    '<div data-v5-catch-ball-results role="status" aria-live="polite">'+results({netTarget:net})+'</div></form>'+
    '<p>'+V5CatchBall.sources.map(([label,url])=>L(url,label)).join(' · ')+'</p>');
 }
 if(typeof document!=='undefined')document.addEventListener('submit',event=>{
  const form=event.target;
  if(!form.matches?.('form[data-v5-catch-ball]'))return;
  event.preventDefault();
  const out=form.querySelector('[data-v5-catch-ball-results]');
  if(out)out.innerHTML=results(Object.fromEntries(new FormData(form)));
 });
 return {panel};
})();
if(typeof renderers!=='undefined'&&typeof renderers['Hunting resources']==='function'){
 const previousHuntingResources=renderers['Hunting resources'];
 renderers['Hunting resources']=function(){return V5CatchBallUI.panel()+previousHuntingResources.apply(this,arguments);};
}
