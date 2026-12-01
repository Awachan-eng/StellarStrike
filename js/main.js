const canvas = document.getElementById("battleCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 390;
const HEIGHT = 520;

// 物理計算設定
const ALPHA = 3.7;
const BETA = 0.000000429;
const STOP_SPEED = 0.05;
const MAX_STEP_DISTANCE = 4;

// 味方キャラクター
const characters = [
  {
    x: 75, y: 400, radius: 23,
    color: "#4287e8", label: "1",
    attack: 10000, speed: 100,
    type: "reflect",
    battleType: "balance",
    vx: 0, vy: 0,
    touchingEnemies: new Set(),
    contactSpeedMultiplier: 1,
    moveFrames: 0
  },
  {
    x: 155, y: 400, radius: 23,
    color: "#4287e8", label: "2",
    attack: 10000, speed: 50,
    type: "pierce",
    battleType: "balance",
    vx: 0, vy: 0,
    touchingEnemies: new Set(),
    contactSpeedMultiplier: 1,
    moveFrames: 0
  },
  {
    x: 235, y: 400, radius: 23,
    color: "#4287e8", label: "3",
    attack: 10000, speed: 200,
    type: "reflect",
    battleType: "balance",
    vx: 0, vy: 0,
    touchingEnemies: new Set(),
    contactSpeedMultiplier: 1,
    moveFrames: 0
  },
  {
    x: 315, y: 400, radius: 23,
    color: "#4287e8", label: "4",
    attack: 10000, speed: 400,
    type: "pierce",
    battleType: "balance",
    vx: 0, vy: 0,
    touchingEnemies: new Set(),
    contactSpeedMultiplier: 1,
    moveFrames: 0
  }
];

let enemies = [];

let selectedCharacter = null;
let dragging = false;
let dragX = 0;
let dragY = 0;

// 自然減速を含む現在速度
function calculateSpeed(character) {
  const speed = character.speed;
  const t = character.moveFrames;

  const naturalSpeed =
    ALPHA *
    Math.sqrt(speed) *
    Math.exp(
      -BETA * Math.pow(t, 5) / Math.pow(speed, 2)
    );

  return naturalSpeed * character.contactSpeedMultiplier;
}

// 接触時の減速率を取得
function getContactSlowdown(character) {
  if (character.battleType === "power") {
    return character.type === "reflect" ? 0.30 : 0.50;
  }

  return character.type === "reflect" ? 0.20 : 0.40;
}

// ステージデータ読み込み
async function loadStage() {
  try {
    const response = await fetch(
      "./data/quests/0001/stages/0001.json"
    );

    if (!response.ok) {
      throw new Error("ステージデータを読み込めません");
    }

    const stage = await response.json();

    enemies = stage.enemies.map((enemy, index) => ({
      ...enemy,
      currentHp: enemy.hp,
      maxHp: enemy.hp,
      internalId: index
    }));

    drawField();

  } catch (error) {
    console.error(error);
    alert("ステージデータの読み込みに失敗しました。");
  }
}

// 円の描画
function drawCircle(x, y, radius, color, label) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);

  ctx.fillStyle = color;
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

// 敵の描画
function drawEnemy(enemy) {
  drawCircle(
    enemy.x,
    enemy.y,
    enemy.radius,
    "#d94b4b",
    "敵"
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "center";

  ctx.fillText(
    `${enemy.currentHp.toLocaleString()} / ${enemy.maxHp.toLocaleString()}`,
    enemy.x,
    enemy.y + enemy.radius + 17
  );
}

// 発射方向の矢印
function drawArrow(character) {
  const dx = character.x - dragX;
  const dy = character.y - dragY;

  const length = Math.sqrt(dx * dx + dy * dy);

  if (length < 5) return;

  const ratio = Math.min(length, 120) / length;

  const endX = character.x + dx * ratio;
  const endY = character.y + dy * ratio;

  ctx.beginPath();
  ctx.moveTo(character.x, character.y);
  ctx.lineTo(endX, endY);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();

  const angle = Math.atan2(dy, dx);
  const size = 12;

  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - size * Math.cos(angle - Math.PI / 6),
    endY - size * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    endX - size * Math.cos(angle + Math.PI / 6),
    endY - size * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();

  ctx.fillStyle = "#ffffff";
  ctx.fill();
}

// フィールド描画
function drawField() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#30394b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  enemies.forEach(drawEnemy);

  characters.forEach(character => {
    drawCircle(
      character.x,
      character.y,
      character.radius,
      character.color,
      character.label
    );
  });

  if (dragging && selectedCharacter) {
    drawArrow(selectedCharacter);
  }
}

// ダメージ計算
function calculateDamage(character, enemy) {
  const attack = character.attack;

  const directHitMultiplier =
    character.directHitMultiplier ?? 1;

  const enemyDirectMultiplier =
    enemy.directHitMultiplier ?? 1;

  const attributeMultiplier =
    character.attributeMultiplier ?? 1;

  const enemyAttributeMultiplier =
    enemy.attributeMultiplier ?? 1;

  const defense = enemy.defense ?? 0;

  const damage = Math.floor(
    attack *
    directHitMultiplier *
    enemyDirectMultiplier *
    attributeMultiplier *
    enemyAttributeMultiplier -
    defense
  );

  return Math.max(1, damage);
}

