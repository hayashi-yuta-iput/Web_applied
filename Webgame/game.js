// 基本設定
const GRID_W = 16;
const GRID_H = 10;
const MIN_X = -GRID_W / 2;
const MAX_X = GRID_W / 2 - 1;
const MAX_STOCK = 7;
const EDIT_RANGE = 5;

// Three.js セットアップ
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.Fog(0x0f172a, 18, 40);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 19);
camera.lookAt(0, 4.5, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// ライト
scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(8, 16, 12);
dirLight.castShadow = true;
scene.add(dirLight);

// ステージ背景グリッド
const gridHelper = new THREE.GridHelper(GRID_W, GRID_W, 0x334155, 0x1e293b);
gridHelper.position.set(-0.5, 0, 0);
scene.add(gridHelper);

const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(GRID_W, GRID_H),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
);
backWall.position.set(-0.5, GRID_H / 2, -0.6);
backWall.receiveShadow = true;
scene.add(backWall);

// プレイヤー
const playerMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.9, 0.7),
  new THREE.MeshStandardMaterial({ color: 0x5eead4 })
);
playerMesh.castShadow = true;
scene.add(playerMesh);

const player = { x: 0, y: 2, vx: 0, vy: 0, w: 0.7, h: 0.9, onGround: false };

// ブロック管理（範囲内と範囲外で色を分ける）
const blockGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
const blockMatIn = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });  // 範囲内：明るい水色
const blockMatOut = new THREE.MeshStandardMaterial({ color: 0x334155 }); // 範囲外：暗い青グレー
const blockMatNext = new THREE.MeshStandardMaterial({ color: 0xf97316 }); // ★ 追加：次に消えるブロック（オレンジ）
const blocks = new Map();

// プレイヤーから半径5マス以内をうっすら光らせるガイド表示
const rangeGroup = new THREE.Group();
const rangeCellGeo = new THREE.PlaneGeometry(0.94, 0.94);
const rangeCellMat = new THREE.MeshBasicMaterial({
  color: 0x4ade80, transparent: true, opacity: 0.08, side: THREE.DoubleSide
});
for (let r = 0; r < GRID_H; r++) {
  for (let c = MIN_X; c <= MAX_X; c++) {
    const cell = new THREE.Mesh(rangeCellGeo, rangeCellMat);
    cell.position.set(c, r + 0.5, -0.52);
    cell.userData = { col: c, row: r };
    rangeGroup.add(cell);
  }
}
scene.add(rangeGroup);

function keyOf(col, row) { return `${col},${row}`; }

function addBlock(col, row) {
  const k = keyOf(col, row);
  if (blocks.has(k)) return;
  const mesh = new THREE.Mesh(blockGeo, blockMatIn);
  mesh.position.set(col, row + 0.5, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  blocks.set(k, mesh);
}

function removeBlock(col, row) {
  const k = keyOf(col, row);
  const mesh = blocks.get(k);
  if (!mesh) return;
  scene.remove(mesh);
  blocks.delete(k);
}

// 範囲内のブロック・床ガイドの色を更新する関数
// 変更後
function updateRangeVisuals() {
  const oldestKey = blocks.size >= MAX_STOCK ? blocks.keys().next().value : null;

  for (const [k, mesh] of blocks) {
    if (k === oldestKey) {
      mesh.material = blockMatNext;
    } else {
      const [col, row] = k.split(",").map(Number);
      mesh.material = isInRange(col, row) ? blockMatIn : blockMatOut;
    }
  }
  for (const cell of rangeGroup.children) {
    cell.visible = isInRange(cell.userData.col, cell.userData.row);
  }
}

// カーソル（選択中のマスを示す枠）
const cursorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.02, 1.02, 1.02),
  new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true })
);
scene.add(cursorMesh);

// 迫ってくる壁（配列で複数管理する）
const wallMat = new THREE.MeshStandardMaterial({
  color: 0xef4444, transparent: true, opacity: 0.7, emissive: 0x7f1d1d
});
let walls = [];       // 現在動いている壁のリスト
let lastSide = null;  // 直前に出た方向

let stock = MAX_STOCK;
let time = 0;
let gameState = "title"; // "title" | "play" | "gameover"
let wallTimer = 1.5;
let phase = 1;           // 1: 通常 / 2: 速度変化(15秒〜) / 3: 壁2枚(25秒〜)
let pauseForBanner = 0;  // 告知バナー表示中の残り時間（秒）

