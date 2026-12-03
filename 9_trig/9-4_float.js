// 揺れるもの ― sin で上下にふわふわ

let time = 0;   // 始まってからの時間（秒）

// 揺れるコイン：もとの高さ・揺れる幅・揺れる速さ
const coin = { x: 120, baseY: 200, amp: 30, speed: 3 };
const orbit = { cx: 280, cy: 200, r: 30, speed: 3 };

function update(dt) {
  time = time + dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 揺れる：縦だけ sin を使う（横は動かない）
  const y = coin.baseY + Math.sin(time * coin.speed) * coin.amp;
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(coin.x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  
    const angle = time * orbit.speed;
  const ox = orbit.cx + Math.cos(angle) * orbit.r;
  const oy = orbit.cy + Math.sin(angle) * orbit.r;
  ctx.beginPath();
  ctx.arc(ox, oy, 12, 0, Math.PI * 2);
  ctx.fill();
  
  // もとの高さの線
  ctx.strokeStyle = "#334155";
  ctx.beginPath();
  ctx.moveTo(60, coin.baseY);
  ctx.lineTo(340, coin.baseY);
  ctx.stroke();

  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("sin = " + Math.sin(time * coin.speed).toFixed(2), 10, 20);
}