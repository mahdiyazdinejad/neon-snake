import { Snake } from "./snake.js";
import { Sounds } from "./sounds.js";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const W = 800, H = 600, CELL = 25, COLS = 30, ROWS = 20;
const SX = 25, SY = 75, BW = 750, BH = 500;
const C = {
  bg: "#080f19", grid: "#0f3723", border: "#46beff",
  glow: "#1464b4", red: "#ff283c", white: "#fff", bonus: "#ffd223"
};
const skins = {
  GREEN: "#32ff64", CYAN: "#00e6ff", PURPLE: "#b446ff",
  RED: "#ff3246", GOLD: "#ffc81e"
};
const danger = [
  [25,75],[50,75],[75,75],[25,100],[25,125],
  [750,75],[725,75],[700,75],[750,100],[750,125],
  [25,550],[50,550],[75,550],[25,525],[25,500],
  [750,550],[725,550],[700,550],[750,525],[750,500]
];
const key = p => `${p.x},${p.y}`;
const same = (a,b) => a && b && a.x === b.x && a.y === b.y;
const sounds = new Sounds();

// Telegram Mini App
const tg = window.Telegram?.WebApp;
const inTelegram = Boolean(tg?.initData) || (tg && tg.platform !== "unknown");
const tgHas = v => inTelegram && tg.isVersionAtLeast(v);
if (inTelegram) {
  tg.ready();
  tg.expand();
  if (tgHas("6.1")) { tg.setHeaderColor("#080f19"); tg.setBackgroundColor("#080f19"); }
  if (tgHas("7.7")) tg.disableVerticalSwipes();
}
function vibrate(type) {
  if (!tgHas("6.1")) return;
  if (type === "error") tg.HapticFeedback.notificationOccurred("error");
  else tg.HapticFeedback.impactOccurred(type);
}
function exitApp() {
  sounds.play("exit");
  if (inTelegram) tg.close();
  else state = "menu";
}

let selectedSkin = localStorage.getItem("neonSnakeSkin") || "GREEN";
if (!skins[selectedSkin]) selectedSkin = "GREEN";
let record = Number(localStorage.getItem("neonSnakeRecord") || 0);
let snake, food, bonusFood, bonusTimeLeft, bonusLastUpdate, nextBonusScore;
let score = 0, state = "menu", paused = false, soundOn = true;
let moveDelay = 150, lastMove = performance.now(), gameOverAt = 0;
let gameOverSoundPlayed = false;
let lastDir = { x: 25, y: 0 };

if (tgHas("6.9")) {
  tg.CloudStorage.getItem("neonSnakeRecord", (err, value) => {
    if (err) return;
    record = Math.max(record, Number(value) || 0);
    localStorage.setItem("neonSnakeRecord", String(record));
  });
}

const rects = {
  play: [300,290,200,55], skins: [300,365,200,55], exit: [300,440,200,55],
  skinBack: [300,450,200,55], pause: [372,20,50,35],
  resume: [300,260,200,55], sound: [300,330,200,55], gameExit: [300,400,200,55],
  again: [300,270,200,55], menu: [300,345,200,55], overExit: [300,420,200,55]
};

function randomBonusThreshold(current = 0) {
  return current + (Math.floor(Math.random() * 6) + 5) * 10;
}
function position(x,y) { return {x,y}; }
function spawnFood(excludeBonus = false) {
  const occupied = new Set(snake.body.map(key));
  danger.forEach(([x,y]) => occupied.add(`${x},${y}`));
  if (excludeBonus && bonusFood) occupied.add(key(bonusFood));
  const available = [];
  for (let r=0; r<ROWS; r++) for (let c=0; c<COLS; c++) {
    const p = position(SX+c*CELL, SY+r*CELL);
    if (!occupied.has(key(p))) available.push(p);
  }
  return available.length ? available[Math.floor(Math.random()*available.length)] : null;
}
function spawnBonus() {
  const occupied = new Set(snake.body.map(key));
  danger.forEach(([x,y]) => occupied.add(`${x},${y}`));
  if (food) occupied.add(key(food));
  const available = [];
  for (let r=0; r<ROWS; r++) for (let c=0; c<COLS; c++) {
    const p = position(SX+c*CELL, SY+r*CELL);
    if (!occupied.has(key(p))) available.push(p);
  }
  return available.length ? available[Math.floor(Math.random()*available.length)] : null;
}
function resetGame() {
  snake = new Snake(skins[selectedSkin]);
  score = 0; food = spawnFood(); bonusFood = null; bonusTimeLeft = 0;
  bonusLastUpdate = performance.now(); nextBonusScore = randomBonusThreshold();
  paused = false; lastMove = performance.now(); gameOverAt = 0;
  gameOverSoundPlayed = false;
  lastDir = { ...snake.direction };
}
resetGame();