const keys = {};
const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
let hoverCol = 0, hoverRow = 0;

// ステージの初期配置（タイトル・プレイ共通）
function setupStage() {
  for (const mesh of blocks.values()) scene.remove(mesh);
  blocks.clear();
  for (let c = -2; c <= 2; c++) addBlock(c, 1);

  player.x = 0;
  player.y = 3;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;

  stock = MAX_STOCK;
  time = 0;
  wallTimer = 1.5;
  phase = 1;
  pauseForBanner = 0;
  for (const w of walls) scene.remove(w.mesh);
  walls = [];
  lastSide = null;

  const banner = document.getElementById("phaseBanner");
  if (banner) banner.style.display = "none";

  updateRangeVisuals();
  updateHUD();
}

function enterTitle() {
  gameState = "title";
  setupStage();
  showTitle(); // title.js
  document.getElementById("hud").style.display = "none";
  document.getElementById("hint").style.display = "none";
  document.getElementById("msg").style.display = "none";
}

function startGame() {
  gameState = "play";
  setupStage();
  hideTitle(); // title.js
  document.getElementById("hud").style.display = "block";
  document.getElementById("hint").style.display = "block";
  document.getElementById("msg").style.display = "none";
}

function updateHUD() {
  document.getElementById("time").textContent = time.toFixed(1);
  document.getElementById("stock").textContent = stock;
  updateTitleStock(stock); // title.js
  const sideLabel = { left: "左→", right: "右←", top: "上↓", bottom: "下↑" };
  const text = walls.length > 0
    ? walls.map(w => sideLabel[w.side]).join(" / ")
    : "待機中...";
  document.getElementById("nextWall").textContent = text;
}

// 難易度アップ告知を出して2秒間壁を止める
function triggerPhase(newPhase, title, desc) {
  phase = newPhase;
  pauseForBanner = 2.0;

  for (const w of walls) scene.remove(w.mesh);
  walls = [];
  wallTimer = 0.5;

  const banner = document.getElementById("phaseBanner");
  if (banner) {
    document.getElementById("phaseTitle").textContent = title;
    document.getElementById("phaseDesc").textContent = desc;
    banner.style.display = "flex";
  }
}

// 15秒〜25秒は1枚、25秒以降は2枚
function getTargetWallCount() {
  if (phase >= 3) return 2;
  return 1;
}

function spawnRandomWall() {
  const usedSides = walls.map(w => w.side);
  let sides = ["left", "right", "top", "bottom"].filter(s => !usedSides.includes(s));
  if (sides.length === 0) sides = ["left", "right", "top", "bottom"];
  if (walls.length === 0 && lastSide) {
    sides = sides.filter(s => s !== lastSide);
  }

  const side = sides[Math.floor(Math.random() * sides.length)];
  lastSide = side;

  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.5), wallMat);
  scene.add(mesh);

// フェーズ2(15〜25秒)は途中で減速・加速、フェーズ4(45〜60秒)はスピードアップ
  let speed = 2.2;
  let speedPhase = false;
  if (phase === 2) {
    speed = Math.random() < 0.5 ? 1.2 : 3.8;
    speedPhase = true;
  } else if (phase === 4) {
    speed = 3.8; // 通常(2.2)より大幅に加速（お好みで 3.5〜4.5 に調整）
  }

  // ★ フェーズ3（2枚同時）のときだけサイズをランダム（最大2/3）にする
  const isPartial = (phase >= 3);
  let pos = 0, targetPos = 0, dir = 1;
  let center = 0;
  let len = 0;

  if (side === "left" || side === "right") {
    if (isPartial) {
      // フェーズ3：最小 2.5 〜 最大 ステージ高さの 2/3 のランダム
      const minLen = 2.5;
      const maxLen = GRID_H * (2 / 3);
      len = minLen + Math.random() * (maxLen - minLen);
      center = len / 2 + Math.random() * (GRID_H - len);
    } else {
      // フェーズ1, 2：壁一面（全高）
      len = GRID_H + 2;
      center = GRID_H / 2;
    }

    mesh.scale.set(1.2, len, 1.5);
    if (side === "left") {
      pos = MIN_X - 2;
      dir = 1;
      targetPos = pos + (4 + Math.random() * 7);
    } else {
      pos = MAX_X + 2;
      dir = -1;
      targetPos = pos - (4 + Math.random() * 7);
    }
  } else {
    if (isPartial) {
      // フェーズ3：最小 3.5 〜 最大 ステージ幅の 2/3 のランダム
      const minLen = 3.5;
      const maxLen = GRID_W * (2 / 3);
      len = minLen + Math.random() * (maxLen - minLen);
      center = MIN_X + len / 2 + Math.random() * (GRID_W - len);
    } else {
      // フェーズ1, 2：壁一面（全幅）
      len = GRID_W + 2;
      center = -0.5;
    }

    mesh.scale.set(len, 1.2, 1.5);
    if (side === "top") {
      pos = GRID_H + 1;
      dir = -1;
      targetPos = pos - (3 + Math.random() * 4);
    } else {
      pos = -1.5;
      dir = 1;
      targetPos = pos + (3 + Math.random() * 4);
    }
  }

  walls.push({ side, pos, targetPos, dir, speed, speedPhase, speedTimer: 0.7, center, len, mesh });
}

