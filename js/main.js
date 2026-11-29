const canvas = document.getElementById("battleCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 390;
const HEIGHT = 520;

canvas.width = WIDTH;
canvas.height = HEIGHT;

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

function drawField() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // フィールドの背景
  ctx.fillStyle = "#30394b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 敵
  drawCircle(110, 100, 25, "#d94b4b", "敵");
  drawCircle(280, 150, 25, "#d94b4b", "敵");

  // 味方4体
  drawCircle(75, 400, 23, "#4287e8", "1");
  drawCircle(155, 400, 23, "#4287e8", "2");
  drawCircle(235, 400, 23, "#4287e8", "3");
  drawCircle(315, 400, 23, "#4287e8", "4");
}

drawField();

console.log("Original Monster Game Start");
