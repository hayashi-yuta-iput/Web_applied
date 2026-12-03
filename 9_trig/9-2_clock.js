// 長針と短針 ― 同じ関数で3本描く

const cx = 200;
const cy = 200;
const R = 160;

// 針ごとの「1周の何割か」（0〜1。update で毎回決める。短針・長針は手順3で使う）
let hourRate = 0;
let minRate = 0;
let secRate = 0;

function update(dt) {
  const now = new Date();
  const h = now.getHours() % 12;           // 0〜11
  const m = now.getMinutes();              // 0〜59
  const s = now.getSeconds();              // 0〜59
  const ms = now.getMilliseconds();        // 0〜999
  hourRate = (h + m / 60) / 12;            // 短針：分の分だけ少し進む
  minRate = (m + s / 60) / 60;             // 長針：秒の分だけ少し進む
  secRate = (s + ms / 1000) / 60;          // なめらか
}

// 針を1本描く：角度（12時が 0 の割合 0〜1）と、長さ・色・太さを渡す
function drawHand(rate, length, color, width) {
  const angle = rate * Math.PI * 2 - Math.PI / 2;
  const x = cx + Math.cos(angle) * length;
  const y = cy + Math.sin(angle) * length;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x, y);
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#e8eeff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  
  // 目盛り（12個の白い丸）
  ctx.fillStyle = "#e8eeff";
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * 145;
    const y = cy + Math.sin(angle) * 145;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
    drawHand(hourRate, 80, "#e8eeff", 6);    // 短針
  drawHand(minRate, 120, "#e8eeff", 4);    // 長針
  drawHand(secRate, 140, "#ff6b6b", 2);    // 秒針
}