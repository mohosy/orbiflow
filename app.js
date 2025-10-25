const bodiesEl = document.getElementById("bodies");
const gravityEl = document.getElementById("gravity");
const dampingEl = document.getElementById("damping");
const patternEl = document.getElementById("pattern");
const resetBtn = document.getElementById("reset");
const pauseBtn = document.getElementById("pause");
const statusEl = document.getElementById("status");
const metricsEl = document.getElementById("metrics");
const canvas = document.getElementById("space");
const ctx = canvas.getContext("2d");

let particles = [];
let running = true;
let anchors = [];

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function makeAnchors(pattern) {
  const cx = canvas.width * 0.5;
  const cy = canvas.height * 0.5;

  if (pattern === "binary") {
    return [
      { x: cx - 130, y: cy, mass: 2200 },
      { x: cx + 130, y: cy, mass: 2200 },
    ];
  }

  return [{ x: cx, y: cy, mass: 3600 }];
}

function seedParticles() {
  const n = Number(bodiesEl.value);
  const pattern = patternEl.value;
  particles = [];
  anchors = makeAnchors(pattern);

  const cx = canvas.width * 0.5;
  const cy = canvas.height * 0.5;

  for (let i = 0; i < n; i += 1) {
    let x = cx;
    let y = cy;
    let vx = 0;
    let vy = 0;

    if (pattern === "ring") {
      const a = rand(0, Math.PI * 2);
      const r = rand(170, 280);
      x = cx + Math.cos(a) * r;
      y = cy + Math.sin(a) * r;
      vx = -Math.sin(a) * rand(0.9, 2.2);
      vy = Math.cos(a) * rand(0.9, 2.2);
    } else if (pattern === "binary") {
      const target = anchors[i % 2];
      const dx = rand(-140, 140);
      const dy = rand(-140, 140);
      x = target.x + dx;
      y = target.y + dy;
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      vx = Math.cos(a) * rand(0.5, 2.1);
      vy = Math.sin(a) * rand(0.5, 2.1);
    } else if (pattern === "spray") {
      const a = rand(0, Math.PI * 2);
      const r = rand(20, 80);
      x = cx + Math.cos(a) * r;
      y = cy + Math.sin(a) * r;
      vx = Math.cos(a) * rand(1.6, 4.2);
      vy = Math.sin(a) * rand(1.6, 4.2);
    } else {
      const a = rand(0, Math.PI * 2);
      const r = rand(40, 210);
      x = cx + Math.cos(a) * r;
      y = cy + Math.sin(a) * r;
      vx = -Math.sin(a) * rand(0.5, 1.8);
      vy = Math.cos(a) * rand(0.5, 1.8);
    }

    particles.push({
      x,
      y,
      vx,
      vy,
      hue: 180 + rand(0, 140),
      life: rand(0.7, 1),
    });
  }

  statusEl.textContent = "System Seeded";
}

function step() {
  const G = Number(gravityEl.value) * 0.03;
  const damp = Number(dampingEl.value) / 100;

  let totalSpeed = 0;
  let escaped = 0;

  for (const p of particles) {
    let ax = 0;
    let ay = 0;

    for (const a of anchors) {
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const d2 = Math.max(64, dx * dx + dy * dy);
      const d = Math.sqrt(d2);
      const force = (G * a.mass) / d2;
      ax += (dx / d) * force;
      ay += (dy / d) * force;
    }

    p.vx = (p.vx + ax) * damp;
    p.vy = (p.vy + ay) * damp;

    p.x += p.vx;
    p.y += p.vy;

    const speed = Math.hypot(p.vx, p.vy);
    totalSpeed += speed;

    if (p.x < -40 || p.x > canvas.width + 40 || p.y < -40 || p.y > canvas.height + 40) {
      escaped += 1;
      p.x = canvas.width * 0.5 + rand(-20, 20);
      p.y = canvas.height * 0.5 + rand(-20, 20);
      p.vx = rand(-1, 1);
      p.vy = rand(-1, 1);
    }
  }

  return { avgSpeed: totalSpeed / Math.max(1, particles.length), escaped };
}

function draw(stats) {
  ctx.fillStyle = "rgba(5, 11, 21, 0.16)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const a of anchors) {
    ctx.fillStyle = "rgba(255, 245, 170, 0.85)";
    ctx.beginPath();
    ctx.arc(a.x, a.y, 8 + a.mass / 900, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of particles) {
    ctx.fillStyle = `hsla(${p.hue}, 92%, 68%, ${p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  metricsEl.innerHTML = [
    `Bodies: ${particles.length}`,
    `Anchors: ${anchors.length}`,
    `Pattern: ${patternEl.value}`,
    `Avg Speed: ${stats.avgSpeed.toFixed(2)}`,
    `Escaped/Recycled: ${stats.escaped}`,
    `Gravity: ${gravityEl.value}`,
  ]
    .map((x) => `<span class="pill">${x}</span>`)
    .join("");
}

function frame() {
  requestAnimationFrame(frame);
  if (!running) return;
  const stats = step();
  draw(stats);
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width;
  const sy = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * sx;
  const y = (event.clientY - rect.top) * sy;
  anchors.push({ x, y, mass: 1300 + rand(0, 1200) });
  statusEl.textContent = "Added Gravity Well";
});

resetBtn.addEventListener("click", seedParticles);
pauseBtn.addEventListener("click", () => {
  running = !running;
  pauseBtn.textContent = running ? "Pause" : "Resume";
  statusEl.textContent = running ? "Running" : "Paused";
});

[bodiesEl, patternEl].forEach((el) => {
  el.addEventListener("input", seedParticles);
});

seedParticles();
ctx.fillStyle = "#050d1a";
ctx.fillRect(0, 0, canvas.width, canvas.height);
frame();
