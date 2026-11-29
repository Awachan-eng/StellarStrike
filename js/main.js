const canvas = document.getElementById("battleCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 390;
const HEIGHT = 520;

canvas.width = WIDTH;
canvas.height = HEIGHT;

const characters = [
  { x: 75, y: 400, radius: 23, color: "#4287e8", label: "1" },
  { x: 155, y: 400, radius: 23, color: "#4287e8", label: "2" },
  { x: 235, y: 400, radius: 23, color: "#4287e8", label: "3" },
  { x: 315, y: 400, radius: 23, color: "#4287e8", label: "4" }
];

const enemies = [
  { x: 110, y: 100, radius: 25, color: "#d94b4b", label: "敵" },
  { x: 280, y: 150, radius: 25, color: "#d94b4b", label: "敵" }
];

let selectedCharacter = null;
let dragging = false;
let dragX = 0;
let dragY = 0;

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
  const arrowSize = 12;

  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowSize * Math.cos(angle - Math.PI / 6),
    endY - arrowSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    endX - arrowSize * Math.cos(angle + Math.PI / 6),
    endY - arrowSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
}

function drawField() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#30394b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  enemies.forEach(enemy => {
    drawCircle(
      enemy.x,
      enemy.y,
      enemy.radius,
      enemy.color,
      enemy.label
    );
  });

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

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

canvas.addEventListener("pointerdown", event => {
  const position = getCanvasPosition(event);

  selectedCharacter = characters.find(character => {
    const dx = position.x - character.x;
    const dy = position.y - character.y;

    return Math.sqrt(dx * dx + dy * dy) <= character.radius + 10;
  });

  if (selectedCharacter) {
    dragging = true;
    dragX = position.x;
    dragY = position.y;
    canvas.setPointerCapture(event.pointerId);
    drawField();
  }
});

canvas.addEventListener("pointermove", event => {
  if (!dragging) return;

  const position = getCanvasPosition(event);
  dragX = position.x;
  dragY = position.y;

  drawField();
});

canvas.addEventListener("pointerup", () => {
  if (!dragging || !selectedCharacter) return;

  const dx = selectedCharacter.x - dragX;
  const dy = selectedCharacter.y - dragY;

  selectedCharacter.vx = dx * 0.12;
  selectedCharacter.vy = dy * 0.12;

  dragging = false;
  selectedCharacter = null;
});

function update() {
  characters.forEach(character => {
    if (character.vx === undefined) return;

    character.x += character.vx;
    character.y += character.vy;

    character.vx *= 0.99;
    character.vy *= 0.99;

    if (character.x < character.radius ||
        character.x > WIDTH - character.radius) {
      character.vx *= -1;
    }

    if (character.y < character.radius ||
        character.y > HEIGHT - character.radius) {
      character.vy *= -1;
    }

    character.x = Math.max(
      character.radius,
      Math.min(WIDTH - character.radius, character.x)
    );

    character.y = Math.max(
      character.radius,
      Math.min(HEIGHT - character.radius, character.y)
    );

    if (Math.abs(character.vx) < 0.1 &&
        Math.abs(character.vy) < 0.1) {
      character.vx = 0;
      character.vy = 0;
    }
  });

  drawField();
  requestAnimationFrame(update);
}

update();

console.log("Battle movement initialized");
