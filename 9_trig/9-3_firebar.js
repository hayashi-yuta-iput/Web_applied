// 回るもの ― 時計の式で、ファイアバーを作る

// 持つもの：中心・今の角度・回る速さ（ラジアン/秒）
const bar = { cx: 200, cy: 200, angle: 0, speed: 1.5 };
const BALL_COUNT = 6;
const BALL_GAP = 22;

function update(dt) {
  // 毎回、角度を「速さ × dt」だけ増やす（５-４で位置を動かしたのと同じ形）
  bar.angle = bar.angle + bar.speed * dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 中心
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.arc(bar.cx, bar.cy, 8, 0, Math.PI * 2);
  ctx.fill();

  // 火の玉：中心から 100px 離れた所
  ctx.fillStyle = "#f97316";
  for (let i = 1; i <= BALL_COUNT; i++) {
    const dist = i * BALL_GAP;
    const x = bar.cx + Math.cos(bar.angle) * dist;
    const y = bar.cy + Math.sin(bar.angle) * dist;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("angle = " + bar.angle.toFixed(2), 10, 20);
}