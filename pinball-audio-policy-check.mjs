import assert from 'node:assert/strict';
import {createPinballAudio} from './src/pinballAudio.ts';
import {PINBALL_SOUND_KINDS} from './src/pinballSoundEvents.ts';
let volume=0,created=0,fetches=0;const sources=[],gains=[],pans=[];
globalThis.document={hidden:false};
globalThis.fetch=async()=>{fetches++;return{ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}};
const node=()=>({connect(){},disconnect(){}});
const context={currentTime:0,state:'running',destination:{},resume:async()=>{},decodeAudioData:async()=>({duration:.2}),
 createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
 createBufferSource(){const source={...node(),playbackRate:{},start(){source.started=true},stop(){source.stopped=true;source.onended?.()}};sources.push(source);return source;},
 createGain(){const gain={...node(),gain:{value:0}};gains.push(gain);return gain;},
 createStereoPanner(){const pan={...node(),pan:{value:0}};pans.push(pan);return pan;}};
const player=createPinballAudio(()=>{created++;return context},()=>volume);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
player.play({kind:'launch',intensity:1,x:432});await settle();assert.equal(created,0);assert.equal(fetches,0);
volume=1;player.play({kind:'launch',intensity:1,x:432});await settle();assert.equal(fetches,PINBALL_SOUND_KINDS.length);assert.equal(sources.length,1);assert(sources[0].started);assert(pans[0].pan.value>0);
context.currentTime=.1;player.play({kind:'wall',intensity:.2,x:39});await settle();const quietGain=gains.at(-1).gain.value;assert(pans.at(-1).pan.value<0);const wallCount=sources.length;player.play({kind:'wall',intensity:1,x:441});await settle();assert.equal(sources.length,wallCount,'rapid duplicate contact is throttled');
context.currentTime=.2;player.play({kind:'wall',intensity:1,x:441});await settle();assert(gains.at(-1).gain.value>quietGain);assert.equal(fetches,PINBALL_SOUND_KINDS.length,'decoded sample reuse');
player.stop();assert(sources.every(source=>source.stopped));
for(let i=0;i<30;i++){context.currentTime+=.06;player.play({kind:'bumper',intensity:1,x:240});await settle();}assert(sources.filter(source=>source.started&&!source.stopped).length<=14,'bounded voice count');player.stop();
context.currentTime+=1;player.play({kind:'rail',intensity:1,x:240});player.stop();await settle();assert(!sources.some(source=>source.started&&!source.stopped),'stale decoded sound cannot play after pause');
volume=0;const count=sources.length;player.play({kind:'flipper-up',intensity:1,x:130});await settle();assert.equal(sources.length,count);
volume=1;document.hidden=true;player.play({kind:'flipper-up',intensity:1,x:130});await settle();assert.equal(sources.length,count);document.hidden=false;
console.log('PASS lazy loading, mute, impact dynamics, stereo placement, sample reuse, duplicate throttling, bounded voices and pause/hidden cleanup.');
