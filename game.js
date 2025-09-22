const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

let running = true;
let score = 0;
let best = Number(localStorage.getItem("apple_best") || 0);
let tick = 0;
let slowUntilMs = 0;

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartBtn = document.getElementById("restart");
const statusEl = document.getElementById("status");
scoreEl.textContent = "0";
bestEl.textContent = String(best);

const player = { w: 110, h: 24, x: W / 2 - 55, y: H - 60, speed: 7, vx: 0 };

const keys = new Set();
window.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(e.key)) {
    e.preventDefault();
    keys.add(e.key.toLowerCase());
  }
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
});

const apples = [];
function spawnApple() {
  const size = 22 + Math.random() * 10;
  apples.push({
    x: size + Math.random() * (W - size * 2),
    y: -size,
    r: size / 2,
    baseVy: 1.6 + Math.min(4, score * 0.015) + Math.random() * 0.8,
  });
}

const items = [];
function spawnItem(type) {
  const size = 18;
  items.push({
    x: size + Math.random() * (W - size * 2),
    y: -size,
    r: size / 2,
    vy: 2.0 + Math.random() * 0.6,
    type,
  });
}

function applyBolt() {
  apples.length = 0;
}
function applyClock() {
  const now = Date.now();
  slowUntilMs = Math.max(slowUntilMs, now) + 5000;
}
function getSpeedFactor() {
  const now = Date.now();
  const active = now < slowUntilMs;
  if (statusEl) {
    if (active) {
      const remain = Math.max(0, Math.ceil((slowUntilMs - now) / 1000));
      statusEl.style.display = "inline-flex";
      statusEl.textContent = `슬로우 ${remain}s`;
    } else {
      statusEl.style.display = "none";
    }
  }
  return active ? 0.5 : 1;
}

function updatePlayer() {
  player.vx = 0;
  if (keys.has("arrowleft") || keys.has("a")) player.vx = -player.speed;
  if (keys.has("arrowright") || keys.has("d")) player.vx = player.speed;
  player.x += player.vx;
  player.x = Math.max(0, Math.min(W - player.w, player.x));
}

function updateApples() {
  const f = getSpeedFactor();
  for (let i = apples.length - 1; i >= 0; i--) {
    const a = apples[i];
    a.y += a.baseVy * f;
    if (a.y - a.r > H) {
      gameOver();
      return;
    }
    const closestX = Math.max(player.x, Math.min(a.x, player.x + player.w));
    const closestY = Math.max(player.y, Math.min(a.y, player.y + player.h));
    const dx = a.x - closestX;
    const dy = a.y - closestY;
    if (dx * dx + dy * dy <= a.r * a.r) {
      score += 1;
      scoreEl.textContent = String(score);
      apples.splice(i, 1);
    }
  }
}

function updateItems() {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy;
    if (it.y - it.r > H) {
      items.splice(i, 1);
      continue;
    }
    const closestX = Math.max(player.x, Math.min(it.x, player.x + player.w));
    const closestY = Math.max(player.y, Math.min(it.y, player.y + player.h));
    const dx = it.x - closestX;
    const dy = it.y - closestY;
    if (dx * dx + dy * dy <= it.r * it.r) {
      if (it.type === "bolt") applyBolt();
      if (it.type === "clock") applyClock();
      items.splice(i, 1);
    }
  }
}

function drawBackground() {
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < H; y += 40) {
    ctx.fillRect(0, y, W, 1);
  }
}
function drawPlayer() {
  ctx.fillStyle = "#1b5cff";
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(player.x, player.y, player.w, 6);
}
function drawApples() {
  for (const a of apples) {
    const g = ctx.createLinearGradient(
      a.x - a.r,
      a.y - a.r,
      a.x + a.r,
      a.y + a.r
    );
    g.addColorStop(0, "#ff4455");
    g.addColorStop(1, "#ff8844");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3cc15b";
    ctx.beginPath();
    ctx.ellipse(
      a.x + a.r * 0.2,
      a.y - a.r * 0.8,
      a.r * 0.35,
      a.r * 0.18,
      -0.4,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}
function drawItems() {
  for (const it of items) {
    if (it.type === "bolt") {
      ctx.fillStyle = "#ffd84d";
      ctx.beginPath();
      ctx.moveTo(it.x - it.r * 0.3, it.y - it.r * 0.8);
      ctx.lineTo(it.x + it.r * 0.1, it.y - it.r * 0.2);
      ctx.lineTo(it.x - it.r * 0.05, it.y - it.r * 0.2);
      ctx.lineTo(it.x + it.r * 0.3, it.y + it.r * 0.8);
      ctx.lineTo(it.x - it.r * 0.1, it.y + it.r * 0.1);
      ctx.lineTo(it.x + it.r * 0.05, it.y + it.r * 0.1);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#56e0ff";
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0a163f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.r * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(it.x, it.y);
      ctx.lineTo(it.x, it.y - it.r * 0.45);
      ctx.moveTo(it.x, it.y);
      ctx.lineTo(it.x + it.r * 0.4, it.y);
      ctx.stroke();
    }
  }
}

function gameOver() {
  running = false;
  best = Math.max(best, score);
  localStorage.setItem("apple_best", String(best));
  bestEl.textContent = String(best);
  if (statusEl) statusEl.style.display = "none";
  ctx.save();
  ctx.fillStyle = "rgba(5,10,40,0.7)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#e8edff";
  ctx.font = "bold 28px system-ui, Pretendard, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("게임 오버", W / 2, H / 2 - 20);
  ctx.font = "16px system-ui, Pretendard, sans-serif";
  ctx.fillText(`점수 ${score} | 최고 ${best}`, W / 2, H / 2 + 8);
  ctx.fillText("다시 시작 버튼을 누르세요", W / 2, H / 2 + 34);
  ctx.restore();
}

function reset() {
  score = 0;
  scoreEl.textContent = "0";
  apples.length = 0;
  items.length = 0;
  tick = 0;
  running = true;
  slowUntilMs = 0;
  if (statusEl) statusEl.style.display = "none";
}
restartBtn.addEventListener("click", reset);

function loop() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();
  if (running) {
    const interval = Math.max(22, 42 - Math.floor(score * 0.7));
    if (tick % interval === 0) spawnApple();
    if (tick % 240 === 0) spawnItem(Math.random() < 0.5 ? "bolt" : "clock");
    updatePlayer();
    updateApples();
    updateItems();
    tick++;
  }
  drawPlayer();
  drawApples();
  drawItems();
  requestAnimationFrame(loop);
}
loop();