function isInRange(col, row) {
  const dx = col - Math.round(player.x);
  const dy = row - Math.floor(player.y);
  return (dx * dx + dy * dy) <= (EDIT_RANGE * EDIT_RANGE);
}

// 入力イベント
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space") {
    if (gameState === "gameover") {
      enterTitle();
    } else if (player.onGround) {
      player.vy = 11.5;
      player.onGround = false;
    }
  }
  if (e.code === "Enter" && (gameState === "title" || gameState === "gameover")) {
    startGame();
  }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });

window.addEventListener("pointermove", (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(planeZ, hit)) {
    hoverCol = Math.round(hit.x);
    hoverRow = Math.floor(hit.y);
    cursorMesh.position.set(hoverCol, hoverRow + 0.5, 0);
    const inRange = isInRange(hoverCol, hoverRow) &&
                    hoverCol >= MIN_X && hoverCol <= MAX_X &&
                    hoverRow >= 0 && hoverRow < GRID_H;
    cursorMesh.material.color.setHex(inRange ? 0x4ade80 : 0xf87171);
  }
});

window.addEventListener("pointerdown", () => {
  if (gameState === "gameover") return;
  if (hoverCol < MIN_X || hoverCol > MAX_X || hoverRow < 0 || hoverRow >= GRID_H) return;
  if (!isInRange(hoverCol, hoverRow)) return;

  const k = keyOf(hoverCol, hoverRow);
  if (blocks.has(k)) {
    // すでに置いてあるブロックをクリック → 削除してストックを戻す
    removeBlock(hoverCol, hoverRow);
    stock = Math.min(MAX_STOCK, stock + 1);
  } else {
    const overlapX = Math.abs(player.x - hoverCol) < (player.w / 2 + 0.45);
    const overlapY = player.y < hoverRow + 1 && player.y + player.h > hoverRow;
    if (!(overlapX && overlapY)) {
      // すでに最大数(7個)置かれている場合 → 一番古い（先頭の）ブロックを自動で削除
      if (blocks.size >= MAX_STOCK) {
        const oldestKey = blocks.keys().next().value;
        const [oldCol, oldRow] = oldestKey.split(",").map(Number);
        removeBlock(oldCol, oldRow);
        stock = Math.min(MAX_STOCK, stock + 1);
      }

      addBlock(hoverCol, hoverRow);
      stock = Math.max(0, MAX_STOCK - blocks.size);
    }
  }
  updateRangeVisuals();
  updateHUD();
});

function collides(px, py) {
  const left = px - player.w / 2;
  const right = px + player.w / 2;
  const bottom = py;
  const top = py + player.h;

  for (const mesh of blocks.values()) {
    const bx = mesh.position.x;
    const by = mesh.position.y - 0.5;
    if (right > bx - 0.48 && left < bx + 0.48 && top > by && bottom < by + 0.96) {
      return true;
    }
  }
  return false;
}

function gameOver() {
  gameState = "gameover";
  const title = document.querySelector("#msg h1");
  if (title) {
    title.textContent = "GAME OVER";
    title.style.color = "#f87171";
  }
  document.getElementById("result").textContent = `生き残った時間: ${time.toFixed(1)} 秒`;
  document.getElementById("msg").style.display = "flex";
}

