/* Local original instrumental stage music. One reusable HTML audio decoder;
   no additional ML workload, no recording, no external music service. */
(function(root,factory){
  const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MoviStageMusic=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const TRACKS=[
    {file:'01-canopy-dash.mp3',title:'Canopy Dash',bpm:128},
    {file:'02-crystal-bounce.mp3',title:'Crystal Bounce',bpm:124},
    {file:'03-ember-charge.mp3',title:'Ember Charge',bpm:146},
    {file:'04-gear-party.mp3',title:'Gear Party',bpm:138},
    {file:'05-prism-parade.mp3',title:'Prism Parade',bpm:132}
  ];
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  function createStageMusic({makeAudio=()=>new Audio(),base='./assets/music/'}={}){
    let audio=null,stage=-1,active=false,enabled=true,blocked=false,failed=false,pending=false,epoch=0,lastAt=0,priming=false;
    function ensure(){
      if(audio)return;
      audio=makeAudio();audio.loop=true;audio.preload='auto';audio.volume=0;
      audio.addEventListener?.('error',()=>{failed=true;pending=false;priming=false;});
      audio.addEventListener?.('canplay',()=>{failed=false;});
    }
    function select(i){
      i=clamp(Math.floor(i)||0,0,TRACKS.length-1);
      ensure();if(i===stage)return;
      ++epoch;audio.pause();pending=false;priming=false;failed=false;blocked=false;stage=i;
      audio.volume=0;audio.src=base+TRACKS[i].file;audio.load?.();
    }
    function pause(){
      active=false;
      if(audio){audio.pause();if(priming)priming=false;}
    }
    function play(){
      if(!audio||pending||blocked||failed||!audio.paused)return;
      const token=epoch;pending=true;
      try{
        Promise.resolve(audio.play()).then(()=>{
          if(token!==epoch)return;
          pending=false;if(!active&&!priming)audio.pause();
        }).catch(()=>{
          if(token!==epoch)return;
          pending=false;priming=false;blocked=active;
        })
      }catch(_){pending=false;blocked=active;priming=false}
    }
    // A trusted initial tap can activate the same media element before the
    // camera's asynchronous permission/model loading. Nothing is heard then.
    function unlock(i=0){
      if(!enabled)return;
      select(i);blocked=false;
      if(active){play();return;}
      if(pending||!audio.paused)return;
      const token=epoch;priming=true;pending=true;audio.volume=0;
      try{
        Promise.resolve(audio.play()).then(()=>{
          if(token!==epoch)return;
          pending=false;priming=false;
          if(!active){audio.pause();try{audio.currentTime=0;}catch{}}
        }).catch(()=>{if(token===epoch){priming=false;pending=false;}})
      }catch(_){priming=false;pending=false}
    }
    function reset(i=0){
      select(i);pause();++epoch;pending=false;priming=false;blocked=false;
      try{audio.currentTime=0}catch(_){}
    }
    function sync({currentStage=0,playing=false,musicEnabled=true,volume=.62,speaking=false,now=0,phase='',elapsed=0,phaseDuration=8,transport=null,quiet=false}={}){
      enabled=!!musicEnabled;
      if(!playing||!enabled){if(active||(!enabled&&priming)||(!priming&&audio&&!audio.paused))pause();lastAt=now;return}
      select(currentStage);active=true;
      const last=lastAt,dt=last?clamp((now-last)/1000,0,.3):.016;lastAt=now;
      const endFade=phase==='clear'?clamp((phaseDuration-elapsed)/.9,0,1):1;
      const target=clamp(Number(volume)||0,0,1)*(speaking?.34:1)*endFade;
      audio.volume=clamp(audio.volume+(target-audio.volume)*(1-Math.exp(-dt*9)),0,1);
      // 64-beat loop. Correct drift after resume, dropped frames or a late load.
      audio.muted=quiet;
      if(Number.isFinite(transport)&&audio.readyState>=2&&!audio.seeking){
        const length=64*60/TRACKS[stage].bpm, pos=transport%length;
        const d=Math.abs(audio.currentTime-pos);
        if(d>.105&&Math.abs(length-d)>.105){try{audio.currentTime=pos}catch{}}
      }
      play();
    }
    function status(){return {stage,active,blocked,failed,pending,paused:!audio||audio.paused,track:TRACKS[stage]?.title||'',volume:audio?.volume||0}}
    return {select,unlock,reset,pause,sync,status};
  }
  return {TRACKS,createStageMusic};
});
