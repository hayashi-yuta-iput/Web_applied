// 時計の秒針 ― 時刻 → 角度 → 針の先の位置

const cx = 200;   // 時計の中心
const cy = 200;
const R = 160;    // 文字盤の半径

//今の秒と、秒針の角度（updateで毎回決める）
let sec = 0;
let angle = 0;
function update(dt) {
  // 時計は dt を使わない。毎回、今の時刻から決め直す
  const now = new Date();
  sec = now.getSeconds(); //0~59
  angle = sec / 60 * Math.PI * 2 - Math.PI / 2; //1周(2π)の何割か。　12時に合わせて　90度ずらす
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 文字盤
  ctx.strokeStyle = "#e8eeff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

    // 秒針：角度 → 針の先の位置 → 線を引く
  const x = cx + Math.cos(angle) * 140;   // 中心から、横にどれだけ進むか
  const y = cy + Math.sin(angle) * 140;   // 中心から、縦にどれだけ進むか
 
  ctx.strokeStyle = "#ff6b6b";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x, y);
  ctx.stroke();
 
  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("sec = " + sec, 10, 20);
}