const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
// 持つもの：canvas・ctx・TILE・map・STAGE_W・floor・camera・blocksOf
// 毎回どう変えるか：updateCamera
// どう描くか：drawStage
// ステージ：マップ（データ）と、それを読む決まり（１１-５）
const TILE = 40;   // タイル1枚の大きさ（px）

// "#" はブロック、"G" はゴール（１１-６）、"." はなにもない。横 40 列 × 縦 9 行
// 列の目盛り（上の行が10の位、下の行が1の位）
// 0         1         2         3
// 0123456789012345678901234567890123456789
const map = [
  
  "........................................", // row 0
  "........................................", // row 1
  "........................................", // row 2
  "........................................", // row 3
  "........................................", // row 4
  "........................................", // row 5
  ".....##......##...##...##...............", // row 6: 練習段差 / 浮く足場 / 狭い足場（30列以降は広く空ける）
  "......................................G.", // row 7: ゴールの旗(col 38)
  "##########..####..###..####..###########", // row 8: 穴は29列までで終わり、30〜39列は平らなボス部屋
];


const STAGE_W = map[0].length * TILE;   // ステージの横の長さ（px）
const floor = { y: 320 };               // 地面の高さ（敵が歩く高さ）

const camera = { x: 0 };                // 画面の左の端が、ステージのどこか

// ブロックの場所を、四角の配列にして返す（１１-２と同じ）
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
// ゴールの場所を、四角にして返す（１１-６）
function goalOf() {
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      if (map[row][col] === "G") {
        return { x: col * TILE, y: row * TILE, w: TILE, h: TILE };
      }
    }
  }
  return null;   // ゴールがないマップ
}

// カメラ：プレイヤーを追い、ステージの端で止める（１１-３と同じ）（★ main.js の update から呼ばれる）
function updateCamera() {
  camera.x = player.x + player.w / 2 - canvas.width / 2;
  if (camera.x < 0) {
    camera.x = 0;
  }
  if (camera.x > STAGE_W - canvas.width) {
    camera.x = STAGE_W - canvas.width;
  }
}

// ステージを描く（★ main.js の draw から呼ばれる）
function drawStage() {
  ctx.fillStyle = "#203060";
  for (const b of blocksOf()) {
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
    const goal = goalOf();             // １１-６
  if (goal) {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(goal.x + 16, goal.y, 8, goal.h);   // 旗の棒
    ctx.fillRect(goal.x + 24, goal.y, 14, 10);      // 旗
  }
}