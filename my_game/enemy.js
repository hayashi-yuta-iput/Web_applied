// 敵：作る・入れる・動かす・描く（足すものの形）

const MAX_ENEMIES = 8; // 敵は、同時にこの数まで
const PATROL_RESPAWN_TIME = 4;

// ① 作る：敵を1体作って返す関数（呼ぶたびに、新しい敵が1体できる）
function createEnemy(x, vx, type = "normal") {
  const baseY = type === "spiral" ? 220 : floor.y - 32;
  // ▼ 修正：y を baseY に、base を baseX に修正
  return { x: x, y: baseY, w: 32, h: 32, vx: vx, alive: true, type: type, startX: x, baseX: x, baseY: baseY, angle: 0, radius: 45, rotSpeed: 5 };
}

// ② 入れる：敵をまとめて入れる配列（７-６で入れ直すので let）
let enemies = [];
let spawnTimer = 0; // 敵を出すタイマー
let nextSpawn = 2;  // 次の敵を出すまでの時間（秒）
let patrolRespawnTimer = 0;

// 最初の敵を入れ直す（★ main.js の resetGame から呼ばれる）
function resetEnemies() {
  enemies = [];
  enemies.push(createEnemy(200, 110));
  enemies.push(createEnemy(380, -140));
  enemies.push(createEnemy(540, 90));
  enemies.push(createEnemy(450, 120, "patrol"));
  enemies.push(createEnemy(600, -70, "spiral"));

  spawnTimer = 0;
  nextSpawn = 0.5;
  patrolRespawnTimer = 0;
}

// 敵を時間で出す（タイマーの形・くり返す）
function spawnEnemies(dt) {
  spawnTimer = spawnTimer + dt;
  if (spawnTimer >= nextSpawn) {
    if (enemies.length < MAX_ENEMIES) {
      // ▼ 修正：変数 r を定義して確率で振り分ける
      const r = Math.random();
      if (r < 0.4) {
        enemies.push(createEnemy(0, 100));                      // 左の端から、右へ
      } else if (r < 0.8) {
        enemies.push(createEnemy(canvas.width - 32, -100));     // 右の端から、左へ
      } else {
        enemies.push(createEnemy(canvas.width - 32, -70, "spiral"));
      }
    }
    spawnTimer = 0;
    if (score < 1000) {
      nextSpawn = 0.6 + Math.random() * 1.2;
    } else {
      nextSpawn = 0.3 + Math.random() * 0.5;
    }
  }

  let hasPatrol = false;
  for (const enemy of enemies) {
    if (enemy.type === "patrol") {
      hasPatrol = true;
    }
  }
  if (!hasPatrol) {
    patrolRespawnTimer = patrolRespawnTimer + dt;
    if (patrolRespawnTimer >= PATROL_RESPAWN_TIME) {
      const spawnX = Math.random() < 0.5 ? 150 : 450;
      enemies.push(createEnemy(spawnX, 120, "patrol"));
      patrolRespawnTimer = 0;
    }
  }
}

// ③ 動かす：配列の敵を1体ずつ取り出して、同じ処理をする
function updateEnemies(dt) {
  for (const enemy of enemies) {
    if (enemy.type === "spiral") {
      enemy.baseX = enemy.baseX + enemy.vx * dt;
      enemy.angle = enemy.angle + enemy.rotSpeed * dt;
      enemy.x = enemy.baseX + Math.cos(enemy.angle) * enemy.radius;
      enemy.y = enemy.baseY + Math.sin(enemy.angle) * enemy.radius;

      // 端を越えたら折り返す
      if (enemy.baseX < 40) {
        enemy.baseX = 40;
        enemy.vx = -enemy.vx;
      }
      if (enemy.baseX > canvas.width - 40) {
        enemy.baseX = canvas.width - 40;
        enemy.vx = -enemy.vx;
      }
    } else if (enemy.type === "patrol") { // ▼ 修正：else if に変更
      enemy.x = enemy.x + enemy.vx * dt;
      if (enemy.x < enemy.startX - 80) {
        enemy.x = enemy.startX - 80;
        enemy.vx = -enemy.vx;
      }
      if (enemy.x > enemy.startX + 80) {
        enemy.x = enemy.startX + 80;
        enemy.vx = -enemy.vx;
      }
    } else {
      enemy.x = enemy.x + enemy.vx * dt;
      if (enemy.x < 0) {
        enemy.x = 0;
        enemy.vx = -enemy.vx;
      }
      if (enemy.x + enemy.w > canvas.width) {
        enemy.x = canvas.width - enemy.w;
        enemy.vx = -enemy.vx;
      }
    }
  }
}

// プレイヤーとぶつかったとき：上から落ちてきたときだけ、敵を倒す
function collideWithEnemies(prevBottom) {
  for (const enemy of enemies) {
    if (aabb(player, enemy) && prevBottom <= enemy.y && player.vy > 0) {
      enemy.alive = false;
      player.vy = -JUMP_SPEED / 2;

      if (enemy.type === "spiral") {
        score = score + 500;
      } else if (enemy.type === "patrol") {
        score = score + 300;
      } else {
        score = score + 100;
      }

    } else if (aabb(player, enemy) && player.hitTimer <= 0) {
      player.hp = player.hp - 1;
      player.hitTimer = HIT_TIME;
    }
  }
  enemies = enemies.filter((enemy) => enemy.alive);
}

// ④ 描く：配列の敵を1体ずつ取り出して描く
function drawEnemies() {
  for (const enemy of enemies) {
    // ▼ 修正：} else if に繋げて色分けが上書きされないように修正
    if (enemy.type === "spiral") {
      ctx.fillStyle = "#b197fc";
    } else if (enemy.type === "patrol") {
      ctx.fillStyle = "#ffa94d";
    } else {
      ctx.fillStyle = "#ff6b6b";
    }
    ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
  }

  ctx.fillStyle = "#e8eeff";
  ctx.fillText("敵 = " + enemies.length, 10, 40);
}