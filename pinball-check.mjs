import assert from 'node:assert/strict';
import {createPinball,launchBall,hitTarget,stepPinball,flipper,TARGETS,TABLE,VIEW_HEIGHT,SCOOP,RAMP_PATH,pinballCamera,FLIPPER_LEVELS,KNIGHT_TOUR,MAX_BALL_SPEED,MAX_BALLS} from './src/pinballPhysics.ts';
const s=createPinball();launchBall(s);launchBall(s);assert.equal(s.balls.length,1);
hitTarget(s,0);assert.equal(s.mates,0);
for(let i=1;i<6;i++)hitTarget(s,i);
assert.equal(s.captured.length,5);assert(s.message.includes('CHECK!'));
const before=s.score;hitTarget(s,0);assert.equal(s.score,before+5000);assert.equal(s.mates,1);assert.equal(s.balls.length,3);assert.equal(s.captured.length,0);
for(let i=1;i<6;i++)hitTarget(s,i);hitTarget(s,0);assert.equal(s.balls.length,3,'multiball never grows past three');
s.balls[0].y=TABLE.height+80;stepPinball(s,1/120,false,false);assert.equal(s.round,1,'a multiball drain does not spend a new ball');
for(let round=1;round<=3;round++){s.balls.forEach(b=>b.y=TABLE.height+80);stepPinball(s,1/120,false,false);assert.equal(s.phase,round===3?'over':'ready');if(round<3)launchBall(s);}
const score=s.score;hitTarget(s,1);launchBall(s);assert.equal(s.score,score);assert.equal(s.balls.length,0);
assert(flipper(true,1).tipY<flipper(true,0).tipY);assert(flipper(false,1).tipY<flipper(false,0).tipY);
for(let trial=0;trial<20;trial++){
 const game=createPinball();launchBall(game);
 for(let frame=0;frame<120*180&&game.phase==='playing';frame++){
   stepPinball(game,1/120,(frame+trial*13)%130<65,(frame+trial*19)%170<85);
   for(const ball of game.balls){assert(Number.isFinite(ball.x+ball.y+ball.vx+ball.vy));assert(Math.hypot(ball.vx,ball.vy)<=MAX_BALL_SPEED+.01);}
 }
 assert(game.score>0,'launched ball reaches targets');
}
const collision=createPinball();launchBall(collision);collision.balls[0]={x:TARGETS[1].x,y:TARGETS[1].y-30,vx:0,vy:100,cooldown:0};stepPinball(collision,1/120,false,false);assert(collision.captured.includes(1));
console.log('PASS captures, check, checkmate, three-ball multiball, drain accounting, legal phase transitions and 20 deterministic physics simulations.');

// A ball can drain through the centre with either resting or held flippers.
for(const held of [false,true]){const g=createPinball();g.phase='playing';g.left=g.right=held?1:0;g.balls=[{x:240,y:1180,vx:0,vy:130,cooldown:0}];for(let i=0;i<360&&g.phase==='playing';i++)stepPinball(g,1/120,held,held);assert.equal(g.phase,'ready');assert.equal(g.round,2);}
const ramp=createPinball();ramp.phase='playing';ramp.balls=[{...RAMP_PATH[0],vx:0,vy:-200,cooldown:0}];stepPinball(ramp,1/120,false,false);assert.equal(ramp.balls[0].rampDistance,0);for(let i=0;i<600&&ramp.score===0;i++)stepPinball(ramp,1/120,false,false);assert.equal(ramp.score,750);assert.equal(ramp.balls[0].rampDistance,undefined);
const lock=createPinball();lock.phase='playing';lock.balls=[{x:SCOOP.x,y:SCOOP.y,vx:0,vy:0,cooldown:0}];stepPinball(lock,1/120,false,false);assert(lock.balls[0].lockedFor>2.9);assert.equal(lock.balls.length,2);assert.equal(lock.round,1);assert(lock.balls[1].launching);for(let i=0;i<240;i++)stepPinball(lock,1/120,false,false);assert.equal(lock.balls[0].x,SCOOP.x);for(let i=0;i<125;i++)stepPinball(lock,1/120,false,false);assert.equal(lock.balls[0].lockedFor,undefined);assert(lock.balls[0].vx>0);
lock.balls=[{x:100,y:100,vx:0,vy:0,cooldown:0},{x:240,y:1000,vx:0,vy:0,cooldown:0}];assert.equal(pinballCamera(lock),1000-VIEW_HEIGHT*.68);lock.balls.pop();assert.equal(pinballCamera(lock),0);lock.balls[0].y=TABLE.height;assert.equal(pinballCamera(lock),TABLE.height-VIEW_HEIGHT);console.log('PASS centre drain with held/resting flippers, knight-tour ramp, timed lock release and lowest-ball camera.');

// Test actual impulse and subsequent height, rather than just configured powers.
for(const [level,config] of FLIPPER_LEVELS.entries())for(const left of [false,true]){
 const game=createPinball();game.phase='playing';const f=flipper(left,.1,level);
 const ball={x:f.x+(f.tipX-f.x)*.6,y:f.y+(f.tipY-f.y)*.6-14,vx:0,vy:180,cooldown:0,featureCooldown:10};game.balls=[ball];
 stepPinball(game,1/120,left,!left);assert(ball.vy < -config.power*.95,'strong impulse at level '+level);
 let highest=ball.y;for(let i=0;i<100;i++){stepPinball(game,1/120,false,false);highest=Math.min(highest,ball.y);}
 assert(highest<config.y-350,'shot climbs at least 350 units from level '+level);
 if(level===0)assert(highest<400,'bottom flipper reaches the upper targets');
}
for(let i=1;i<KNIGHT_TOUR.length;i++){const dx=Math.abs(KNIGHT_TOUR[i].x-KNIGHT_TOUR[i-1].x)/48,dy=Math.abs(KNIGHT_TOUR[i].y-KNIGHT_TOUR[i-1].y)/48;assert(dx===1&&dy===2||dx===2&&dy===1,'legal knight move');}
const blocked=createPinball();blocked.phase='playing';blocked.balls=Array.from({length:MAX_BALLS},(_,i)=>({x:i===0?SCOOP.x:300,y:i===0?SCOOP.y:200+i*40,vx:0,vy:0,cooldown:1}));stepPinball(blocked,1/120,false,false);assert.equal(blocked.balls.length,MAX_BALLS);assert.equal(blocked.balls[0].lockedFor,undefined);
const occupied=createPinball();occupied.phase='playing';occupied.balls=[{x:SCOOP.x,y:SCOOP.y,vx:0,vy:0,cooldown:0,lockedFor:2},{x:SCOOP.x,y:SCOOP.y,vx:0,vy:0,cooldown:0}];stepPinball(occupied,1/120,false,false);assert.equal(occupied.balls.length,2);assert.equal(occupied.balls.filter(ball=>ball.lockedFor!==undefined).length,1);
const free=createPinball();free.phase='playing';free.balls=[{x:SCOOP.x,y:SCOOP.y,vx:0,vy:0,cooldown:0}];stepPinball(free,1/120,false,false);free.balls[1].y=TABLE.height+80;free.balls[1].launching=false;stepPinball(free,1/120,false,false);assert.equal(free.round,1);assert.equal(free.phase,'playing');assert.equal(free.balls.length,1,'locked ball keeps the current round alive');
console.log('PASS six powered flippers, shots reaching upper targets, legal knight moves, free lock ball, occupied/full locks and round accounting.');
