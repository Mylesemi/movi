/* MOVI Rainbow Rescue — original, local, cooperative motion adventure.
   No image/identity or camera data is stored or sent. The engine takes only
   transient screen-space landmarks and is usable on a single hand fallback. */
(function(root,factory){
  const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MoviMonsterQuest=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const CUES={
    march:{icon:'👣',line:'제자리에서 팔을 씩씩하게!',voice:'제자리에서 팔을 앞뒤로 움직여요!',verb:'출발'},
    wave:{icon:'👋',line:'손을 좌우로 흔들어요!',voice:'손을 좌우로 크게 흔들어 봐요!',verb:'길 열기'},
    tap:{icon:'✋',line:'빛나는 표적을 손으로 톡!',voice:'빛나는 표적을 손으로 톡 터치해요!',verb:'표적'},
    duck:{icon:'⬇️',line:'무릎을 살짝 굽혀요!',voice:'무릎을 살짝 굽혀서 피해요!',verb:'숙이기'},
    leanLeft:{icon:'⬅️',line:'왼쪽으로 몸을 살짝 기울여요!',voice:'왼쪽으로 몸을 살짝 기울여요!',verb:'왼쪽'},
    leanRight:{icon:'➡️',line:'오른쪽으로 몸을 살짝 기울여요!',voice:'오른쪽으로 몸을 살짝 기울여요!',verb:'오른쪽'},
    freeze:{icon:'🧊',line:'얼음처럼 잠깐 멈춰요!',voice:'얼음처럼 잠깐 멈춰요!',verb:'멈춰'},
    spring:{icon:'⬆️',line:'까치발 또는 만세!',voice:'발꿈치를 살짝 들거나 손을 높이 들어요!',verb:'톡!'},
    shield:{icon:'🛡️',line:'가슴 앞에서 팔로 방패!',voice:'가슴 앞에 팔을 모아 방패를 만들어요!',verb:'방패'},
    rotate:{icon:'⚙️',line:'손으로 동그라미를 그려요!',voice:'한 손 또는 두 손으로 동그라미를 그려요!',verb:'돌리기'},
    up:{icon:'🙌',line:'손을 높이 올려요!',voice:'손을 머리 위로 높이 올려요!',verb:'충전'},
    push:{icon:'✨',line:'손을 앞으로 쭉 뻗어요!',voice:'손을 앞으로 쭉 뻗어요!',verb:'마법'},
    wide:{icon:'🦋',line:'팔을 편하게 펼쳐요!',voice:'팔을 양쪽으로 편하게 펼쳐요!',verb:'날개'}
  };
  const STAGES=[
    {name:'슬라임 숲',beast:'젤리 괴물',emoji:'🌳',gem:'🍀',tone:'#58d6a3',dark:'#124b37',accent:'#d9f98b',intro:'숲의 첫 번째 무지개 조각을 찾아요!',travel:['march','wave','tap'],obstacle:['duck','leanLeft','leanRight'],boss:['tap','push','tap','up']},
    {name:'얼음 동굴',beast:'눈덩이 왕',emoji:'❄️',gem:'❄️',tone:'#8bd7ff',dark:'#1b4678',accent:'#e3fbff',intro:'얼음 동굴의 길을 열고 눈덩이 왕을 만나러 가요!',travel:['march','wide','spring'],obstacle:['duck','freeze','leanLeft'],boss:['freeze','tap','shield','up']},
    {name:'화산 지대',beast:'용암 드래곤',emoji:'🌋',gem:'🔥',tone:'#fb9769',dark:'#672d39',accent:'#ffe4a1',intro:'뜨거운 용암을 피해 세 번째 빛을 찾아요!',travel:['march','spring','wave'],obstacle:['leanRight','spring','shield'],boss:['shield','push','spring','wide']},
    {name:'로봇 공장',beast:'고장난 거대 로봇',emoji:'🤖',gem:'⚙️',tone:'#aab8ff',dark:'#293269',accent:'#abffef',intro:'공장의 전원을 되살리고 로봇 친구를 도와요!',travel:['rotate','tap','march'],obstacle:['freeze','duck','leanRight'],boss:['rotate','tap','push','up']},
    {name:'무지개 성',beast:'거대 먹구름 괴물',emoji:'🌈',gem:'🌈',tone:'#e8a7ff',dark:'#492665',accent:'#ffe283',intro:'마지막 조각이에요! 가족의 힘으로 무지개를 되찾아요!',travel:['wide','march','rotate'],obstacle:['duck','freeze','spring'],boss:['tap','shield','push','up','wide']}
  ];
  function plan(stage){
    const s=STAGES[stage];
    return [
      { phase:'intro',kind:null,min:4,max:4 },
      ...s.travel.map(kind=>({phase:'travel',kind,min:4,max:6})),
      ...s.obstacle.map(kind=>({phase:'obstacle',kind,min:4,max:6})),
      ...s.boss.map(kind=>({phase:'boss',kind,min:4,max:6})),
      {phase:'clear',kind:null,min:5,max:5}
    ];
  }
  function actor(){return {hits:0,blocks:0,guard:false,up:0,base:null,motion:emptyMotion(),target:null};}
  function emptyMotion(){return {lastStamp:-1,base:null,prev:null,path:0,xRange:0,yRange:0,loX:Infinity,hiX:-Infinity,loY:Infinity,hiY:-Infinity,stableSince:null,activeSince:null,frames:0};}
  function createQuest(){
    const b={t:0,stage:0,at:0,elapsed:0,stageTime:0,plan:plan(0),actors:Array.from({length:4},actor),credited:new Set(),gems:[],hp:STAGES[0].boss.length,max:STAGES[0].boss.length,won:false,ended:false,flash:0,hurt:0,link:0,warn:false,next:Infinity,needCue:true,assistAnnounced:false,guideHelp:false,shots:[]};
    return b;
  }
  function cue(b){return b.plan[b.at];}
  function resetActorMotion(a){a.motion=emptyMotion();a.target=null;a.guard=false;a.up=0;a.base=null;}
  function stepQuest(b,dt,ids,matched=[]){
    const events=[];
    if(b.ended||!Number.isFinite(dt)||dt<0)return events;
    const c=cue(b);
    if(b.needCue){events.push({type:'cue',cue:c,stage:b.stage});b.needCue=false;}
    b.t+=dt;b.elapsed+=dt;b.stageTime+=dt;
    if(c.kind){
      for(const i of new Set(matched)){
        if(!ids.includes(i)||!b.actors[i]||b.credited.has(i))continue;
        b.credited.add(i);b.actors[i].hits++;
        if(c.phase==='obstacle')b.actors[i].blocks++;
        b.hurt=b.t+.16;events.push({type:'hit',i,kind:c.kind});
      }
      if(ids.length>1&&ids.every(i=>b.credited.has(i))&&!b.teamLinked){b.teamLinked=true;b.flash=b.t+1.2;events.push({type:'team'});}
      if(b.elapsed>=3&&!b.credited.size&&!b.assistAnnounced){b.assistAnnounced=true;events.push({type:'assist'});}
    }
    // Nobody is penalized for being little or for leaving the camera frame.
    // Lumi can clear a stalled obstacle. Assisted steps never count as player hits.
    const done=!c.kind?b.elapsed>=c.min:
      b.elapsed>=c.min&&b.credited.size>0 ||
      b.elapsed>=c.max;
    if(!done)return events;
    if(c.kind&&!b.credited.size){events.push({type:'guided'});b.guideHelp=true;}
    if(c.phase==='boss'){b.hp=Math.max(0,b.hp-1);events.push({type:'bossBeat',hp:b.hp});}
    if(c.phase==='clear'){
      if(b.stage===STAGES.length-1){b.ended=true;b.won=true;events.push({type:'victory'});return events;}
      b.stage++;b.at=0;b.stageTime=0;b.plan=plan(b.stage);
      b.hp=b.max=STAGES[b.stage].boss.length;events.push({type:'stage',stage:b.stage});
    }else{
      b.at++;
      if(cue(b).phase==='clear'){b.gems.push(STAGES[b.stage].gem);b.flash=b.t+2.5;events.push({type:'gem',stage:b.stage});}
    }
    b.elapsed=0;b.credited=new Set();b.teamLinked=false;b.assistAnnounced=false;b.needCue=true;b.shots=[];
    b.actors.forEach(resetActorMotion);
    return events;
  }
  const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??1)>.32;
  const average=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  // Movement recognition uses the cue's neutral reference and fresh samples.
  // Stale landmark arrays may be held by the renderer but cannot create motion.
  function observe(a,kind,{pose=null,hands=[],stamp,now,target=null,elapsed=0,easy=true}={}){
    if(!Number.isFinite(stamp)||!Number.isFinite(now)||now-stamp>850)return false;
    const j=pose?.joints||{},head=visible(j[0])?j[0]:null,sh=visible(j[11])&&visible(j[12])?average(j[11],j[12]):null;
    const span=sh?Math.max(35,Math.hypot(j[11].x-j[12].x,j[11].y-j[12].y)):75;
    const validHands=hands.filter(visible).slice(0,2);
    const fallbackWrists=[j[15],j[16]].filter(visible);
    const palms=validHands.length?validHands:fallbackWrists;
    if(!head&&!palms.length)return false;
    const center=sh||head||palms[0],p=palms[0]||center,m=a.motion;
    if(m.lastStamp!==stamp){
      const gap=stamp-m.lastStamp;
      if(m.lastStamp>=0&&(gap>850||gap<0)){
        a.motion=emptyMotion();return observe(a,kind,{pose,hands,stamp,now,target,elapsed,easy});
      }
      m.lastStamp=stamp;m.frames++;
      if(!m.base)m.base={x:center.x,y:center.y,head:head?.y??center.y,handY:p.y};
      // Keep the first neutral sample so an early duck is not averaged away.
      if(m.prev){
        const handMove=Math.hypot(p.x-m.prev.x,p.y-m.prev.y),bodyMove=Math.hypot(center.x-m.prev.cx,center.y-m.prev.cy);
        // Reject impossible hand-track swaps; smooth tiny landmark jitter.
        if(handMove>=5&&handMove<Math.max(190,span*2.8))m.path=Math.min(360,m.path+Math.max(0,handMove-4));
        if(bodyMove>Math.max(9,span*.14)||handMove>Math.max(12,span*.2))m.stableSince=stamp;
        else if(m.stableSince===null)m.stableSince=stamp;
      }else m.stableSince=stamp;
      m.prev={x:p.x,y:p.y,cx:center.x,cy:center.y};
      m.loX=Math.min(m.loX,p.x);m.hiX=Math.max(m.hiX,p.x);m.loY=Math.min(m.loY,p.y);m.hiY=Math.max(m.hiY,p.y);m.xRange=m.hiX-m.loX;m.yRange=m.hiY-m.loY;
    }
    if(m.frames<2)return false;
    const headY=head?.y??center.y,fac=easy?.83:1,raised=palms.some(h=>head?h.y<head.y+22:h.y<m.base.handY-Math.max(20,span*.24));
    const both=palms.length===2;
    const moved=m.path>Math.max(31,span*.48)*fac&&(m.xRange>18||m.yRange>18);
    const wave=m.path>Math.max(46,span*.64)*fac&&m.xRange>Math.max(25,span*.35)*fac;
    const duck=headY>m.base.head+Math.max(14,span*.18)*fac;
    const lift=headY<m.base.head-Math.max(12,span*.18)*fac;
    const lean=(center.x-m.base.x),near=h=>target&&Math.hypot(h.x-target.x,h.y-target.y)<target.r+18;
    let match=false;
    switch(kind){
      case 'march':match=moved||Math.abs(headY-m.base.head)>Math.max(10,span*.15);break;
      case 'wave':match=wave;break;
      case 'tap':match=palms.some(near);break;
      case 'duck':match=!!head&&duck;break;
      case 'leanLeft':match=lean<-Math.max(16,span*.23)*fac;break;
      case 'leanRight':match=lean>Math.max(16,span*.23)*fac;break;
      case 'freeze':match=m.stableSince!==null&&stamp-m.stableSince>=800;break;
      case 'spring':match=!!head&&lift||raised;break;
      case 'shield':match=both&&Math.hypot(palms[0].x-palms[1].x,palms[0].y-palms[1].y)<span*.9&&(!sh||Math.abs(average(palms[0],palms[1]).y-sh.y)<span*1.1)||raised;break;
      case 'rotate':match=m.path>Math.max(52,span*.85)*fac&&m.xRange>18&&m.yRange>15;break;
      case 'up':match=raised;break;
      case 'push':case 'dance':match=moved;break;
      case 'climb':match=moved&&m.yRange>Math.max(22,span*.35)*fac;break;
      case 'row':match=moved&&m.xRange>Math.max(24,span*.4)*fac;break;
      case 'wide':match=both&&Math.abs(palms[0].x-palms[1].x)>span*1.55||m.xRange>Math.max(36,span*.65);break;
    }
    // After a brief demonstration an easy wave always helps, even seated or
    // when only one hand is visible. This is not a time-based automatic win.
    return match||(kind!=='freeze'&&elapsed>=3&&(wave||moved));
  }
  return {STAGES,CUES,plan,createQuest,stepQuest,cue,observe,resetActorMotion};
});
