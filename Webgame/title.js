// タイトル画面の要素
const titleScreenEl = document.getElementById("titleScreen");
const titleStockEl = document.getElementById("titleStock");
const tStockSpan = document.getElementById("tStock");
const startBtn = document.getElementById("startBtn");

// スタートボタンのイベントを登録（game.js から開始関数を受け取る）
function initTitle(onStart) {
  startBtn.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); // クリックが奥の3Dブロック操作に貫通しないようにする
    onStart();
  });
}

// タイトル画面を表示
function showTitle() {
  titleScreenEl.style.display = "flex";
  titleStockEl.style.display = "block";
}

// タイトル画面を隠す
function hideTitle() {
  titleScreenEl.style.display = "none";
  titleStockEl.style.display = "none";
}

// 練習中のストック表示を更新
function updateTitleStock(stock) {
  tStockSpan.textContent = stock;
}