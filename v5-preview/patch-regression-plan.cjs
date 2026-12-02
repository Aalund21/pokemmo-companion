/* Developer-only static regression selection; does not run, modify, or deploy code. */
const fs=require('node:fs'),path=require('node:path'),A=require('./v5-patch-review.js');
const file=process.argv[2];
if(!file){console.error('Usage: node patch-regression-plan.cjs <exported-review-plan.json>');process.exitCode=1}
else try{
 const plan=JSON.parse(fs.readFileSync(file,'utf8')),sources={};
 for(const name of fs.readdirSync(__dirname))if(/^[a-z0-9-]+\.js$/i.test(name))sources[name]=fs.readFileSync(path.join(__dirname,name),'utf8');
 for(const name of fs.readdirSync(path.join(__dirname,'tests')))if(/^[a-z0-9-]+\.test\.cjs$/i.test(name))sources['tests/'+name]=fs.readFileSync(path.join(__dirname,'tests',name),'utf8');
 const result=A.regressionCandidates(plan,sources);
 console.log(JSON.stringify(result,null,2));
 if(result.selected.length)console.log('Candidate command (from v5-preview): node --test '+result.selected.join(' '));
 console.log('Required full unit suite: node --test tests/*.test.cjs');
 console.log('Also run the existing browser smoke suite and applicable gameplay checks before release.');
}catch(err){console.error(err.message);process.exitCode=1}
