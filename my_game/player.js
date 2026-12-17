// プレイヤー：決まった数・今の値・キー・動き・描き方

const GRAVITY = 2000;
const JUMP_SPEED = 700;
const MOVE_SPEED = 240;
const MAX_JUMPS = 2;          // 地面を離れてから跳べる回数（2段ジャンプ）
const FALL_GRAVITY_RATE = 2;  // 落ちるときは、重力を何倍にするか
const MAX_HP =3;
const HIT_TIME=1;
const player = { x: 80, y: 20, w: 32, h: 32, vx: 0, vy: 0, isGrounded: false, jumpsLeft: MAX_JUMPS, state: "idle", frameIndex: 0, frameTimer: 0, facing: 1,hp: MAX_HP,hitTimer: 0,aim: 0 };

// 最初の値に戻す（★ main.js の resetGame から呼ばれる）
function resetPlayer() {
  player.x = 80;
  player.y = 20;
  player.vx = 0;
  player.vy = 0;
  player.jumpsLeft = MAX_JUMPS;
  player.hp = MAX_HP;
  player.hitTimer = 0;
}

//コマを並べた画像（一コマ32×32）
const playerImg = new Image();
playerImg.src="7-3_bird.png";
const FRAME_SIZE =32;
const FRAME_TIME = 0.12;

// 状態ごとに、画像の何段目を使うか（row）と、コマの数（count）
const ANIMS = {
  idle: { row: 0, count: 2 },
  run:  { row: 1, count: 4 },
  jump: { row: 2, count: 2 },
  fall: { row: 3, count: 2 },
};

const STATE_COLORS={idle:"#7ef5e1",run:"#6dd3ff",jump:"#ffd166",fall:"#ff9999"};
const keys = {};
document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space" && player.jumpsLeft > 0) {
    player.vy = -JUMP_SPEED;
    player.jumpsLeft = player.jumpsLeft - 1;
  }
});
document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// 横に動いてブロックと重なったら、横だけ戻す（１１-５・１１-２と同じ）
function collideX() {
  for (const b of blocksOf()) {
    if (aabb(player, b)) {
      if (player.vx > 0) {
        player.x = b.x - player.w;     // 右へ動いていた：ブロックの左に戻す
      } else if (player.vx < 0) {
        player.x = b.x + b.w;          // 左へ動いていた：ブロックの右に戻す
      }
    }
  }
}
 
// 縦に動いてブロックと重なったら、縦だけ戻して、速さを決める（１１-５・１１-２と同じ）
function collideY() {
  player.isGrounded = false;
  for (const b of blocksOf()) {
    if (aabb(player, b)) {
      if (player.vy > 0) {
        player.y = b.y - player.h;     // 落ちていた：ブロックの上に乗せる
        player.vy = 0;
        player.isGrounded = true;
        player.jumpsLeft = MAX_JUMPS;  // 2段ジャンプの回数を戻す（６-６）
      } else if (player.vy < 0) {
        player.y = b.y + b.h;          // 上がっていた：ブロックの下に戻す
        player.vy = 0;
      }
    }
  }
}
//状態を決める関数
function decideState(){
  if(!player.isGrounded){
    if(player.vx<0){
      return "jump";
    }
    return "fall";
  }
  if(player.vx !==0){
    return "run";
  }
  return "idle";
}
// プレイヤーを動かす（★ main.js の update から呼ばれる）
function updatePlayer(dt) {
  player.vx=0;
  if (keys["ArrowRight"]) {
    player.vx=MOVE_SPEED;
  }
  if (keys["ArrowLeft"]) {
    player.vx=-MOVE_SPEED;
  }
  player.x=player.x+player.vx*dt;
  collideX();                    //11-5
    
    // 向き：動いているときだけ変える（止まったら、最後の向きのまま）
    if (player.vx > 0) {
    player.facing = 1;    // 右
  }
  if (player.vx < 0) {
    player.facing = -1;   // 左
  }
  const g = player.vy > 0 ? GRAVITY * FALL_GRAVITY_RATE : GRAVITY;
  player.vy = player.vy + g * dt;
  player.y = player.y + player.vy * dt;
  collideY();                   //11-5
 // 動かし終わったら、今の状態を決める。状態が変わったら、コマを最初に戻す
  const newState = decideState();
  if (newState !== player.state) {
    player.state = newState;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }
  // 当たらない時間（タイマーの形・続ける）：残っている間は、dt だけ減らす
  if (player.hitTimer > 0) {
    player.hitTimer = player.hitTimer - dt;
  }

    // 照準の向き：プレイヤーの中心から見たマウスの角度（９-６）
  const pcx = player.x + player.w / 2;
  const pcy = player.y + player.h / 2;
   // マウスは画面の位置なので、camera.x を足してステージの位置にする（１１-５）
  player.aim = Math.atan2(mouse.y - pcy, mouse.x + camera.x - pcx);   // y の差が先


  // コマ送り（タイマーの形）：コマの数は、今の状態のもの
  player.frameTimer = player.frameTimer + dt;
  if (player.frameTimer >= FRAME_TIME) {
    player.frameIndex = (player.frameIndex + 1) % ANIMS[player.state].count;
    player.frameTimer = 0;
  }
}

// プレイヤーを描く（★ main.js の draw から呼ばれる）
function drawPlayer() {
   if (player.hitTimer > 0) {
    ctx.globalAlpha = 0.4;   // 当たらない時間は、半透明で描く
   }
  //画像から一コマを切り出して描く
  const sx =player.frameIndex * FRAME_SIZE;
  const sy = ANIMS[player.state].row * FRAME_SIZE;
  ctx.save();                                                     // 道具の今の状態を覚えておく
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);  // 原点をキャラの中心へ移す
  ctx.scale(player.facing, 1);                                      // 左向き（-1）なら、左右を反対にする
  ctx.drawImage(playerImg, sx, sy, FRAME_SIZE, FRAME_SIZE, -player.w / 2, -player.h / 2, player.w, player.h);
  ctx.restore();                                                    // 道具の状態を元に戻す
  ctx.globalAlpha=1;
  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("vy = " + player.vy.toFixed(0) + "   jumpsLeft = " + player.jumpsLeft + "   state = " + player.state + "   frameIndex = " + player.frameIndex + "   hp = " + player.hp, 10, 20);
  ctx.fillText("aim = " + Math.round(player.aim * 180 / Math.PI), 10, 80);   // 照準の向き（度）（９-６）
}
// 砲身を描く：照準の向きに回して描く（９-６）（★ main.js の draw から呼ばれる）
function drawCannon() {
  ctx.save();                                                       // 道具の今の状態を覚えておく
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);  // 原点をキャラの中心へ移す
  ctx.rotate(player.aim);                                           // 照準の向きだけ回す
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(0, -3, 28, 6);                                       // 右向き（角度 0）に描く
  ctx.restore();                                                    // 道具の状態を元に戻す
}