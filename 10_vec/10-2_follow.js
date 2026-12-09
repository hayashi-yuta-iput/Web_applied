// マウスに近づく ― 差 → 長さ1 → 速さを掛ける

const SPEED = 150;
const dot = { x: 100, y: 200 };
const mouse = { x: 100, y: 200 };

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

function update(dt) {
  // 点からマウスへの差（ベクトル）
  const dx = mouse.x - dot.x;
  const dy = mouse.y - dot.y;
  const dist = Math.hypot(dx, dy);   // 差の長さ ＝ 距離

  // 1回に進む長さより近ければ、マウスの所で止める
  if (dist <= SPEED * dt) {
    dot.x = mouse.x;
    dot.y = mouse.y;
    return;
  }
  // 向き（長さ1）× 速さ × dt だけ進む
  dot.x = dot.x + dx / dist * SPEED * dt;
  dot.y = dot.y + dy / dist * SPEED * dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // 点からマウスへの線
  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(dot.x, dot.y);
  ctx.lineTo(mouse.x, mouse.y);
  ctx.stroke();

  ctx.fillStyle = "#7ef5e1";
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("距離 = " + Math.hypot(mouse.x - dot.x, mouse.y - dot.y).toFixed(0), 10, 20);
}