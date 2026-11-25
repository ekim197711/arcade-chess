import { PINBALL_SOUND_KINDS, type PinballSoundEvent, type PinballSoundKind } from './pinballSoundEvents.ts';

export const pinballSoundSource=(kind:PinballSoundKind)=>`/sounds/pinball/${kind}-v1.wav`;

/** Lazy decoded samples, impact dynamics, stereo position and bounded polyphony. */
export function createPinballAudio(getContext:()=>AudioContext, getVolume:()=>number) {
 const buffers=new Map<PinballSoundKind,Promise<AudioBuffer>>();
 const lastPlayed=new Map<PinballSoundKind,number>();
 const voices=new Set<AudioBufferSourceNode>();
 let generation=0,master:DynamicsCompressorNode|null=null;
 function load(context:AudioContext,kind:PinballSoundKind){
  let pending=buffers.get(kind);
  if(!pending){pending=fetch(pinballSoundSource(kind)).then(response=>{if(!response.ok)throw Error('Pinball sound unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes));buffers.set(kind,pending);}
  return pending;
 }
 function stop(){generation++;for(const voice of voices){try{voice.stop();}catch{/* A finished source needs no stop. */}}voices.clear();lastPlayed.clear();master?.disconnect();master=null;}
 function play(event:PinballSoundEvent){
  if(getVolume()<=0||document.hidden)return;
  try{
   const context=getContext();
   if(context.state==='suspended')void context.resume().catch(()=>{});
   const now=context.currentTime,last=lastPlayed.get(event.kind)??-Infinity;
   const gap=event.kind==='bumper'?.08:.045;
   if(now-last<gap)return;
   lastPlayed.set(event.kind,now);
   const request=generation;
   void load(context,event.kind).then(buffer=>{
    const volume=Math.max(0,Math.min(1,getVolume()));
    if(request!==generation||volume===0||document.hidden||context.currentTime-now>.4||voices.size>=14)return;
    master??=context.createDynamicsCompressor();master.threshold.value=-16;master.knee.value=12;master.ratio.value=5;master.attack.value=.003;master.release.value=.12;master.connect(context.destination);
    const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
    source.buffer=buffer;
    if(['wall','rail','ball-ball','flipper-hit','bumper'].includes(event.kind))source.playbackRate.value=.97+Math.random()*.06;
    gain.gain.value=volume*.48*(.25+.75*Math.max(0,Math.min(1,event.intensity)));
    pan.pan.value=Math.max(-.65,Math.min(.65,(event.x-240)/240*.65));
    source.connect(gain);gain.connect(pan);pan.connect(master);voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();pan.disconnect();};source.start();
   }).catch(()=>{/* Failed optional audio never interrupts physics. */});
   // Warm the small sound bank only after the first enabled pinball interaction.
   if(event.kind==='launch')for(const kind of PINBALL_SOUND_KINDS)void load(context,kind).catch(()=>{});
  }catch{/* Audio may be unavailable or blocked by the browser. */}
 }
 return {play,stop};
}
