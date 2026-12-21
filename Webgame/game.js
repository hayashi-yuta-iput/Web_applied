// 基本設定
const GRID_W = 16;
const GRID_H = 10;
const MIN_X = -GRID_W / 2;
const MAX_X = GRID_W / 2 - 1;
const MAX_STOCK = 10;
const EDIT_RANGE = 5;

// Three.js セットアップ
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.Fog(0x0f172a, 18, 40);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 6.5, 19);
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

// ブロック管理
const blockGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
const blockMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });
const blocks = new Map();

function keyOf(col, row) { return `${col},${row}`; }

function addBlock(col, row) {
  const k = keyOf(col, row);
  if (blocks.has(k)) return;
  const mesh = new THREE.Mesh(blockGeo, blockMat);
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

// カーソル（選択中のマスを示す枠）
const cursorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.02, 1.02, 1.02),
  new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true })
);
scene.add(cursorMesh);

// 迫ってくる壁
const wallMat = new THREE.MeshStandardMaterial({
  color: 0xef4444, transparent: true, opacity: 0.7, emissive: 0x7f1d1d
});
const dangerWall = {
  active: false,
  side: "left",
  lastSide: null, // 追加
  pos: 0,
  targetPos: 0,   // 追加
  dir: 1,
  speed: 2.2,
  mesh: new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.5), wallMat)
};
scene.add(dangerWall.mesh);

let stock = MAX_STOCK;
let time = 0;
let gameState = "title"; // "title" | "play" | "gameover"
let wallTimer = 1.5;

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
  dangerWall.active = false;
  dangerWall.lastSide = null; // ← ここに追加
  dangerWall.mesh.visible = false;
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
  const sideLabel = { left: "左から →", right: "右から ←", top: "上から ↓", bottom: "下から ↑" };
  document.getElementById("nextWall").textContent = dangerWall.active ? sideLabel[dangerWall.side] : "待機中...";
}

function spawnRandomWall() {
  const sides = ["left", "right", "top", "bottom"].filter(s => s !== dangerWall.lastSide);
  const side = sides[Math.floor(Math.random() * sides.length)];

  dangerWall.side = side;
  dangerWall.lastSide = side;
  dangerWall.active = true;
  dangerWall.mesh.visible = true;
  dangerWall.speed = 2.0 + Math.min(2.5, time * 0.04);

  if (side === "left") {
    dangerWall.mesh.scale.set(1.2, GRID_H + 2, 1.5);
    dangerWall.pos = MIN_X - 2;
    dangerWall.dir = 1;
    dangerWall.targetPos = dangerWall.pos + (4 + Math.random() * 7);
  } else if (side === "right") {
    dangerWall.mesh.scale.set(1.2, GRID_H + 2, 1.5);
    dangerWall.pos = MAX_X + 2;
    dangerWall.dir = -1;
    dangerWall.targetPos = dangerWall.pos - (4 + Math.random() * 7);
  } else if (side === "top") {
    dangerWall.mesh.scale.set(GRID_W + 2, 1.2, 1.5);
    dangerWall.pos = GRID_H + 1;
    dangerWall.dir = -1;
    dangerWall.targetPos = dangerWall.pos - (3 + Math.random() * 4);
  } else {
    dangerWall.mesh.scale.set(GRID_W + 2, 1.2, 1.5);
    dangerWall.pos = -1.5;
    dangerWall.dir = 1;
    dangerWall.targetPos = dangerWall.pos + (3 + Math.random() * 4);
  }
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
    removeBlock(hoverCol, hoverRow);
    stock = Math.min(MAX_STOCK, stock + 1);
  } else if (stock > 0) {
    const overlapX = Math.abs(player.x - hoverCol) < (player.w / 2 + 0.45);
    const overlapY = player.y < hoverRow + 1 && player.y + player.h > hoverRow;
    if (!(overlapX && overlapY)) {
      addBlock(hoverCol, hoverRow);
      stock -= 1;
    }
  }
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
  document.getElementById("result").textContent = `生き残った時間: ${time.toFixed(1)} 秒`;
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
  }

  if (gameState === "play") {
    time += dt;

    if (!dangerWall.active) {
      wallTimer -= dt;
      if (wallTimer <= 0) spawnRandomWall();
    } else {
      dangerWall.pos += dangerWall.dir * dangerWall.speed * dt;

      if (dangerWall.side === "left" || dangerWall.side === "right") {
        dangerWall.mesh.position.set(dangerWall.pos, GRID_H / 2, 0);
        if (Math.abs(dangerWall.pos - player.x) < 0.85) gameOver();
      } else {
        dangerWall.mesh.position.set(-0.5, dangerWall.pos, 0);
        if (Math.abs(dangerWall.pos - (player.y + player.h / 2)) < 0.85) gameOver();
      }

      const reached =
        (dangerWall.dir === 1 && dangerWall.pos >= dangerWall.targetPos) ||
        (dangerWall.dir === -1 && dangerWall.pos <= dangerWall.targetPos);

      if (reached) {
        dangerWall.active = false;
        dangerWall.mesh.visible = false;
        wallTimer = 1.0;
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
initTitle(startGame); // title.js のスタートボタンに startGame を紐づけ
enterTitle();
requestAnimationFrame(loop);