function gameClear() {
  gameState = "gameover"; // Enterでリスタート / Spaceでタイトル戻りをそのまま使う
  const title = document.querySelector("#msg h1");
  if (title) {
    title.textContent = "GAME CLEAR!";
    title.style.color = "#4ade80";
  }
  document.getElementById("result").textContent = "60秒間 生き残った！";
  document.getElementById("msg").style.display = "flex";
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.033);
  last = now;

  if (gameState === "title" || gameState === "play") {
    let moveX = 0;
    if (keys["ArrowRight"] || keys["KeyD"]) moveX += 1;
    if (keys["ArrowLeft"] || keys["KeyA"]) moveX -= 1;
    player.vx = moveX * 6.5;

    const nextX = player.x + player.vx * dt;
    if (nextX >= MIN_X - 0.2 && nextX <= MAX_X + 0.2 && !collides(nextX, player.y)) {
      player.x = nextX;
    }

    player.vy -= 26 * dt;
    const nextY = player.y + player.vy * dt;
    if (!collides(player.x, nextY)) {
      player.y = nextY;
      player.onGround = false;
    } else {
      if (player.vy < 0) player.onGround = true;
      player.vy = 0;
    }

    if (player.y < -2.5) {
      if (gameState === "title") {
        player.x = 0;
        player.y = 4;
        player.vy = 0;
      } else {
        gameOver();
      }
    }

    playerMesh.position.set(player.x, player.y + player.h / 2, 0);
    updateRangeVisuals(); // 半径5マスの色分けを更新
  }

  if (gameState === "play") {
    // 告知バナー表示中（2秒間）は壁とタイマーを止める
    if (pauseForBanner > 0) {
      pauseForBanner -= dt;
      if (pauseForBanner <= 0) {
        const banner = document.getElementById("phaseBanner");
        if (banner) banner.style.display = "none";
      }
      renderer.render(scene, camera);
      return;
    }

    time += dt;

    // 15秒経過：スピード変化フェーズ（壁1枚）
    if (phase === 1 && time >= 15) {
      triggerPhase(2, "SPEED CHANGE!", "壁のスピードが途中で加速・減速する！");
      renderer.render(scene, camera);
      return;
    }
    // 25秒経過：壁2枚フェーズ（通常スピード）
    if (phase === 2 && time >= 25) {
      triggerPhase(3, "DOUBLE WALL!", "壁が2枚同時に迫ってくる！");
      renderer.render(scene, camera);
      return;
    }
    // ★ 追加：45秒経過：フェーズ4（2面＋加速）
    if (phase === 3 && time >= 45) {
      triggerPhase(4, "FINAL PHASE!", "2枚の壁が加速して迫ってくる！");
      renderer.render(scene, camera);
      return;
    }
    // ★ 追加：60秒経過：ゲームクリア
    if (time >= 60) {
      time = 60.0;
      updateHUD();
      gameClear();
      renderer.render(scene, camera);
      return;
    }

    // 目標の数より壁が少なければ、1秒間隔で補充する
    if (walls.length < getTargetWallCount()) {
      wallTimer -= dt;
      if (wallTimer <= 0) {
        spawnRandomWall();
        wallTimer = 1.0;
      }
    }

    // すべての壁を動かして判定する
    for (let i = walls.length - 1; i >= 0; i--) {
      const w = walls[i];

      // フェーズ2の間は、途中で減速・加速を切り替える
      if (w.speedPhase) {
        w.speedTimer -= dt;
        if (w.speedTimer <= 0) {
          w.speed = w.speed < 2.5 ? 4.0 : 1.0;
          w.speedTimer = 0.6 + Math.random() * 0.6;
        }
      }

      w.pos += w.dir * w.speed * dt;

        if (w.side === "left" || w.side === "right") {
        w.mesh.position.set(w.pos, w.center, 0);
        const hitX = Math.abs(w.pos - player.x) < 0.85;
        const hitY = Math.abs((player.y + player.h / 2) - w.center) < (w.len / 2 + player.h / 2 - 0.1);
        if (hitX && hitY) gameOver();
      } else {
        w.mesh.position.set(w.center, w.pos, 0);
        const hitY = Math.abs(w.pos - (player.y + player.h / 2)) < 0.85;
        const hitX = Math.abs(player.x - w.center) < (w.len / 2 + player.w / 2 - 0.1);
        if (hitY && hitX) gameOver();
      }

      const reached =
        (w.dir === 1 && w.pos >= w.targetPos) ||
        (w.dir === -1 && w.pos <= w.targetPos);

      if (reached) {
        scene.remove(w.mesh);
        walls.splice(i, 1);
      }
    }
    updateHUD();
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 起動時の初期化
initTitle(startGame);
enterTitle();
requestAnimationFrame(loop);