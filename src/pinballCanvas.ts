import { TABLE, TARGETS, RAILS, RAMP_PATH, KNIGHT_TOUR, SCOOP, FLIPPER_LEVELS, pinballCamera, flipper, type PinballState } from "./pinballPhysics";

/** Slow cabinet-light chase; reduced motion keeps the lamps steadily illuminated. */
export function pinballLampBrightness(state: PinballState, index: number, reducedMotion = false) {
  if (reducedMotion) return .42;
  const chase = (1 + Math.sin(state.clock * 2.8 - index * .72)) / 2;
  const hit = state.hits.some(time => time > 0) ? .15 : 0;
  return Math.min(1, .18 + chase * .68 + hit);
}

export function drawPinball(ctx: CanvasRenderingContext2D, state: PinballState, reducedMotion = false) {
  const {width:w,height:h}=TABLE;
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  const camera=pinballCamera(state,ctx.canvas.height);
  ctx.save();ctx.translate(0,-camera);
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#162c42");bg.addColorStop(1,"#080e1d");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  for(let row=0;row<24;row++)for(let col=0;col<8;col++){
    ctx.fillStyle=(row+col)%2?"#243b4a33":"#a0c6c008";
    ctx.fillRect(30+col*52.5,40+row*52.5,52.5,52.5);
  }
  // Background inserts and cabinet bulbs run the length of the tall playfield.
  let lamp=0;
  for(let y=74;y<1300;y+=72)for(const x of [16,464]){
    const intensity=pinballLampBrightness(state,lamp++,reducedMotion);
    ctx.save();ctx.globalAlpha=intensity;ctx.fillStyle=lamp%3?"#61efe0":"#ffbd64";
    ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=22;ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(let rank=0;rank<8;rank++){
    const intensity=pinballLampBrightness(state,rank*2,reducedMotion);
    ctx.save();ctx.globalAlpha=intensity*.13;ctx.fillStyle=rank%2?"#ad7cff":"#48e2d0";
    const glow=ctx.createRadialGradient(240,160+rank*142,4,240,160+rank*142,150);
    glow.addColorStop(0,ctx.fillStyle);glow.addColorStop(1,"#00000000");ctx.fillStyle=glow;ctx.fillRect(50,10+rank*142,380,300);ctx.restore();
  }
  ctx.lineWidth=5;ctx.strokeStyle="#4e90a2";ctx.beginPath();ctx.moveTo(30,1308);ctx.lineTo(30,70);ctx.quadraticCurveTo(30,30,70,30);ctx.lineTo(410,30);ctx.quadraticCurveTo(450,30,450,70);ctx.lineTo(450,1308);ctx.stroke();
  ctx.textAlign="center";ctx.fillStyle="#d9e5d8";ctx.font="bold 15px monospace";ctx.fillText("THE ROYAL TABLE",240,61);

  // A knight's L-shaped route replaces the circular loop. It runs above the table.
  for(let rank=0;rank<4;rank++)for(let file=0;file<4;file++){
    ctx.fillStyle=(rank+file)%2?"#244b59":"#91baa0";ctx.globalAlpha=.4;
    ctx.fillRect(144+file*48,576+rank*48,48,48);
  }
  ctx.globalAlpha=1;ctx.lineJoin="round";ctx.lineCap="round";
  for(const [color,width] of [["#35495f",22],["#0d172b",15],["#d2adff",3]] as const){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();RAMP_PATH.forEach((point,i)=>i?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));ctx.stroke();
  }
  const riding=state.balls.find(ball=>ball.rampDistance!==undefined);
  for(const [index,square] of KNIGHT_TOUR.entries()){
    ctx.save();ctx.globalAlpha=riding?pinballLampBrightness(state,index,reducedMotion):.65;
    ctx.fillStyle="#f0c987";ctx.shadowColor="#d8a2ff";ctx.shadowBlur=riding?16:0;
    ctx.beginPath();ctx.arc(square.x,square.y,8,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle="#172338";ctx.font="bold 10px monospace";ctx.fillText(String(index+1),square.x,square.y+3);
  }
  ctx.fillStyle="#e0bcff";ctx.font="bold 16px monospace";ctx.fillText("♞ KNIGHT’S TOUR +750",240,548);
  ctx.font="11px monospace";ctx.fillText("L-SHAPED MOVES · ATTACK THE KING",240,566);
  ctx.fillStyle="#d8b4ff";ctx.fillText("KNIGHT RAMP",350,1055);
  ctx.beginPath();ctx.arc(SCOOP.x,SCOOP.y,SCOOP.radius,0,Math.PI*2);ctx.fillStyle="#030711";ctx.fill();ctx.strokeStyle="#d2a0ff";ctx.lineWidth=5;ctx.stroke();
  const locked=state.balls.find(ball=>ball.lockedFor!==undefined);
  ctx.fillStyle="#dfbaff";ctx.font="bold 11px monospace";ctx.fillText(locked?`RELEASE ${Math.ceil(locked.lockedFor!)}s`: "CASTLING LOCK",88,832);
  ctx.font="10px monospace";ctx.fillText("LOCK = FREE BALL",88,847);
  for(const [i,target] of TARGETS.entries()){
    const lit=i===0?state.captured.length===5:state.captured.includes(i);
    ctx.shadowColor=lit?"#f6d385":"#83d9e2";ctx.shadowBlur=state.hits[i]>0?25:lit?12:0;
    ctx.beginPath();ctx.arc(target.x,target.y,target.r+5,0,Math.PI*2);ctx.fillStyle=lit?"#f6d385":"#48768b";ctx.fill();
    ctx.shadowBlur=0;ctx.beginPath();ctx.arc(target.x,target.y,target.r,0,Math.PI*2);ctx.fillStyle=state.hits[i]>0?"#dfe5c7":lit?"#564322":"#142a42";ctx.fill();
    ctx.fillStyle=state.hits[i]>0?"#132334":"#edf1d9";ctx.font=`${target.r*1.45}px Georgia`;ctx.fillText(target.glyph,target.x,target.y+target.r*.5);
    ctx.font="bold 10px monospace";ctx.fillStyle=lit?"#ffda88":"#bad0d8";ctx.fillText(i===0?"CHECKMATE":target.name.toUpperCase(),target.x,target.y+target.r+21);
  }
  ctx.strokeStyle="#c1a17a";ctx.lineWidth=10;
  for(const [x1,y1,x2,y2] of RAILS){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  for(const [level,config] of FLIPPER_LEVELS.entries()){
    for(const [left,amount] of [[true,state.left],[false,state.right]] as const){
      const f=flipper(left,amount,level);ctx.strokeStyle=amount>.5?"#f3d58c":level?"#a7bdff":"#94d7d4";
      ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=amount>.5?12:0;ctx.lineWidth=18;
      ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.tipX,f.tipY);ctx.stroke();ctx.shadowBlur=0;
      ctx.fillStyle="#223e53";ctx.beginPath();ctx.arc(f.x,f.y,6,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle="#a6c0d2";ctx.font="10px monospace";ctx.fillText(config.name.toUpperCase(),240,config.y+38);
  }
  ctx.font="bold 11px monospace";ctx.fillStyle=state.captured.length===5?"#ffda88":"#96b8c7";
  ctx.fillText(state.captured.length===5?"CHECK · STRIKE THE KING":"CAPTURE FIVE · CHALLENGE THE KING",240,955);
  for(const ball of state.balls){
    const fill=ctx.createRadialGradient(ball.x-3,ball.y-3,1,ball.x,ball.y,10);fill.addColorStop(0,"#fff");fill.addColorStop(.5,"#d0e8ef");fill.addColorStop(1,"#4f7d91");
    ctx.fillStyle=fill;ctx.shadowColor="#8be7ff";ctx.shadowBlur=12;ctx.beginPath();ctx.arc(ball.x,ball.y,TABLE.radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  }
  if(state.flash>0){ctx.fillStyle="#12293eea";ctx.fillRect(65,1077,350,47);ctx.fillStyle="#ffda88";ctx.font="bold 22px monospace";ctx.fillText("CHECKMATE · MULTIBALL",240,1107);}
  ctx.font="11px monospace";ctx.fillStyle="#b4cbd3";ctx.fillText("LEFT SHIFT",111,1287);ctx.fillText("RIGHT SHIFT",369,1287);
  if(state.phase!=="playing"){ctx.fillStyle="#071321dd";ctx.fillRect(80,1080,320,64);ctx.fillStyle="#f1edda";ctx.font="bold 22px monospace";ctx.fillText(state.phase==="over"?"GAME OVER":"SPACE TO LAUNCH",240,1109);ctx.font="12px monospace";ctx.fillText(`BALL ${state.round} / 3`,240,1130);}
  ctx.restore();
}
