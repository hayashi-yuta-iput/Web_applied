// 土台：canvas・ゲームループ・dt。このファイルは書き換えない
// 課題のファイルに update(dt) と draw() を書くと、毎回呼ばれる

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

let last = 0;

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.033);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// 課題のファイルまで全部読み込んでから動かし始める
window.addEventListener("load", () => {
  last = performance.now();
  requestAnimationFrame(loop);
});