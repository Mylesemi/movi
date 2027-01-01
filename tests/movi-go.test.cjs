const test=require('node:test'),assert=require('node:assert/strict');
const GO=require('../movi-go.js'),mq=require('../monster-quest.js');
const sample=(id,t,x=124,y=205)=>({id,now:t,stamp:t,hands:[{x,y}],easy:true});
test('48 cues cover 9 complete 64-beat loops, even at uneven frame rates',()=>{
 const b=GO.create(),events=[];
 for(let n=0;n<4000&&!b.ended;n++)events.push(...GO.step(b,[.043,.2,.07][n%3],[]));
 assert.equal(GO.duration/GO.beat,576);assert.equal(b.at,47);assert(b.ended);
 assert.equal(events.filter(e=>e.type==='cue').length,48);
 assert.equal(new Set(GO.plan.map(c=>c.scene)).size,8);
 assert.equal(events.filter(e=>e.type==='finish').length,1);
 assert.equal(b.assists,48);assert.equal(b.energy,0);assert.equal(b.solved,0);
 assert(b.t-GO.duration<.21);assert.deepEqual(GO.step(b,.2,[]),[]);
});
test('motion during the first second is retained and fresh waves can score again',()=>{
 const b=GO.create();for(let n=0;n<30;n++)GO.step(b,.1,[sample(0,n*100,n%2?80:163)]);
 assert(b.energy>=2&&b.energy<=4);
 const a=mq.createQuest().actors[0];
 const duck=(y,stamp)=>mq.observe(a,'duck',{pose:{joints:{0:{x:240,y}}},now:stamp,stamp,elapsed:stamp/1000});
 assert(!duck(115,0));assert(duck(150,300));
});
test('a family can link once per cue and no one is required to stay',()=>{
 for(const n of [1,2,3,4]){
  const b=GO.create();
  for(let k=0;k<20;k++)GO.step(b,.1,Array.from({length:n},(_,i)=>sample(i,k*100,k%2?110:200)));
  assert.equal(b.links,n>1?1:0);assert.equal(b.credited.size,n);
  for(let k=0;k<32;k++)GO.step(b,.1,[]);
  assert.equal(b.at,1);assert.equal(b.credited.size,0);
 }
});
test('moving hands cannot pass freeze via assist, steady ones can',()=>{
 const b=GO.create();b.at=29;b.t=b.at*GO.span;
 for(let i=0;i<33;i++)GO.step(b,.1,[sample(0,i*100,100+i%2*60)]);
 assert.equal(b.energy,0);
 for(let i=33;i<45;i++)GO.step(b,.1,[sample(0,i*100,110)]);
 assert.equal(b.energy,1);
});
test('water cannon and shield cooperate at the same time',()=>{
 const b=GO.create();b.at=34;b.t=b.at*GO.span;
 for(let i=0;i<3;i++)GO.step(b,.1,[sample(0,i*100,120+i*57),{...sample(1,i*100),hands:[{x:440,y:222},{x:452,y:221}]}]);
 assert.equal(b.links,1);assert(b.waterAt>0&&b.shieldAt>0);
});
test('music stays on beat after drift, freeze, pause and mode changes',()=>{
 const a={readyState:4,paused:true,currentTime:0,pause(){this.paused=true},play(){this.paused=false}};
 const m=require('../stage-music.js').createStageMusic({makeAudio:()=>a});
 m.sync({currentStage:2,playing:true,quiet:true,transport:65*GO.beat});assert(a.muted);assert(Math.abs(a.currentTime-GO.beat)<1e-6);
 m.sync({playing:false});assert(a.paused);
 m.sync({currentStage:2,playing:true,transport:7});assert(!a.muted);assert.equal(a.currentTime,7);
});
