export const PINBALL_SOUND_KINDS = [
 'flipper-up','flipper-down','flipper-hit','wall','rail','ball-ball','bumper',
 'launch','lock','release','ramp-enter','ramp-complete','checkmate','drain','game-over',
] as const;
export type PinballSoundKind = typeof PINBALL_SOUND_KINDS[number];
export type PinballSoundEvent = {kind:PinballSoundKind;intensity:number;x:number};
export type PinballSoundSink = (event:PinballSoundEvent)=>void;