function drawText(text, x, y, size, color, weight = "normal") {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Arial`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text,x,y);
}
function button(name, label, color = C.border, dangerStyle = false) {
  const [x,y,w,h] = rects[name];
  const hover = pointer.x >= x && pointer.x <= x+w && pointer.y >= y && pointer.y <= y+h;
  ctx.fillStyle = dangerStyle ? "#41050d" : hover ? "#19414b" : "#0f232d";
  rounded(x,y,w,h,10); ctx.fill();
  ctx.strokeStyle = dangerStyle ? "#ff2338" : color;
  ctx.lineWidth = hover ? 3 : 2; rounded(x,y,w,h,10); ctx.stroke();
  drawText(label,x+w/2,y+h/2,25,C.white);
}
function rounded(x,y,w,h,r) {
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
}
let pointer = {x:-1,y:-1};
function mainMenu() {
  ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H);
  drawText("NEON SNAKE",400,145,65,"#32ffd2","bold");
  drawText("ARCADE EDITION",400,205,25,"#64aabe");
  for(let i=0;i<5;i++) {
    ctx.beginPath(); ctx.arc(340+i*30,250,12,0,Math.PI*2);
    ctx.fillStyle=skins[selectedSkin]; ctx.fill();
  }
  button("play","PLAY GAME","#32ffd2");
  button("skins","SKINS","#b464ff");
  button("exit","EXIT","#ff3c50");
}
function skinMenu() {
  ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H);
  drawText("SELECT SKIN",400,130,65,"#32ffd2","bold");
  Object.entries(skins).forEach(([name,color],i)=>{
    const x=150+i*105,y=300,w=85,h=85;
    ctx.fillStyle="#14232d"; rounded(x,y,w,h,12);ctx.fill();
    ctx.strokeStyle=name===selectedSkin?color:"#52616a";
    ctx.lineWidth=name===selectedSkin?3:1;rounded(x,y,w,h,12);ctx.stroke();
    for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(x+30+j*12,y+42,9,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
    ctx.beginPath();ctx.arc(x+57,y+42,11,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#000";ctx.beginPath();ctx.arc(x+60,y+38,2,0,Math.PI*2);ctx.fill();
    if(name===selectedSkin) drawText("SELECTED",x+42,y+110,13,C.white);
  });
  button("skinBack","BACK");
}
function drawGrid() {
  ctx.strokeStyle=C.grid;ctx.lineWidth=1;
  for(let x=SX;x<SX+BW;x+=CELL){ctx.beginPath();ctx.moveTo(x,SY);ctx.lineTo(x,SY+BH);ctx.stroke();}
  for(let y=SY;y<SY+BH;y+=CELL){ctx.beginPath();ctx.moveTo(SX,y);ctx.lineTo(SX+BW,y);ctx.stroke();}
}
function drawBorder() {
  ctx.lineWidth=8;ctx.strokeStyle=C.glow;rounded(13,63,774,524,14);ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=C.border;rounded(16,66,768,518,12);ctx.stroke();
  ctx.lineWidth=1;ctx.strokeStyle="#a0e1ff";rounded(19,69,762,512,10);ctx.stroke();
}
function drawPauseIcon() {
  ctx.fillStyle="#0f4132";rounded(372,20,50,35,8);ctx.fill();
  ctx.strokeStyle=C.border;ctx.lineWidth=2;rounded(372,20,50,35,8);ctx.stroke();
  ctx.fillStyle=C.white;ctx.fillRect(388,29,6,17);ctx.fillRect(400,29,6,17);
}
function drawPauseMenu() {
  ctx.fillStyle="rgba(0,0,0,.75)";ctx.fillRect(0,0,W,H);
  drawText("PAUSED",400,195,65,C.border,"bold");
  button("resume","RESUME");
  button("sound",`SOUND: ${soundOn?"ON":"OFF"}`);
  button("gameExit","EXIT");
}
function drawGame() {
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  drawGrid();drawBorder();
  danger.forEach(([x,y])=>{ctx.fillStyle=C.red;rounded(x,y,CELL,CELL,4);ctx.fill();});
  if(food){ctx.beginPath();ctx.arc(food.x+12,food.y+12,10,0,Math.PI*2);ctx.fillStyle=C.red;ctx.fill();}
  if(bonusFood){
    const cx=bonusFood.x+12,cy=bonusFood.y+12;
    ctx.beginPath();ctx.arc(cx,cy,16,0,Math.PI*2);ctx.fillStyle=C.bonus;ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle="#fffac0";ctx.stroke();
    ctx.fillStyle="#373737";ctx.fillRect(cx-20,cy-27,40,5);
    const remaining=40*Math.max(0,bonusTimeLeft)/5000;
    if(remaining>0){ctx.fillStyle="#50ff78";ctx.fillRect(cx-20,cy-27,remaining,5);}
  }
  snake.draw(ctx);
  ctx.textAlign="left";ctx.textBaseline="alphabetic";ctx.font="bold 21px Arial";
  ctx.fillStyle=C.white;ctx.fillText(`SCORE: ${score}`,450,31);
  ctx.fillStyle="#ffd750";ctx.fillText(`RECORD: ${record}`,450,55);
  drawPauseIcon();
  if(paused)drawPauseMenu();
}
function drawGameOver() {
  ctx.fillStyle="#0f0508";ctx.fillRect(0,0,W,H);
  drawText("GAME OVER",400,190,65,"#ff192d","bold");
  button("again","PLAY AGAIN","#ff2338",true);
  button("menu","MAIN MENU","#ff2338",true);
  button("overExit","EXIT","#ff2338",true);
}
function saveRecord() {
  if(score>record){record=score;localStorage.setItem("neonSnakeRecord",String(record));
    if(tgHas("6.9"))tg.CloudStorage.setItem("neonSnakeRecord",String(record));
  }
}
function setDirection(name) {
  if(paused || state!=="game") return;
  const dirs={up:{x:0,y:-25},down:{x:0,y:25},left:{x:-25,y:0},right:{x:25,y:0}};
  const next=dirs[name]; if(!next)return;
  const d=lastDir;
  if(next.x===-d.x && next.y===-d.y)return;
  snake.direction=next;
}
function finishGame(now) {
  if(state==="gameover")return;
  state="gameover-wait";gameOverAt=now;vibrate("error");
  if(soundOn){sounds.gameOver();gameOverSoundPlayed=true;}
}
function update(now) {
  if(state!=="game" || paused)return;
  if(bonusFood){
    bonusTimeLeft-=now-bonusLastUpdate;
    bonusLastUpdate=now;
    if(bonusTimeLeft<=0){bonusFood=null;bonusTimeLeft=0;}
  }
  if(now-lastMove<moveDelay)return;
  const head=snake.body[0],d=snake.direction;
  const next=position(SX+(head.x+d.x-SX+BW)%BW,SY+(head.y+d.y-SY+BH)%BH);
  const eating=same(next,food),bonusEating=same(next,bonusFood);
  const growing = eating || bonusEating;

  // Check collisions BEFORE moving so the snake stops on its last safe cell.
  const hitsObstacle = danger.some(([x,y]) => next.x === x && next.y === y);
  // The tail's current cell is safe to enter only when it moves away this turn.
  const bodyToCheck = growing ? snake.body : snake.body.slice(0, -1);
  const hitsSelf = bodyToCheck.some(segment => same(segment, next));

  if (hitsObstacle || hitsSelf) {
    finishGame(now);
    return;
  }

  snake.move(growing);
  lastDir={...d};
  if(growing)vibrate("medium");
  if(eating){
    score+=10;saveRecord();food=spawnFood();
    if(!food){finishGame(now);return;}
    if(!bonusFood && score>=nextBonusScore){
      bonusFood=spawnBonus();
      if(bonusFood){bonusTimeLeft=5000;bonusLastUpdate=now;}
      nextBonusScore=randomBonusThreshold(score);
    }
  }
  if(bonusEating){
    const points=Math.max(10,Math.ceil(Math.max(0,bonusTimeLeft)/1000)*10);
    score+=points;saveRecord();bonusFood=null;bonusTimeLeft=0;
  }
  lastMove=now;
  const h=snake.body[0];
  if(danger.some(([x,y])=>h.x===x&&h.y===y) || snake.body.slice(1).some(p=>same(p,h)))finishGame(now);
}
function hit(name,p) {
  const [x,y,w,h]=rects[name];return p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;
}
function pointerPosition(e) {
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
function clickAt(p) {
  if(state==="menu"){
    if(hit("play",p)){sounds.play("start");resetGame();state="game";}
    else if(hit("skins",p)){sounds.play("click");state="skins";}
    else if(hit("exit",p)){exitApp();}
  } else if(state==="skins"){
    if(hit("skinBack",p)){sounds.play("click");state="menu";return;}
    Object.entries(skins).forEach(([name],i)=>{
      const x=150+i*105,y=300;
      if(p.x>=x&&p.x<=x+85&&p.y>=y&&p.y<=y+85){
        sounds.play(name===selectedSkin?"click":"skin");
        selectedSkin=name;localStorage.setItem("neonSnakeSkin",name);
      }
    });
  } else if(state==="game"){
    if(paused){
      if(hit("resume",p)){sounds.play("resume");paused=false;lastMove=performance.now();bonusLastUpdate=performance.now();}
      else if(hit("sound",p)){soundOn=!soundOn;sounds.enabled=soundOn;if(soundOn)sounds.play("toggle");}
      else if(hit("gameExit",p)){sounds.play("click");state="menu";paused=false;}
    } else if(hit("pause",p)){sounds.play("pause");paused=true;}
  } else if(state==="gameover"){
    if(hit("again",p)){sounds.play("start");resetGame();state="game";}
    else if(hit("menu",p)){sounds.play("click");resetGame();state="menu";}
    else if(hit("overExit",p)){exitApp();}
  }
}
canvas.addEventListener("pointermove",e=>{pointer=pointerPosition(e);});
canvas.addEventListener("pointerdown",e=>{sounds.ensure();clickAt(pointerPosition(e));});
window.addEventListener("keydown",e=>{
  const map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  if(map[e.key]){e.preventDefault();setDirection(map[e.key]);}
  if(e.key==="Escape"&&state==="game"){
    paused=!paused;sounds.play(paused?"pause":"resume");
    lastMove=performance.now();bonusLastUpdate=performance.now();
  }
});
document.querySelectorAll("[data-dir]").forEach(btn=>{
  btn.addEventListener("pointerdown",e=>{e.preventDefault();sounds.ensure();setDirection(btn.dataset.dir);});
});
let swipeStart=null;
canvas.addEventListener("touchstart",e=>{if(e.touches.length===1)swipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
canvas.addEventListener("touchend",e=>{
  if(!swipeStart||!e.changedTouches.length)return;
  const t=e.changedTouches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>24)setDirection(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));
  swipeStart=null;
},{passive:true});

// Pause when the player leaves the app
function autoPause() { if (state === "game") paused = true; }
document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });
if (tgHas("8.0")) tg.onEvent("deactivated", autoPause);

function frame(now) {
  if (state === "game") {
    update(now);
    drawGame();
  }
  else if (state === "gameover-wait") {
    drawGame();

    if (now - gameOverAt >= 3000) {
      state = "gameover";
    }
  }
  else if (state === "menu") {
    mainMenu();
  }
  else if (state === "skins") {
    skinMenu();
  }
  else if (state === "gameover") {
    drawGameOver();
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
