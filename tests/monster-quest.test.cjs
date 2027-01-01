const test=require('node:test'),assert=require('node:assert/strict');
const q=require('../monster-quest.js');
function advance(b,ids=[],matching=[],duration=16){
 const events=[];for(let t=0;t<duration;t+=.25){events.push(...q.stepQuest(b,.25,ids,matching));if(b.ended)break}
 return events
}
test('five distinct original worlds, each with intro, travel, obstacle, boss and celebration',()=>{
 assert.equal(q.STAGES.length,5);
 assert.equal(new Set(q.STAGES.map(s=>s.beast)).size,5);
 for(let stage=0;stage<5;stage++){
  const p=q.plan(stage);assert.equal(p[0].phase,'intro');assert.equal(p.at(-1).phase,'clear');
  const min=p.reduce((n,c)=>n+c.min,0);assert(min>=45&&min<60);
  assert.equal(p.filter(c=>c.phase==='travel').length,3);assert.equal(p.filter(c=>c.phase==='obstacle').length,3);
  assert(p.filter(c=>c.phase==='boss').length>=4);
  for(const c of p.filter(x=>x.kind))assert(q.CUES[c.kind]);
 }
});
for(let n=1;n<=4;n++)test(n+' player(s) complete all five stages cooperatively with automatic transitions',()=>{
 const b=q.createQuest(),ids=Array.from({length:n},(_,i)=>i),visited=new Set(),gems=[],events=[];
 let steps=0;while(!b.ended&&steps++<4000){visited.add(b.stage);const e=q.stepQuest(b,.25,ids,ids);events.push(...e);if(e.some(x=>x.type==='gem'))gems.push(b.stage)}
 assert(b.won,'final win');assert.deepEqual([...visited],[0,1,2,3,4]);assert.deepEqual(gems,[0,1,2,3,4]);assert.equal(b.gems.length,5);assert.equal(events.filter(e=>e.type==='stage').length,4);
 assert.equal(events.filter(e=>e.type==='victory').length,1);assert.equal(events.filter(e=>e.type==='team').length,n>1?51:0);
 assert.equal(events.filter(e=>e.type==='hit').length,n*51);
 assert(b.t>=240&&b.t<260);
 assert.deepEqual(q.stepQuest(b,1,ids,ids),[]);
});
test('Lumi guides a stalled boss after six seconds without granting a hit',()=>{
 const b=q.createQuest();advance(b,[0],[],4);assert.equal(q.cue(b).phase,'travel');
 const help=advance(b,[0],[],6);assert(help.some(e=>e.type==='guided'));assert.equal(b.actors[0].hits,0);
 advance(b,[0],[],30);assert.equal(q.cue(b).phase,'boss');
 const hp=b.hp;advance(b,[0],[],5.75);assert.equal(b.hp,hp);
 const done=advance(b,[0],[],.25);assert(done.some(e=>e.type==='guided'));assert.equal(b.hp,hp-1);
 assert(!done.some(e=>e.type==='hit'));assert.equal(b.actors[0].hits,0);
});
test('player leaves and another contributes without resizing health or duplicate credit',()=>{
 const b=q.createQuest();advance(b,[0,1,2,3],[],4);
 const e=advance(b,[0,1,2,3],[0,1,1,3],2);
 assert.equal(e.filter(x=>x.type==='hit').length,3);
 assert.equal(b.credited.size,3);
 advance(b,[0,1],[0,1],2);assert.equal(b.actors[0].hits,1);assert.equal(b.actors[1].hits,1);
 assert.equal(b.at,2);assert.equal(b.max,4);
});
function sample(actor,kind,frames,{elapsed=2,pose=true,target=null}={}){
 let got=false;
 frames.forEach((f,i)=>{
  const stamp=1000+i*250;
  const [x,y,hx,hy]=f;
  const joints={0:{x,y:y-44},11:{x:x-35,y},12:{x:x+35,y},15:{x:hx,y:hy},16:{x:x+50,y:y+40}};
  got=q.observe(actor,kind,{pose:pose?{joints}:null,hands:[{x:hx,y:hy}],now:stamp,stamp,target,elapsed:elapsed+i*.25})||got;
 });
 return got;
}
test('cue recognizers accept safe representative gestures, with one-hand fallback',()=>{
 const actor=()=>q.createQuest().actors[0],basic=[480,240,460,250];
 assert(sample(actor(),'wave',[basic,[480,240,505,250],[480,240,460,255],[480,240,510,260]]));
 assert(sample(actor(),'duck',[basic,[480,270,460,275],[480,280,460,285]]));
 assert(sample(actor(),'leanLeft',[basic,[450,240,430,250],[430,240,410,250]]));
 assert(sample(actor(),'leanRight',[basic,[510,240,490,250]]));
 assert(sample(actor(),'freeze',Array.from({length:6},()=>basic)));
 assert(sample(actor(),'spring',[basic,[480,215,460,165]]));
 assert(sample(actor(),'up',[basic,[480,240,463,185]]));
 assert(sample(actor(),'tap',[basic,[480,240,520,240]],{target:{x:520,y:240,r:25}}));
 assert(sample(actor(),'rotate',[basic,[480,240,500,260],[480,240,520,300],[480,240,475,315]]));
 assert(sample(actor(),'push',[basic,[480,240,530,255]]));
 assert(sample(actor(),'march',[basic,[480,240,460,290],[480,240,460,240]]));
 assert(sample(actor(),'wave',[basic,[480,240,510,255],[480,240,450,260]],{pose:false,elapsed:8}));
});
test('stale landmarks, stationary hands and missing input never create fake attack hits',()=>{
 const a=q.createQuest().actors[0];
 assert(!q.observe(a,'push',{hands:[{x:480,y:250}],stamp:1000,now:2000,elapsed:10}));
 assert(!q.observe(a,'push',{hands:[],stamp:1000,now:1000,elapsed:10}));
 assert(!sample(a,'push',Array.from({length:9},()=>[480,240,460,250]),{elapsed:10}));
 assert(!q.observe(a,'tap',{hands:[{x:10,y:10}],stamp:5000,now:5000,elapsed:5,target:{x:500,y:250,r:24}}));
});
