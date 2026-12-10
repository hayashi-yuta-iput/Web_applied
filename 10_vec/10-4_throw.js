// 放物線で投げる ― 向き × 速さ で投げて、重力で落とす

const GRAVITY = 600;        // 重力（px/秒²）（６-１と同じ形）
const THROW_SPEED = 520;    // 投げる速さ（px/秒）
const GROUND_Y = 380;
const start = { x: 60, y: 360 };   // 投げる場所
const mouse = { x: 300, y: 150 };
const ball = { x: 60, y: 360, vx: 0, vy: 0, flying: false };   // 投げた玉

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

// 投げる向き：投げる場所からマウスへの角度（９-６と同じ）
function aimAngle() {
  return Math.atan2(mouse.y - start.y, mouse.x - start.x);
}
// canvas をクリックしたら（pointerdown）
canvas.addEventListener("pointerdown", () => {
  // 投げる向き a を出す（aimAngle）
  const a = aimAngle();

  // 玉の位置を、投げる場所にする
  ball.x = start.x;
  ball.y = start.y;

  // 玉の速さ ＝ (cos a, sin a) × 投げる速さ
  ball.vx = Math.cos(a) * THROW_SPEED;
  ball.vy = Math.sin(a) * THROW_SPEED;

  // 玉を「飛んでいる」にする
  ball.flying = true;
});
// 1回分、玉を動かす（飛んでいる玉にも、点線の予想にも使う）
function moveBall(b, dt) {
  //b.vy = b.vy + GRAVITY * dt;   // 速さに重力を足す（６-１）
  b.x = b.x + b.vx * dt;
  b.y = b.y + b.vy * dt;
}

function update(dt) {
  if (!ball.flying) {
    return;
  }
  moveBall(ball, dt);
  if (ball.y > GROUND_Y) {
    ball.y = GROUND_Y;
    ball.flying = false;   // 地面に着いたら止める
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#203060";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    
  const a = aimAngle();

    // 投げる前に、飛ぶ道すじを点で出す（同じ moveBall を先に回す）
  const p = { x: start.x, y: start.y, vx: Math.cos(a) * THROW_SPEED, vy: Math.sin(a) * THROW_SPEED };
  ctx.fillStyle = "#64748b";
  for (let i = 1; i <= 160; i++) {
    moveBall(p, 1 / 60);                 // 1/60 秒ずつ、先に動かしてみる
    if (p.y > GROUND_Y) {
      break;
    }
    if (i % 4 === 0) {
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);   // 4回に1回だけ点を描く
    }
  }

  ctx.fillStyle = "#facc15";
  ctx.fillRect(start.x - 8, start.y - 8, 16, 16);
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("角度 = " + Math.round(-a * 180 / Math.PI) + "度（上向きを＋）", 10, 20);
  ctx.fillText("飛んだ距離 = " + Math.round(ball.x - start.x), 10, 40);
}