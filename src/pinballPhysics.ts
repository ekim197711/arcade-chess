import type { PinballSoundKind, PinballSoundSink } from "./pinballSoundEvents.ts";
export const TABLE = { width: 480, height: 1320, radius: 9 };
export const TARGETS = [
  { x: 240, y: 100, r: 29, name: "King", glyph: "♚", points: 5000 },
  { x: 133, y: 198, r: 25, name: "Pawn", glyph: "♟", points: 100 },
  { x: 347, y: 198, r: 25, name: "Knight", glyph: "♞", points: 300 },
  { x: 240, y: 284, r: 27, name: "Bishop", glyph: "♝", points: 300 },
  { x: 112, y: 373, r: 24, name: "Rook", glyph: "♜", points: 500 },
  { x: 368, y: 373, r: 24, name: "Queen", glyph: "♛", points: 900 },
] as const;
export const RAILS = [[30, 1060, 90, 1162], [90, 1162, 130, 1200], [450, 1060, 390, 1162], [390, 1162, 350, 1200]] as const;
export const VIEW_HEIGHT = 720;
export const MAX_BALL_SPEED = 1600;
export const MAX_BALLS = 4;
// The upper pairs sit one third and two thirds of the way up the table.
export const FLIPPER_LEVELS = [
  { y:1217, pivot:130, length:78, power:1320, name:'Home rank' },
  { y:880, pivot:70, length:115, power:1200, name:'Third rank' },
  { y:440, pivot:85, length:105, power:1080, name:'Sixth rank' },
] as const;
export const SCOOP = { x: 88, y: 790, radius: 23, hold: 3 };
// An elevated knight route: every marked landing is a legal knight move.
export const KNIGHT_TOUR = [[3,3],[1,2],[0,0],[2,1],[0,2],[2,3],[3,1],[1,0]]
  .map(([file,rank])=>({x:168+file*48,y:600+rank*48}));
