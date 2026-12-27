const test=require('node:test'),assert=require('node:assert/strict');
const {TRACKS,createStageMusic}=require('../stage-music.js');
class MockAudio{
 constructor(){this.paused=true;this.volume=0;this.currentTime=0;this.src='';this.calls=0;this.loads=0;this.listeners={};this.reject=false;}
 load(){this.loads++;this.currentTime=0;}
 addEventListener(k,f){this.listeners[k]=f}
 pause(){this.paused=true}
 play(){this.calls++;if(this.reject)return Promise.reject(Error('NotAllowedError'));this.paused=false;return Promise.resolve();}
}
const flush=()=>new Promise(r=>setImmediate(r));
test('five distinct original arrangements and tempos, each uses the same decoder',async()=>{
 let count=0;const a=new MockAudio(),m=createStageMusic({makeAudio:()=>{count++;return a}});
 assert.equal(new Set(TRACKS.map(t=>t.file)).size,5);
 for(let i=0;i<5;i++){
  m.sync({currentStage:i,playing:true,now:1000+100*i});await flush();
  assert(a.src.endsWith(TRACKS[i].file));assert(!a.paused);assert(a.loop);assert.equal(m.status().stage,i);
 }
 assert.equal(count,1);assert.equal(a.loads,5);
});
test('pause, resume, hide and disable retain track position; new quest rewinds',async()=>{
 const a=new MockAudio(),m=createStageMusic({makeAudio:()=>a});
 m.sync({currentStage:2,playing:true,now:1000});await flush();a.currentTime=12.7;
 m.sync({playing:false,now:1200});assert(a.paused);assert.equal(a.currentTime,12.7);
 m.sync({currentStage:2,playing:true,now:1600});await flush();assert(!a.paused);assert.equal(a.currentTime,12.7);
 m.sync({currentStage:2,playing:true,musicEnabled:false,now:1800});assert(a.paused);assert.equal(a.currentTime,12.7);
 m.reset(0);assert(a.paused);assert.equal(a.currentTime,0);assert(a.src.endsWith(TRACKS[0].file));
});
test('guide narration lowers, then restores music volume; clear phase fades out',async()=>{
 const a=new MockAudio(),m=createStageMusic({makeAudio:()=>a});
 for(let i=0;i<20;i++)m.sync({playing:true,volume:.7,now:1000+i*100});await flush();
 assert(a.volume>.68);
 for(let i=0;i<20;i++)m.sync({playing:true,volume:.7,speaking:true,now:3000+i*100});
 assert(a.volume<.25&&a.volume>.22);
 for(let i=0;i<20;i++)m.sync({playing:true,volume:.7,now:5000+i*100});
 assert(a.volume>.68);
 for(let i=0;i<20;i++)m.sync({playing:true,volume:.7,phase:'clear',elapsed:8,phaseDuration:8,now:7000+i*100});
 assert(a.volume<.015);
});
test('autoplay denial waits for a trusted unlock instead of retrying each frame',async()=>{
 const a=new MockAudio(),m=createStageMusic({makeAudio:()=>a});a.reject=true;
 m.sync({playing:true,now:1000});await flush();assert(m.status().blocked);
 for(let i=0;i<100;i++)m.sync({playing:true,now:1100+i*16});assert.equal(a.calls,1);
 a.reject=false;m.unlock(0);await flush();assert(!a.paused);assert(!m.status().blocked);
});
test('silent priming does not play over the menu and error can fall back',async()=>{
 const a=new MockAudio(),m=createStageMusic({makeAudio:()=>a});
 m.unlock(0);m.sync({playing:false,now:1000});assert.equal(a.volume,0);
 await flush();assert(a.paused);assert.equal(a.currentTime,0);
 m.sync({playing:true,now:1200});await flush();a.listeners.error();assert(m.status().failed);
});
