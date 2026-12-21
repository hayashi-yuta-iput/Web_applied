// 敵：作る・入れる・動かす・描く（足すものの形）

const MAX_ENEMIES = 5; // 敵は、同時にこの数まで
const PATROL_RESPAWN_TIME = 4;
const DEAD_TIME = 0.15; // ▼ 追加：倒されてから白く表示される時間（秒）

// ① 作る：敵を1体作って返す関数（呼ぶたびに、新しい敵が1体できる）
function createEnemy(x, vx, type = "normal") {
  const baseY = type === "spiral" ? 220 : floor.y - 32;
  // ▼ 修正：途中の // コメントと余分な } を削除
  return {
    x: x,
    y: baseY,
    w: 32,
    h: 32,
    vx: vx,
    alive: true,
    deadTimer: 0,
    type: type,
    startX: x,
    baseX: x,
    baseY: baseY,
    angle: 0,
    radius: 45,
    rotSpeed: 5,
    flashTimer: 0   // [白く光る]
  };
}
function createBoss(x, y) {
  return {
    type: "boss",
    x: x,
    y: y,
    w: 64,          // 通常の2倍の大きさ
    h: 64,
    vx: -90,        // 最初は左へゆっくり動く
    vy: 0,
    hp: 5,          // 5回当てると倒せる
    maxHp: 5,
    minX: 1220,     // 動き回る左の端（30.5列目あたり）
    maxX: 1460,     // 動き回る右の端（ゴールの少し手前）
    dead: false,
    deadTimer: 0,
    hitTimer: 0,    // 当たった瞬間に白く光らせる用
  };
}
// ② 入れる：敵をまとめて入れる配列（７-６で入れ直すので let）
let enemies = [];
let spawnTimer = 0; // 敵を出すタイマー
let nextSpawn = 2;  // 次の敵を出すまでの時間（秒）
let patrolRespawnTimer = 0;

// 最初の敵を入れ直す（★ main.js の resetGame から呼ばれる）
function resetEnemies() {
enemies = [];
  // 道中の敵（上段がスカスカにならないよう、浮いた足場の高さにも配置）
  enemies.push(createEnemy(520, 80));               // 13列：穴の合間の床
  enemies.push(createEnemy(760, -90, "patrol"));    // 19列：2つ目の穴の先
  // 最後のボス（34列目・地面の上）
  enemies.push(createBoss(1360, floor.y - 64));

  spawnTimer = 0;
  nextSpawn = 0.5;
  patrolRespawnTimer = 0;
}

// 敵を時間で出す（タイマーの形・くり返す）
function spawnEnemies(dt) {
  if (camera.x > 850) {
    return;
  }
  spawnTimer = spawnTimer + dt;
  if (spawnTimer >= nextSpawn) {
    if (enemies.length < MAX_ENEMIES) {
      const r = Math.random();
      if (r < 0.4) {
        enemies.push(createEnemy(camera.x, 100));                      // 画面の左の端から、右へ（１１-５）
      } else if (r < 0.8) {
        enemies.push(createEnemy(camera.x + canvas.width - 32, -100)); // 画面の右の端から、左へ（１１-５）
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
    if (!enemy.alive) {
      enemy.deadTimer = enemy.deadTimer - dt;
      continue;
    }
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
    } else if (enemy.type === "patrol") {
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
      if (enemy.x + enemy.w > STAGE_W) {      // ステージの右の端（１１-５）
      enemy.x = STAGE_W - enemy.w;
        enemy.vx = -enemy.vx;
      }
    }
  }

  // ▼ 追加：白く表示する時間が終わった敵を配列から消す
  enemies = enemies.filter((enemy) => enemy.alive || enemy.deadTimer > 0);
}

// プレイヤーとぶつかったとき：上から落ちてきたときだけ、敵を倒す
function collideWithEnemies(prevBottom) {
  for (const enemy of enemies) {
    // ▼ 追加：すでに倒されて白くなっている敵とは当たり判定をしない
    if (!enemy.alive) {
      continue;
    }

    if (aabb(player, enemy) && prevBottom <= enemy.y && player.vy > 0) {
      enemy.alive = false;
      enemy.deadTimer = DEAD_TIME;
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
}

// ④ 描く：配列の敵を1体ずつ取り出して描く
function drawEnemies() {
  for (const enemy of enemies) {
    // ▼ 修正：} else if に繋げ、余分な } を削除
    if (!enemy.alive) {
      ctx.fillStyle = "#ffffff";
    } else if (enemy.type === "spiral") {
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