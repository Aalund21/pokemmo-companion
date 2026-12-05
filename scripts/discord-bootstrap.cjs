'use strict';
// One-shot, explicit owner-approved setup. Never run automatically at website startup.
const structure={
 'OFFICIAL POKEMMO':['announcements','game-updates','official-events','server-status'],
 'LIVE WORLD TRACKING':['alphas','swarms','phenomena','legendaries','raid-rotations','tile-encounters'],
 'MARKET':['gtl-pricing','market-updates'],
 'COMPANION DEVELOPMENT':['development-updates','bug-reports','feature-requests','beta-testing','map-verification','deployment-status'],
 'COMMUNITY':['general','help-and-guides','suggestions']
};
async function setup({guild,request,apply=false}){
 if(!/^\d{17,20}$/.test(guild))throw Error('Invalid Discord guild ID');
 const rows=await request('GET','/guilds/'+guild+'/channels');
 if(!Array.isArray(rows))throw Error('Invalid channel list');
 const plan=[];
 for(const [category,names] of Object.entries(structure)){
  const categories=rows.filter(x=>x.type===4&&x.name===category);
  if(categories.length>1)throw Error('Duplicate category: '+category);
  let parent=categories[0]?.id;
  if(!parent){
   plan.push({action:'create category',name:category});
   if(apply){const c=await request('POST','/guilds/'+guild+'/channels',{name:category,type:4});if(!/^\d{17,20}$/.test(c?.id))throw Error('Invalid created category');parent=c.id;rows.push(c)}
  }
  for(const name of names){
   const same=rows.filter(x=>x.type===0&&x.name===name);
   if(same.some(x=>x.parent_id===parent&&parent))continue;
   if(same.length){plan.push({action:'review existing channel (not moved or duplicated)',name,category});continue}
   plan.push({action:'create text channel',name,category});
   if(apply){const c=await request('POST','/guilds/'+guild+'/channels',{name,type:0,parent_id:parent});if(!/^\d{17,20}$/.test(c?.id))throw Error('Invalid created channel');rows.push(c)}
  }
 }
 return plan;
}
function discordRequest(token,fetcher=fetch){
 if(typeof token!=='string'||!token||/\s/.test(token))throw Error('Set DISCORD_BOT_TOKEN securely');
 return async(method,route,body)=>{
  if(!/^\/guilds\/\d{17,20}\/channels$/.test(route)||!['GET','POST'].includes(method))throw Error('Unexpected Discord route');
  const response=await fetcher('https://discord.com/api/v10'+route,{method,redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error('Discord returned HTTP '+response.status+'; stop and review before retrying');
  return response.json();
 };
}
if(require.main===module){
 const apply=process.argv.includes('--apply');
 Promise.resolve().then(()=>setup({guild:process.env.DISCORD_GUILD_ID||'',request:discordRequest(process.env.DISCORD_BOT_TOKEN),apply})).then(rows=>console.log(JSON.stringify({mode:apply?'apply':'dry run',actions:rows},null,2))).catch(e=>{console.error(e.message);process.exitCode=1});
}
module.exports={structure,setup,discordRequest};
