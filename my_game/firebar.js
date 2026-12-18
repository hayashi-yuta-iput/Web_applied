// ファイアバー：作る・入れる・動かす・描く（足すものの形）
// 持つもの：createBar・bars・resetBars 
// 毎回どう変えるか：updateBars・collideWithBars・ballsOf
// どう描くか：drawBars・ballsOf
const BALL_COUNT = 5;    // 1本の火の玉の数
const BALL_GAP = 20;     // 火の玉の間（px）
const BALL_SIZE = 14;    // 火の玉の大きさ（当たり判定は四角）

// ① 作る：中心・今の角度・回る速さ（ラジアン/秒）
function createBar(cx, cy, speed) {
  return { cx: cx, cy: cy, angle: 0, speed: speed };
}

// ② 入れる
let bars = [];

// 最初の値（★ main.js の resetGame から呼ばれる）
function resetBars() {
  bars = [];
  bars.push(createBar(940, 160, 0.8));   // 1本目：ゆっくり
  bars.push(createBar(1180, 160, -0.8)); // 2本目：逆回転でゆっくり
}

// 1本の火の玉の場所を、四角（x・y・w・h）の配列にして返す（９-３の式）
function ballsOf(bar) {
  const balls = [];
  for (let i = 1; i <= BALL_COUNT; i++) {
    const dist = i * BALL_GAP;
    const x = bar.cx + Math.cos(bar.angle) * dist;
    const y = bar.cy + Math.sin(bar.angle) * dist;
    balls.push({ x: x - BALL_SIZE / 2, y: y - BALL_SIZE / 2, w: BALL_SIZE, h: BALL_SIZE });
  }
  return balls;
}

// ③ 動かす
function updateBars(dt) {
  for (const bar of bars) {
    bar.angle = bar.angle + bar.speed * dt;
  }
}

// 当たったら HP を減らす（８-１と同じ：当たらない時間の間は減らさない）
function collideWithBars() {
  if (player.hitTimer > 0) {
    return;
  }
  for (const bar of bars) {
    for (const ball of ballsOf(bar)) {
      if (aabb(player, ball)) {
        player.hp = player.hp - 1;      // ★ player.js の値を書き換える
        player.hitTimer = HIT_TIME;
        return;
      }
    }
}
}

// ④ 描く
function drawBars() {
  for (const bar of bars) {
    ctx.fillStyle = "#64748b";
    ctx.fillRect(bar.cx - 5, bar.cy - 5, 10, 10);
    ctx.fillStyle = "#f97316";
    for (const ball of ballsOf(bar)) {
      ctx.fillRect(ball.x, ball.y, ball.w, ball.h);
    }
  }
}