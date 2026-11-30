const canvas = document.getElementById("battleCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 390;
const HEIGHT = 520;

canvas.width = WIDTH;
canvas.height = HEIGHT;

// テスト用の味方キャラクター
const characters = [
  {
    x: 75, y: 400, radius: 23,
    color: "#4287e8", label: "1",
    attack: 10000, type: "reflect",
    vx: 0, vy: 0,
    touchingEnemies: new Set()
  },
  {
    x: 155, y: 400, radius: 23,
    color: "#4287e8", label: "2",
    attack: 10000, type: "pierce",
    vx: 0, vy: 0,
    touchingEnemies: new Set()
  },
  {
    x: 235, y: 400, radius: 23,
    color: "#4287e8", label: "3",
    attack: 10000, type: "reflect",
    vx: 0, vy: 0,
    touchingEnemies: new Set()
  },
  {
    x: 315, y: 400, radius: 23,
    color: "#4287e8", label: "4",
    attack: 10000, type: "pierce",
    vx: 0, vy: 0,
    touchingEnemies: new Set()
  }
];

let enemies = [];

let selectedCharacter = null;
let dragging = false;
let dragX = 0;
let dragY = 0;

// ステージデータの読み込み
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

// 円を描画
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

// 敵を描画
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
  // 現段階では属性・弱点補正なし
  return Math.floor(character.attack);
}

// 敵への接触処理
function checkEnemyCollision(character) {
  for (const enemy of enemies) {
    if (enemy.currentHp <= 0) continue;

    const dx = character.x - enemy.x;
    const dy = character.y - enemy.y;

    const distance = Math.sqrt(dx * dx + dy * dy);
    const minDistance = character.radius + enemy.radius;

    const isTouching = distance < minDistance;
    const wasTouching =
      character.touchingEnemies.has(enemy.internalId);

    if (isTouching && !wasTouching) {
      const damage = calculateDamage(character, enemy);

      enemy.currentHp = Math.max(
        0,
        enemy.currentHp - damage
      );

      console.log(
        `${enemy.name} に ${damage} ダメージ！`
      );

      if (enemy.currentHp === 0) {
        console.log(`${enemy.name} を撃破！`);
      }

      // 反射タイプは敵にぶつかると反射
      if (character.type === "reflect") {
        const nx = dx / (distance || 1);
        const ny = dy / (distance || 1);

        const dot =
          character.vx * nx +
          character.vy * ny;

        character.vx -= 2 * dot * nx;
        character.vy -= 2 * dot * ny;

        // 敵の外側に移動させる
        character.x = enemy.x + nx * (minDistance + 1);
        character.y = enemy.y + ny * (minDistance + 1);
      }
    }

    if (isTouching) {
      character.touchingEnemies.add(enemy.internalId);
    } else {
      character.touchingEnemies.delete(enemy.internalId);
    }
  }

  // 撃破した敵を除去
  enemies = enemies.filter(enemy => enemy.currentHp > 0);
}

// タッチ位置を取得
function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

// キャラクターを選択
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

  selectedCharacter.vx = dx * 0.12;
  selectedCharacter.vy = dy * 0.12;

  dragging = false;
  selectedCharacter = null;
}

canvas.addEventListener("pointerup", releaseCharacter);
canvas.addEventListener("pointercancel", releaseCharacter);

// 毎フレームの更新
function update() {
  characters.forEach(character => {
    if (dragging && character === selectedCharacter) {
      return;
    }

    if (character.vx === 0 && character.vy === 0) {
      return;
    }

    character.x += character.vx;
    character.y += character.vy;

    character.vx *= 0.99;
    character.vy *= 0.99;

    // 左右の壁
    if (character.x < character.radius) {
      character.x = character.radius;
      character.vx = Math.abs(character.vx);
    }

    if (character.x > WIDTH - character.radius) {
      character.x = WIDTH - character.radius;
      character.vx = -Math.abs(character.vx);
    }

    // 上下の壁
    if (character.y < character.radius) {
      character.y = character.radius;
      character.vy = Math.abs(character.vy);
    }

    if (character.y > HEIGHT - character.radius) {
      character.y = HEIGHT - character.radius;
      character.vy = -Math.abs(character.vy);
    }

    // 敵との接触判定
    checkEnemyCollision(character);

    // 十分に遅くなったら停止
    if (
      Math.abs(character.vx) < 0.1 &&
      Math.abs(character.vy) < 0.1
    ) {
      character.vx = 0;
      character.vy = 0;
    }
  });

  drawField();
  requestAnimationFrame(update);
}

async function startGame() {
  await loadStage();
  update();
}

startGame();

console.log("Battle system initialized");
