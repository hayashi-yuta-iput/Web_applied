// マップを文字で書く ― 2次元の配列でタイルを並べる

const TILE = 40;   // タイル1枚の大きさ（px）

// マップ：1つの文字列が、横1行。"#" はブロック、"." はなにもない
// 横 16 文字 × 縦 9 行（16 × 40 = 640、9 × 40 = 360）
const map = [
  "................",
  "................",
  "................",
  ".....####.......",
  "..........###...",
  "................",
  "....###.......#.",
  "..............#.",
  "#######...######",
];

function update(dt) {
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const row = 8;   // いちばん下の行（0 から数えて 8 行目）だけを見る
  for (let row = 0; row < map.length; row++) {
  // 列（col）を 0 から、その行の文字の数より小さい間、1つずつ増やしてくり返す
  for (let col = 0; col < map[row].length; col++) {
    // もし row 行目・col 列目の文字が "#" ならば
    if (map[row][col] === "#") {
      // x ＝ 列 × TILE、y ＝ 行 × TILE の場所に、四角を描く
      ctx.fillStyle = "#3b5bdb";
      ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
    }
  }
  }
  ctx.fillStyle = "#e8eeff";
  ctx.font = "14px monospace";
  ctx.fillText("行の数 = " + map.length + "   列の数 = " + map[0].length, 10, 20);
}