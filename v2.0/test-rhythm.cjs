const fs=require('fs'),vm=require('vm'),assert=require('assert');const ctx=vm.createContext({console,Math});vm.runInContext(fs.readFileSync(__dirname+'/rhythm.js','utf8')+`
let checks=0;function ok(v,m){checks++;if(!v)throw Error(m)}
for(let level=1;level<=5;level++)for(const meter of Object.keys(RM)){if(level===1&&meter==='7/8')continue;for(let i=0;i<100;i++){const bars=rGenerate(level,meter,6);ok(bars,'generated '+level+' '+meter);for(const bar of bars){ok(rsum(bar)===RM[meter].reduce((a,b)=>a+b,0),'full bar');ok(bar.every(id=>RVAL[id][1]<=level||meter==='6/8'&&id==='dq'),'level');ok(rEvents([bar]).some(e=>!e.rest&&!e.silent),'onset');}const ev=rEvents(bars);ok(ev.every((e,i)=>!i||e.t>=ev[i-1].t),'ordered');ok(!rNotation(ev,t=>t).includes('NaN'),'notation');}}
for(const ids of [['q'],['e'],['s'],['t'],['five'],['seven'],['h','q'],['rw','w']]){const bars=rGenerate(5,'4/4',4,ids);ok(bars&&bars.every(bar=>bar.every(x=>ids.includes(x))&&rsum(bar)===480),'custom '+ids)}
ok(!rGenerate(5,'3/4',1,['w']),'invalid custom');ok(!rGenerate(5,'4/4',1,['rq']),'rest only');
const t=[0,.5,1,1.5].map(time=>({time}));
ok(rScore(t,[0,.5,1,1.5],.1).score===100,'perfect');ok(rScore(t,[0,.5,1],.1).miss===1,'missing');ok(rScore(t,[0,.25,.5,1,1.5],.1).extra===1,'extra');ok(rScore(t,[0,.43,1.07,1.5],.1).early===1,'early');ok(rScore(t,[0,.43,1.07,1.5],.1).late===1,'late');
console.log(JSON.stringify({rhythmChecks:checks}));`,ctx);
