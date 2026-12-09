// 距離で当たり ― 中心の距離と、半径の和をくらべる

const target = { x: 320, y: 200, r: 60 };   // 止まっている円
const ball = { x: 100, y: 100, r: 30 };     // マウスで動かす円

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  ball.x = e.clientX - rect.left;
  ball.y = e.clientY - rect.top;
});

function update(dt) {
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 中心どうしの距離
  const dist = Math.hypot(ball.x - target.x, ball.y - target.y);

    // もし 距離が、2つの半径の和より小さければ（重なっていれば）
  if (dist < ball.r + target.r) {
    // 色を赤（"#ff6b6b"）にする
    ctx.fillStyle = "#ff6b6b";
  // そうでなければ
  } else {
    // 色を灰色（"#64748b"）にする
    ctx.fillStyle = "#64748b";
  }
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#7ef5e1";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  // 中心どうしを結ぶ線
  ctx.strokeStyle = "#e8eeff";
  ctx.beginPath();
  ctx.moveTo(target.x, target.y);
  ctx.lineTo(ball.x, ball.y);
  ctx.stroke();

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("距離 = " + dist.toFixed(0) + "   半径の和 = " + (ball.r + target.r), 10, 20);
}