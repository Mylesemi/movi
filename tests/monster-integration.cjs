const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');let src=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];const a=src.indexOf('let visionModule,loadErrors=[];'),b=src.indexOf('function stopCamera()',a);src=src.slice(0,a)+' handLandmarker={detectForVideo:()=>({landmarks:[]})};faceFactory=async()=>{};poseFactory=async()=>{}; }\n'+src.slice(b);
const elements={};
function element(id){let set=new Set();return {id,value:'',selectedOptions:[{disabled:false}],options:[],textContent:'',innerHTML:'',children:[],checked:true,disabled:false,style:{setProperty(){}},dataset:{},classList:{add(...s){s.forEach(x=>set.add(x))},remove(...s){s.forEach(x=>set.delete(x))},contains(x){return set.has(x)},toggle(x,v){if(v===undefined)v=!set.has(x);v?set.add(x):set.delete(x)}},getContext(){return new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)})},pause(){},play:async()=>{},prepend(...a){this.children.unshift(...a);a.forEach(x=>x.parentElement=this)},addEventListener(){},setAttribute(){},querySelector(){return null},querySelectorAll(){return []},append(...a){this.children.push(...a);a.forEach(x=>x.parentElement=this)},replaceChildren(){this.children=[]},click(){this.onclick?.()},getBoundingClientRect(){return {left:0,top:0,width:960,height:540}}}}
for(const id of [...html.matchAll(/id="([^"]+)"/g)].map(x=>x[1]))elements[id]=element(id);
for(const [id,value] of Object.entries({gameType:'star',difficulty:'easy',partnerDifficulty:'easy',playMode:'solo',learnAge:'3'}))elements[id].value=value;
const storage={};let now=1000,calls=0,stopped=0,alerts=0;let reject=process.argv.includes('--deny');
const musicModule=require('../stage-music.js');
const mockAudio={paused:true,volume:0,currentTime:0,src:'',load(){this.currentTime=0},pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){}};
const window={addEventListener(){},top:null,self:null,MoviGo:require('../movi-go.js'),MoviMonsterQuest:require('../monster-quest.js'),MoviStageMusic:{createStageMusic:()=>musicModule.createStageMusic({makeAudio:()=>mockAudio})}};
const scope={Path2D:class{constructor(d){}},document:{getElementById:id=>elements[id]||null,createElement:()=>element(''),querySelectorAll:()=>[],addEventListener(){},documentElement:element('root'),hidden:false},window,screen:{orientation:{}},navigator:{userAgent:'test',mediaDevices:{async getUserMedia(){calls++;if(reject)throw Object.assign(new Error('denied'),{name:'NotAllowedError'});return {getTracks:()=>[{stop(){stopped++}}]}}}},performance:{now:()=>now},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},console,MutationObserver:class{observe(){}},setTimeout(){},requestAnimationFrame(){},innerWidth:412,innerHeight:915,Math,Date,URL,Blob,alert(){alerts++}};
scope.window.isSecureContext=true;elements.play.classList.add('hidden');vm.createContext(scope);vm.runInContext(src,scope);
const run=x=>vm.runInContext(x,scope);



(async()=>{
 await new Promise(r=>setImmediate(r));scope.document.body=element('body');elements.bgmVolume.value='70';
 run("$('home').classList.add('hidden');$('gameType').value='monster';$('playMode').value='auto';reset();state='playing';");
 assert.equal(run('battleStages.length'),5);assert.equal(run('lesson'),0);
 // Simulate four camera seats with independently moving hands and body landmarks.
 const p=(i,head=220,x=120+240*i)=>({joints:{0:{x,y:head,visibility:1},11:{x:x-28,y:head+40,visibility:1},12:{x:x+28,y:head+40,visibility:1},15:{x:x-40,y:head+20,visibility:1},16:{x:x+40,y:head+20,visibility:1}},body:{x,y:head+80,headY:head,width:56,visible:true}});
 scope.mockSeats=()=>Array.from({length:4},(_,i)=>({id:i,active:true,last:now,x:120+240*i,pose:p(i),palms:[{id:i+10,x:120+240*i,y:250}]}));
 run("ordered=[0,1,2,3];party=mockSeats();lastDetect=1000;lastPoseSuccess=1000;drawBattle(1000);");
 assert.equal(run('battle.actors.length'),4);
 // Move phases with the actual UI integration and render every stage/cue.
 // Mock only recognizer outputs, whose gesture semantics are tested in pure tests.
 const MQ=scope.window.MoviMonsterQuest,observe=MQ.observe;
 MQ.observe=()=>true;
 const stages=new Set(),phases=new Set(),musicStages=new Set();let i=0;
 while(run("state==='playing'")&&i++<4000){
   now+=250;run("party=mockSeats();lastPoseSuccess=performance.now();lastDetect=performance.now();updateBattle(performance.now(),.25);syncStageMusic(performance.now())");musicStages.add(run('stageMusic.status().stage'));
   if(i%16===0){run("drawBattle(performance.now())");stages.add(run('battle.stage'));phases.add(run('MQ.cue(battle).phase'));}
 }
 MQ.observe=observe;
 assert.equal(run('state'),'ended');assert.equal(run('battle.gems.length'),5);assert.equal(run('battle.won'),true);assert.deepEqual([...musicStages],[0,1,2,3,4]);assert.equal(mockAudio.paused,true);
 assert.deepEqual([...stages],[0,1,2,3,4]);assert(phases.has('boss')&&phases.has('clear')&&phases.has('travel')&&phases.has('obstacle'));
 assert(elements.overlayTitle.textContent.includes('무지개 왕국'));
 // Run the island with changing camera seats and real gesture classification.
 run("$('gameType').value='go';reset();state='playing';ordered=[0,1,2,3]");
 const island=new Set();let frames=0,silence=false;
 while(run("state==='playing'")&&frames++<1100){
   now+=250;
   run("party=mockSeats();for(const s of party)s.palms[0].x+=Math.floor(performance.now()/250)%2*66;lastDetect=lastPoseSuccess=performance.now();updateBattle(performance.now(),.25);syncStageMusic(performance.now())");
   if(frames===120)run('ordered=[0]');
   if(frames===200)run('ordered=[0,1,2,3]');
   if(frames%4===0)run("drawBattle(performance.now())");
   if(mockAudio.muted)silence=true;
   island.add(run('MQ.cue(battle).scene'));
 }
 assert.equal(island.size,8);assert.equal(run('state'),'ended');assert(mockAudio.paused&&silence);
 assert(run('battle.energy>0&&battle.links>0'));assert(elements.overlayTitle.textContent.includes('완주'));
 run("reset();state='playing'");assert.equal(run('battle.at'),0);assert.equal(run('battle.energy'),0);
 console.log('PASS: MOVI GO island, real gesture logic, music freeze, family link, retry');
 // Other games remain independent.
 for(const game of ['star','balloon','meteor','adventure','munch','dance']){
   run("$('gameType').value="+JSON.stringify(game)+";reset();state='playing';draw(performance.now())");
 }
 console.log('PASS: four-player through actual integration, all five scenes and phases rendered, end overlay, all other games initialize');
})().catch(e=>{console.error(e);process.exitCode=1});