export const RAMP_PATH = [
  {x:355,y:1020},{x:385,y:950},{x:385,y:820},{x:312,y:800},KNIGHT_TOUR[0],
  ...KNIGHT_TOUR.slice(1).flatMap((square,index)=>[
    {x:square.x,y:KNIGHT_TOUR[index].y},square
  ]),
  {x:132,y:600},{x:118,y:530},{x:240,y:500}
];
function shooterBall(): Ball {
  return {x:432,y:1248,vx:0,vy:-1450,cooldown:.3,launching:true,featureCooldown:2};
}
export type Ball = { x: number; y: number; vx: number; vy: number; cooldown: number; launching?: boolean; rampDistance?: number; lockedFor?: number; featureCooldown?: number };
export type PinballState = {
  balls: Ball[]; score: number; round: number; phase: "ready" | "playing" | "over";
  captured: number[]; mates: number; captures: number; message: string; flash: number; clock: number;
  left: number; right: number; hits: number[]; leftPressed?:boolean; rightPressed?:boolean;
};
export const createPinball = (): PinballState => ({ balls: [], score: 0, round: 1, phase: "ready", captured: [], mates: 0, captures: 0, message: "Launch ball · Space", flash: 0, clock: 0, left: 0, right: 0, hits: Array(6).fill(0) });
export function launchBall(state: PinballState, onSound?:PinballSoundSink) {
  if (state.phase !== "ready") return;
  state.balls.push(shooterBall());onSound?.({kind:"launch",intensity:1,x:432});
  state.phase = "playing"; state.message = "Capture all five pieces to light CHECK";
}
export function hitTarget(state: PinballState, index: number, onSound?:PinballSoundSink) {
  if (state.phase !== "playing" || !TARGETS[index]) return;
  state.hits[index] = .3;
  if (index === 0) {
    if (state.captured.length === 5) {
      state.score += 5000; state.mates++; state.captured = [];
      state.message = "CHECKMATE! +5,000 · MULTIBALL"; state.flash = 3;onSound?.({kind:"checkmate",intensity:1,x:240});
      while (state.balls.length < 3) {
        const sign = state.balls.length % 2 ? -1 : 1;
        state.balls.push({ x: 240 + sign * 52, y: 135, vx: sign * 210, vy: 120, cooldown: .7 });
      }
    } else { state.score += 50; state.message = "King guarded · capture the other five pieces"; }
  } else if (!state.captured.includes(index)) {
    state.captured.push(index); state.captures++; state.score += TARGETS[index].points;
    state.message = state.captured.length === 5 ? "CHECK! Hit the king for CHECKMATE + MULTIBALL" : `${TARGETS[index].name.toUpperCase()} CAPTURED +${TARGETS[index].points}`;
  } else { state.score += 25; state.message = "Ricochet +25"; }
  state.score = Math.min(2_000_000_000, state.score);
}
export function flipper(left: boolean, amount: number, level = 0) {
  const config = FLIPPER_LEVELS[level] ?? FLIPPER_LEVELS[0];
  const x = left ? config.pivot : TABLE.width-config.pivot, y = config.y;
  const angle = .35 - amount * .95;
  return { x, y, tipX: x + (left ? 1 : -1) * Math.cos(angle) * config.length, tipY: y + Math.sin(angle) * config.length };
}
function segment(ball: Ball, x1: number, y1: number, x2: number, y2: number, radius: number, kick = 0) {
  const dx=x2-x1,dy=y2-y1, t=Math.max(0,Math.min(1,((ball.x-x1)*dx+(ball.y-y1)*dy)/(dx*dx+dy*dy)));
  const nx=ball.x-(x1+t*dx),ny=ball.y-(y1+t*dy), distance=Math.hypot(nx,ny);
  if(distance>=radius || distance<.001)return 0;
  const ux=nx/distance,uy=ny/distance;
  ball.x+=ux*(radius-distance);ball.y+=uy*(radius-distance);
  const dot=ball.vx*ux+ball.vy*uy;
  if(dot<0){ball.vx-=1.8*dot*ux;ball.vy-=1.8*dot*uy;}
  if(kick>0 && uy<-.15 && dot<0) {ball.vy=-Math.max(kick,Math.abs(ball.vy));ball.vx=(x1<240?1:-1)*(50+t*70);}
  return Math.max(0,-dot);
}
export function stepPinball(state: PinballState, dt: number, left: boolean, right: boolean, onSound?:PinballSoundSink) {
  dt=Math.min(Math.max(dt,0),1/60);
  state.clock+=dt;state.flash=Math.max(0,state.flash-dt);state.hits=state.hits.map(t=>Math.max(0,t-dt));
  const impact=(kind:PinballSoundKind,speed:number,x:number)=>{if(speed>=25)onSound?.({kind,intensity:Math.min(1,Math.max(.15,speed/1100)),x});};
  for(const [pressed,previous,x] of [[left,state.leftPressed??false,130],[right,state.rightPressed??false,350]] as const){
    if(pressed!==previous)onSound?.({kind:pressed?"flipper-up":"flipper-down",intensity:.8,x});
  }
  state.leftPressed=left;state.rightPressed=right;
  const beforeLeft=state.left,beforeRight=state.right;
  state.left+=Math.max(-dt*12,Math.min(dt*12,(left?1:0)-state.left));
  state.right+=Math.max(-dt*12,Math.min(dt*12,(right?1:0)-state.right));
  if(state.phase!=="playing")return;
  const activeBalls=[...state.balls];
  for(const ball of activeBalls){
    ball.featureCooldown=Math.max(0,(ball.featureCooldown??0)-dt);
    if(ball.lockedFor!==undefined){ball.lockedFor-=dt;if(ball.lockedFor>0)continue;delete ball.lockedFor;ball.vx=210;ball.vy=-950;ball.featureCooldown=1;state.message="Ball lock released!";onSound?.({kind:"release",intensity:.85,x:ball.x});}
    if(ball.rampDistance!==undefined){
      ball.rampDistance+=560*dt;let remaining=ball.rampDistance;let riding=false;
      for(let i=1;i<RAMP_PATH.length;i++){const a=RAMP_PATH[i-1],b=RAMP_PATH[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(remaining<=length){const t=remaining/length;ball.x=a.x+(b.x-a.x)*t;ball.y=a.y+(b.y-a.y)*t;riding=true;break;}remaining-=length;}
      if(riding)continue;delete ball.rampDistance;ball.vx=85;ball.vy=-1040;ball.featureCooldown=1;state.score+=750;onSound?.({kind:"ramp-complete",intensity:.8,x:ball.x});state.message="Knight’s tour completed +750 · Attack the king!";
    }
    ball.cooldown=Math.max(0,ball.cooldown-dt);ball.vy+=540*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
    if(ball.x<39){if(ball.vx<0)impact("wall",-ball.vx,39);ball.x=39;ball.vx=Math.abs(ball.vx)*.85;}
    if(ball.x>441){if(ball.vx>0)impact("wall",ball.vx,441);ball.x=441;ball.vx=-Math.abs(ball.vx)*.85;}
    if(ball.y<39){if(ball.vy<0)impact("wall",-ball.vy,ball.x);ball.y=39;ball.vy=Math.abs(ball.vy)*.85;}
    // The shooter lane carries a new ball past the right return rail.
    if(ball.launching){if(ball.y>410)continue;ball.launching=false;ball.vx=-240;}
    if(!ball.featureCooldown && ball.vy<0 && Math.hypot(ball.x-RAMP_PATH[0].x,ball.y-RAMP_PATH[0].y)<30){ball.rampDistance=0;ball.x=RAMP_PATH[0].x;ball.y=RAMP_PATH[0].y;onSound?.({kind:"ramp-enter",intensity:.7,x:ball.x});state.message="KNIGHT’S TOUR · Follow the L-shaped moves";continue;}
    if(!ball.featureCooldown && Math.hypot(ball.x-SCOOP.x,ball.y-SCOOP.y)<SCOOP.radius){
      const occupied=state.balls.some(other=>other!==ball&&other.lockedFor!==undefined);
      if(!occupied&&state.balls.length<MAX_BALLS){
        ball.x=SCOOP.x;ball.y=SCOOP.y;ball.vx=0;ball.vy=0;ball.lockedFor=SCOOP.hold;
        state.balls.push(shooterBall());state.score+=250;onSound?.({kind:"lock",intensity:.9,x:ball.x});onSound?.({kind:"launch",intensity:.85,x:432});
        state.message="CASTLING LOCK +250 · FREE BALL LAUNCHED!";continue;
      }
      // A full lock rejects the shot rather than swallowing another ball.
      ball.x=SCOOP.x+SCOOP.radius+TABLE.radius+1;ball.vx=220;ball.vy=-350;ball.featureCooldown=.5;impact("bumper",350,ball.x);
    }
    for(const [i,target] of TARGETS.entries()){
      const dx=ball.x-target.x,dy=ball.y-target.y,d=Math.hypot(dx,dy),r=target.r+TABLE.radius;
      if(d<r){const ux=d?dx/d:0,uy=d?dy/d:1;ball.x=target.x+ux*(r+1);ball.y=target.y+uy*(r+1);const dot=ball.vx*ux+ball.vy*uy; if(dot<0){ball.vx-=2*dot*ux;ball.vy-=2*dot*uy;} ball.vx+=ux*130;ball.vy+=uy*130;
        if(ball.cooldown===0){impact("bumper",Math.max(150,-dot),ball.x);hitTarget(state,i,onSound);ball.cooldown=.1;}
      }
    }
    for(const [x1,y1,x2,y2] of RAILS)impact("rail",segment(ball,x1,y1,x2,y2,14),ball.x);
    for(const [level,config] of FLIPPER_LEVELS.entries()){
      for(const [isLeft,amount,previous] of [[true,state.left,beforeLeft],[false,state.right,beforeRight]] as const){
        const f=flipper(isLeft,amount,level);
        const power=amount>previous?config.power:amount>.8?config.power*.62:0;
        impact("flipper-hit",segment(ball,f.x,f.y,f.tipX,f.tipY,18,power),ball.x);
      }
    }
    const speed=Math.hypot(ball.vx,ball.vy);if(speed>MAX_BALL_SPEED){ball.vx*=MAX_BALL_SPEED/speed;ball.vy*=MAX_BALL_SPEED/speed;}
  }
  // Equal-mass steel balls exchange normal momentum; locked/ramp balls are isolated.
  const free=state.balls.filter(ball=>ball.lockedFor===undefined&&ball.rampDistance===undefined&&!ball.launching&&ball.y<TABLE.height);
  for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++){
    const a=free[i],b=free[j],dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy),diameter=TABLE.radius*2;
    if(distance>=diameter)continue;
    const nx=distance>.001?dx/distance:1,ny=distance>.001?dy/distance:0;
    const overlap=(diameter-distance)/2+.01;
    a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
    const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if(closing>0){const impulse=closing*.95;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;impact("ball-ball",closing,(a.x+b.x)/2);}
  }
  for(const ball of free){const speed=Math.hypot(ball.vx,ball.vy);if(speed>MAX_BALL_SPEED){ball.vx*=MAX_BALL_SPEED/speed;ball.vy*=MAX_BALL_SPEED/speed;}}
  for(const ball of state.balls)if(ball.y>=TABLE.height+30)onSound?.({kind:"drain",intensity:.7,x:ball.x});
  state.balls=state.balls.filter(ball=>ball.y<TABLE.height+30);
  if(state.balls.length===0){
    if(state.round===3){state.phase="over";onSound?.({kind:"game-over",intensity:.7,x:240});state.message="GAME OVER · Your score is saved";}
    else {state.round++;state.phase="ready";state.message=`Ball ${state.round} of 3 · Space to launch`;}
  }
}

/** Follow the lowest ball, including balls on the ramp or in the lock. */
export function pinballCamera(state: PinballState, viewHeight = VIEW_HEIGHT) {
 const lowest=state.balls.length?Math.max(...state.balls.map(ball=>ball.y)):TABLE.height;
 return Math.max(0,Math.min(TABLE.height-viewHeight,lowest-viewHeight*.68));
}
