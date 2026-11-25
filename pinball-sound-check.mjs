import assert from 'node:assert/strict';
import {createPinball,launchBall,stepPinball,hitTarget,TABLE,TARGETS,SCOOP,RAMP_PATH,flipper} from './src/pinballPhysics.ts';
const ball=(x,y,vx=0,vy=0)=>({x,y,vx,vy,cooldown:0,featureCooldown:10});
function playing(balls){return {...createPinball(),phase:'playing',balls};}
function tick(state,frames=1,left=false,right=false){const events=[];for(let i=0;i<frames;i++)stepPinball(state,1/120,left,right,event=>events.push(event));return events;}
const launch=createPinball(),launched=[];launchBall(launch,event=>launched.push(event));launchBall(launch,event=>launched.push(event));assert.equal(launched.filter(event=>event.kind==='launch').length,1);
const controls=createPinball();const pressed=tick(controls,90,true);assert.equal(pressed.filter(event=>event.kind==='flipper-up').length,1);const released=tick(controls,90);assert.equal(released.filter(event=>event.kind==='flipper-down').length,1);
const quiet=playing([ball(240,1000)]);assert.equal(tick(quiet).length,0);
for(const [x,y,vx,vy] of [[40,1000,-300,0],[440,1000,300,0],[240,40,0,-300]])assert(tick(playing([ball(x,y,vx,vy)])).some(event=>event.kind==='wall'));
assert(tick(playing([ball(50,1111,250,0)])).some(event=>event.kind==='rail'));
const target=TARGETS[1];assert(tick(playing([ball(target.x,target.y-target.r-5,0,200)])).some(event=>event.kind==='bumper'));
const f=flipper(true,.1);assert(tick(playing([ball(f.x+(f.tipX-f.x)*.6,f.y+(f.tipY-f.y)*.6-14,0,180)]),1,true).some(event=>event.kind==='flipper-hit'));
const multi=playing([ball(230,1000,100),ball(247,1000,-100)]),events=tick(multi);assert.equal(events.filter(event=>event.kind==='ball-ball').length,1);assert(multi.balls[0].vx<0&&multi.balls[1].vx>0);assert.equal(tick(multi).filter(event=>event.kind==='ball-ball').length,0);
const overlap=playing([ball(240,1000,100),ball(240,1000,-100)]);tick(overlap);assert(overlap.balls.every(ball=>Number.isFinite(ball.x+ball.y+ball.vx+ball.vy)));
const lock=playing([{...ball(SCOOP.x,SCOOP.y),featureCooldown:0}]);const locked=tick(lock);assert(locked.some(event=>event.kind==='lock'));assert(locked.some(event=>event.kind==='launch'));assert(tick(lock,365).some(event=>event.kind==='release'));
const ramp=playing([{...ball(RAMP_PATH[0].x,RAMP_PATH[0].y,0,-100),featureCooldown:0}]);assert(tick(ramp).some(event=>event.kind==='ramp-enter'));assert(tick(ramp,600).some(event=>event.kind==='ramp-complete'));
const check=playing([]),checkEvents=[];for(let i=1;i<6;i++)hitTarget(check,i,event=>checkEvents.push(event));hitTarget(check,0,event=>checkEvents.push(event));assert(checkEvents.some(event=>event.kind==='checkmate'));
const drain=playing([ball(240,TABLE.height+31)]);drain.round=3;const drained=tick(drain);assert(drained.some(event=>event.kind==='drain'));assert(drained.some(event=>event.kind==='game-over'));assert.equal(drain.phase,'over');
for(const event of [...events,...locked,...drained])assert(event.intensity>0&&event.intensity<=1&&Number.isFinite(event.x));
console.log('PASS actual wall, rail, flipper and ball collisions; one-shot controls; lock, launch, ramp, checkmate and drain events; finite equal-mass collision response.');
