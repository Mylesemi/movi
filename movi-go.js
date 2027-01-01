/* MOVI GO! Episode 1. The local Ember Charge recording loops every 64 beats.
   Cue durations are musical beats, independent of pose model throughput. */
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./monster-quest.js'));
 else root.MoviGo=build(root.MoviMonsterQuest);
})(typeof window==='undefined'?globalThis:window,function(MQ){
 'use strict';
 const beat=60/146, span=beat*12;
 const moves={
  wave:'손을 흔들어!', march:'제자리에서 씩씩하게!', wide:'팔을 활짝 펴!', duck:'몸을 쏙 숙여!',
  leanLeft:'← 이쪽으로 기울여!', leanRight:'이쪽으로 기울여! →', climb:'번갈아 위로 쭉쭉!',
  spring:'만세! 위로 쑥!', row:'양옆으로 노를 저어!', freeze:'쉿! 얼음!', shield:'팔을 모아 방패!',
  push:'앞으로 쭉!', up:'두 손 번쩍!', dance:'마음대로 춤춰!', rotate:'손으로 빙글빙글!'
 };
 const scenes=[
  ['새벽 해변','루미야, 안녕!',[
    ['wave','안녕! 나는 루미야. 손을 흔들어 줘!'],['wide','섬이 뜨거워졌어! 날개를 활짝 펴!'],
    ['up','드래곤을 도와주자. 두 손 번쩍!'],['march','나랑 같이 출발! 제자리에서 달려!']]],
  ['바람 숲','정글을 달려!',[
    ['march','하나 둘, 하나 둘! 팔도 힘차게!'],['wave','나뭇잎을 손으로 걷어 줘!'],['march','다시 달리자!'],
    ['duck','앗, 나뭇가지! 숙여!'],['leanLeft','왼쪽으로 살짝!'],['leanRight','이번엔 오른쪽!'],
    ['march','조금만 더 달려!'],['duck','또 온다! 아래로 쏙!'],['wide','팔을 펴고 다리를 건너자!'],['march','언덕이 보인다! 달려!']]],
  ['별빛 절벽','정상까지 쭉쭉!',[
    ['climb','덩굴이야! 한 손씩 위로 쭉쭉!'],['climb','왼손, 오른손, 번갈아 잡아!'],
    ['leanRight','돌이 굴러와! 오른쪽으로!'],['climb','꼭대기가 보여! 더 높이!'],['up','다 올라왔다! 만세!']]],
  ['화산 꼭대기','용암이 올라와!',[
    ['spring','우와, 용암이야! 두 손 번쩍!'],['shield','팔을 모아 불꽃을 막아!'],['spring','한 번 더 만세!']]],
  ['불꽃 강','배를 저어 가자!',[
    ['row','배를 탔어! 양옆으로 노를 저어!'],['row','영차! 영차!'],['leanLeft','왼쪽으로 돌아!'],
    ['row','힘을 모아서 영차!'],['duck','동굴 입구야! 숙여!'],['wide','도착! 팔을 벌려 균형을 잡아!']]],
  ['잠든 드래곤','살금살금 다가가!',[
    ['march','드래곤이 자고 있어. 살금살금!'],['freeze','쉿! 얼음!'],['march','땡! 조용히 걸어가자.'],['freeze','눈을 뜬다! 얼음!']]],
  ['드래곤 구출','불꽃을 식혀 줘!',[
    ['shield','드래곤이 너무 뜨겁대! 방패를 들어!'],['rotate','빙글빙글! 물방울을 모아!'],
    ['push','물대포 발사! 앞으로 쭉!'],['leanRight','불꽃이야! 오른쪽으로!'],['shield','방패를 만들어!'],
    ['push','다시 물대포 발사!'],['rotate','물방울을 크게 모아!'],['up','다 같이 만세! 무지개 충전!'],
    ['push','마지막 물대포! 발사!'],['wide','시원한 바람을 보내 줘! 팔을 활짝!']]],
  ['무지개 축제','섬에 비가 내려!',[
    ['dance','해냈어! 신나게 춤추자!'],['wave','드래곤도 같이 춤추네! 손 흔들어!'],
    ['dance','이번엔 네가 대장이야! 마음대로 춤춰!'],['rotate','손으로 무지개를 그려 봐!'],
    ['up','하나, 둘, 셋! 만세!'],['wave','다음 모험에서 만나! 안녕!']]]
 ];
 const plan=scenes.flatMap(([place,title,steps],scene)=>steps.map(([kind,voice],i)=>({
  scene,place,title,kind,voice,line:moves[kind],first:i===0,min:span,phase:scene===6?'boss':scene===7?'party':'travel'
 })));
 const duration=plan.length*span;
 const rolling=new Set(['march','wave','climb','row','dance','rotate','push']);
 function create(){
  const b=MQ.createQuest();
  return Object.assign(b,{go:true,plan,stage:2,energy:0,links:0,travel:0,boost:0,burst:0,
   lastHit:[-10,-10,-10,-10],teamLinked:false,shieldAt:-5,waterAt:-5,solved:0,assists:0});
 }
 function role(c,index,count){
  // Alternate the two halves of the group on the dragon's attack.
  return count>=2&&c.scene===6&&c.kind==='push'&&index%2===1?'shield':c.kind;
 }
 function step(b,dt,samples){
  if(b.ended||!Number.isFinite(dt)||dt<0)return [];
  const out=[], c=plan[b.at];
  if(b.needCue){out.push({type:'cue',c});b.needCue=false}
  b.t+=dt;b.elapsed=b.t-b.at*span;
  b.boost=Math.max(0,b.boost-dt*1.35);
  b.travel+=dt*(1+b.boost);
  const seen=new Set();
  for(const s of samples){
   const i=s.id,a=b.actors[i];if(!a||seen.has(i))continue;
   seen.add(i);
   const again=b.credited.has(i),kind=role(c,seen.size-1,samples.length);
   if(again&&(!rolling.has(kind)||b.t-b.lastHit[i]<beat*2))continue;
   const assist=c.kind!=='freeze'&&s.easy&&b.elapsed>span*.42;
   if(!MQ.observe(a,kind,{...s,elapsed:assist?3:b.elapsed}))continue;
   b.lastHit[i]=b.t;b.credited.add(i);a.hits++;b.energy++;b.boost=1.65;b.burst=b.t;
   if(kind==='shield')b.shieldAt=b.t;
   if(kind==='push')b.waterAt=b.t;
   out.push({type:'hit',i,again,kind});
   MQ.resetActorMotion(a);
  }
  if(!b.teamLinked&&seen.size>=2&&[...seen].every(i=>b.credited.has(i))){
   b.teamLinked=true;b.links++;b.flash=b.t+1.5;out.push({type:'team'});
  }
  if(b.elapsed>=span-1e-8){
   if(b.credited.size)b.solved++;else b.assists++;
   if(b.at===plan.length-1){b.ended=true;b.won=true;out.push({type:'finish'});return out}
   b.at++;b.elapsed=Math.max(0,b.t-b.at*span);b.needCue=true;b.credited.clear();b.teamLinked=false;
   b.actors.forEach(MQ.resetActorMotion);
  }
  return out;
 }
 return {beat,span,duration,plan,create,step,rolling,role};
});
