// 斜めに動くと速くなる ― 向きを長さ1にそろえる

const SPEED = 200;   // 動く速さ（px/秒）
const dot = { x: 320, y: 200, vx: 0, vy: 0 };

// 押しているキー（４-６と同じ形）
const keys = {};
document.addEventListener("keydown", (e) => { keys[e.code] = true; });
document.addEventListener("keyup", (e) => { keys[e.code] = false; });

function update(dt) {
  // 押しているキーから、向き（dx, dy）を決める
  let dx = 0;
  let dy = 0;
  if (keys["ArrowRight"]) { dx = dx + 1; }
  if (keys["ArrowLeft"])  { dx = dx - 1; }
  if (keys["ArrowDown"])  { dy = dy + 1; }
  if (keys["ArrowUp"])    { dy = dy - 1; }

    // 向き（dx, dy）の長さ len を出す（Math.hypot）
  const len = Math.hypot(dx, dy);
  // もし len が 0 より大きければ
  if (len > 0) {
    // dx を len で割る
    dx = dx / len;
    // dy を len で割る
    dy = dy / len;
  }
  // 向き × 速さ ＝ 速さのベクトル
  dot.vx = dx * SPEED;
  dot.vy = dy * SPEED;
  dot.x = dot.x + dot.vx * dt;
  dot.y = dot.y + dot.vy * dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#7ef5e1";
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, 10, 0, Math.PI * 2);
  ctx.fill();

  // 今の速さ（速さのベクトルの長さ）を出す
  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("vx = " + dot.vx.toFixed(0) + "   vy = " + dot.vy.toFixed(0), 10, 20);
  ctx.fillText("速さ = " + Math.hypot(dot.vx, dot.vy).toFixed(0), 10, 40);
}