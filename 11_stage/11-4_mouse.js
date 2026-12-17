// マウスの下のタイルを光らせる ― 画面の位置 → ステージの位置 → 何列目か

const TILE = 40;
const GRAVITY = 2000;
const JUMP_SPEED = 700;
const MOVE_SPEED = 240;

// 横 40 列 × 縦 9 行（1600 × 360）。画面（640）の2.5枚分
const map = [
  "........................................",
  "........................................",
  "........................................",
  "...........................####.........",
  "..........###...........................",
  "...................###..............#...",
  "....###.......#..........#....##....#...",
  "..............#..........#....##....#...",
  "######################...###############",
];
 
const STAGE_W = map[0].length * TILE;   // ステージの横の長さ（px）
const camera = { x: 0 };                // 画面の左の端が、ステージのどこか

// マウス：canvas の左上からの位置（８-６と同じ）＝画面の位置
const mouse = { x: -100, y: -100 };
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

const player = { x: 80, y: 200, w: 32, h: 32, vx: 0, vy: 0, isGrounded: false };

// 押しているキー（４-６と同じ形）。立っているときだけ跳べる
const keys = {};
document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space" && player.isGrounded) {
    player.vy = -JUMP_SPEED;
  }
});
document.addEventListener("keyup", (e) => { keys[e.code] = false; });

// 四角が重なっているか（６-４と同じ）
function aabb(a, b) {
  return a.x < b.x + b.w &&
         a.x + a.w > b.x &&
         a.y < b.y + b.h &&
         a.y + a.h > b.y;
}

// ブロックの場所を、四角（x・y・w・h）の配列にして返す（９-５の ballsOf と同じ形）
function blocksOf() {
  const blocks = [];
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      if (map[row][col] === "#") {
        blocks.push({ x: col * TILE, y: row * TILE, w: TILE, h: TILE });
      }
    }
  }
  return blocks;
}

function update(dt) {
  // 横：キーで速さを決めて、横だけ動かす
  player.vx = 0;
  if (keys["ArrowRight"]) { player.vx = MOVE_SPEED; }
  if (keys["ArrowLeft"])  { player.vx = -MOVE_SPEED; }
  player.x = player.x + player.vx * dt;

  // 横に動いてブロックと重なったら、横だけ戻す
  for (const b of blocksOf()) {
    if (aabb(player, b)) {
      if (player.vx > 0) {
        player.x = b.x - player.w;     // 右へ動いていた：ブロックの左に戻す
      } else if (player.vx < 0) {
        player.x = b.x + b.w;          // 左へ動いていた：ブロックの右に戻す
      }
    }
  }

  // 縦：重力で速さを変えて、縦だけ動かす（６-１）
  player.vy = player.vy + GRAVITY * dt;
  player.y = player.y + player.vy * dt;

  // isGrounded を false にしておく（乗っていたら、下で true にする）
  player.isGrounded = false;

  // ブロックを1つずつ b に取り出して、くり返す
  for (const b of blocksOf()) {
    // もし player と b が重なっていれば
    if (aabb(player, b)) {
      // もし 落ちていた（vy が 0 より大きい）ならば
      if (player.vy > 0) {
        // player.y を、b の上（b.y − player.h）にする
        player.y = b.y - player.h;
        // vy を 0 にする
        player.vy = 0;
        // isGrounded を true にする
        player.isGrounded = true;
      // そうでなく、もし 上がっていた（vy が 0 より小さい）ならば
      } else if (player.vy < 0) {
        // player.y を、b の下（b.y + b.h）にする
        player.y = b.y + b.h;
        // vy を 0 にする
        player.vy = 0;
      }
    }
  }
    // 穴に落ちたら、はじめの所に戻す
  if (player.y > canvas.height) {
    player.x = 80;
    player.y = 200;
    player.vy = 0;
  }
  // camera.x を、プレイヤーの中心（player.x ＋ 幅の半分）− 画面の幅の半分 にする
  camera.x = (player.x + player.w / 2) - canvas.width / 2;
    // もし camera.x が 0 より小さければ、0 にする
  if (camera.x < 0) {
    camera.x = 0;
  }
  // もし camera.x が（STAGE_W − 画面の幅）より大きければ、（STAGE_W − 画面の幅）にする
  if (camera.x > STAGE_W - canvas.width) {
    camera.x = STAGE_W - canvas.width;
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();                        // 道具の今の状態を覚えておく
  ctx.translate(-camera.x, 0);       // ステージ全体を、camera.x だけ左へずらして描く

  ctx.fillStyle = "#3b5bdb";
  for (const b of blocksOf()) {
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }

  ctx.fillStyle = "#7ef5e1";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  
  // ステージの位置 worldX ＝ マウスの x ＋ camera.x
 const worldX = mouse.x + camera.x;
  // 何列目 col ＝ worldX ÷ TILE を切り捨て（Math.floor）
 const col = Math.floor(worldX / TILE);
  // 何行目 row ＝ マウスの y ÷ TILE を切り捨て（Math.floor）
 const row = Math.floor(mouse.y/ TILE);
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.strokeRect(col * TILE, row * TILE, TILE, TILE);   // col 列目・row 行目のタイルに枠
  ctx.lineWidth = 1;

  ctx.restore();                     // ずらすのをやめる（ここから下は画面の位置）

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("x = " + player.x.toFixed(0) + "   y = " + player.y.toFixed(0) + "   camera.x = " + camera.x.toFixed(0), 10, 20);
  ctx.fillText("マウス：col = " + col + "   row = " + row, 10, 40);
}