// 敵との接触判定
function checkEnemyCollision(character) {
  const currentlyTouching = new Set();

  for (const enemy of enemies) {
    if (enemy.currentHp <= 0) continue;

    const dx = character.x - enemy.x;
    const dy = character.y - enemy.y;

    const distance = Math.sqrt(dx * dx + dy * dy);
    const minDistance = character.radius + enemy.radius;

    if (distance >= minDistance) continue;

    currentlyTouching.add(enemy.internalId);

    // 新しく接触したときだけ処理
    if (!character.touchingEnemies.has(enemy.internalId)) {

      // ダメージ
      const damage = calculateDamage(character, enemy);

      enemy.currentHp = Math.max(
        0,
        enemy.currentHp - damage
      );

      console.log(
        `${enemy.name} に ${damage.toLocaleString()} ダメージ！`
      );

      if (enemy.currentHp === 0) {
        console.log(`${enemy.name} を撃破！`);
      }

      // 接触による減速
      const slowdown = getContactSlowdown(character);

      character.contactSpeedMultiplier *= (1 - slowdown);

      console.log(
        `${character.label} 接触減速：${Math.round(slowdown * 100)}%`
      );

      console.log(
        `現在の速度倍率：${(character.contactSpeedMultiplier * 100).toFixed(1)}%`
      );
    }

    // 反射タイプは敵に当たると反射
    if (character.type === "reflect") {
      const nx = dx / (distance || 1);
      const ny = dy / (distance || 1);

      const dot =
        character.vx * nx +
        character.vy * ny;

      if (dot < 0) {
        character.vx -= 2 * dot * nx;
        character.vy -= 2 * dot * ny;
      }

      character.x = enemy.x + nx * (minDistance + 0.5);
      character.y = enemy.y + ny * (minDistance + 0.5);
    }
  }

  // 現在接触している敵を記録
  character.touchingEnemies = currentlyTouching;

  // 撃破した敵を削除
  enemies = enemies.filter(enemy => enemy.currentHp > 0);
}

// 壁との衝突判定
function checkWallCollision(character) {
  const r = character.radius;

  if (character.x < r) {
    character.x = r;
    character.vx = Math.abs(character.vx);
  }

  if (character.x > WIDTH - r) {
    character.x = WIDTH - r;
    character.vx = -Math.abs(character.vx);
  }

  if (character.y < r) {
    character.y = r;
    character.vy = Math.abs(character.vy);
  }

  if (character.y > HEIGHT - r) {
    character.y = HEIGHT - r;
    character.vy = -Math.abs(character.vy);
  }
}

// キャラクターの移動
function moveCharacter(character) {
  // このフレームの移動距離
  const distance = calculateSpeed(character);

  if (distance < STOP_SPEED) {
    character.vx = 0;
    character.vy = 0;
    return;
  }

  const steps = Math.max(
    1,
    Math.ceil(distance / MAX_STEP_DISTANCE)
  );

  const stepX = character.vx * distance / steps;
  const stepY = character.vy * distance / steps;

  for (let i = 0; i < steps; i++) {
    character.x += stepX;
    character.y += stepY;

    checkWallCollision(character);
    checkEnemyCollision(character);
  }

  // 経過フレームを更新
  character.moveFrames++;
}

// タッチ位置取得
function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

// キャラクター選択
canvas.addEventListener("pointerdown", event => {
  const position = getCanvasPosition(event);

  selectedCharacter = characters.find(character => {
    const dx = position.x - character.x;
    const dy = position.y - character.y;

    return Math.sqrt(dx * dx + dy * dy)
      <= character.radius + 10;
  });

  if (selectedCharacter) {
    dragging = true;
    dragX = position.x;
    dragY = position.y;

    canvas.setPointerCapture(event.pointerId);
    drawField();
  }
});

// 引っ張り操作
canvas.addEventListener("pointermove", event => {
  if (!dragging) return;

  const position = getCanvasPosition(event);

  dragX = position.x;
  dragY = position.y;

  drawField();
});

// 発射
function releaseCharacter() {
  if (!dragging || !selectedCharacter) return;

  const dx = selectedCharacter.x - dragX;
  const dy = selectedCharacter.y - dragY;

  const length = Math.sqrt(dx * dx + dy * dy);

  if (length > 0) {
    selectedCharacter.vx = dx / length;
    selectedCharacter.vy = dy / length;
  } else {
    selectedCharacter.vx = 0;
    selectedCharacter.vy = 0;
  }

  // 新しいショットなので接触減速をリセット
  selectedCharacter.moveFrames = 0;
  selectedCharacter.contactSpeedMultiplier = 1;
  selectedCharacter.touchingEnemies.clear();

  dragging = false;
  selectedCharacter = null;
}

canvas.addEventListener("pointerup", releaseCharacter);
canvas.addEventListener("pointercancel", releaseCharacter);

// ゲーム更新
function update() {
  characters.forEach(character => {
    if (dragging && character === selectedCharacter) {
      return;
    }

    if (character.vx === 0 && character.vy === 0) {
      return;
    }

    moveCharacter(character);
  });

  drawField();

  requestAnimationFrame(update);
}

// ゲーム開始
async function startGame() {
  await loadStage();
  update();
}

startGame();

console.log("Formula-based movement system initialized");
