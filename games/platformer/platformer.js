// ============================================================
// Sauteur Doré — jeu de plateforme original, 6 niveaux
// Personnage, décor et mécaniques 100% originaux (aucun asset tiers)
// ============================================================

const canvas = document.getElementById("plat-canvas");
const ctx = canvas.getContext("2d");
const VIEW_W = 880, VIEW_H = 440;
const GRAVITY = 1600;
const MOVE_SPEED = 260;
const JUMP_VELOCITY = -640;
const GROUND_Y = 380;
const LEVEL_WIDTH = 3400;
const FLAG_X = 3350;

let room = null, currentUser = null;

// ---------------- Géométrie de base (identique pour tous les niveaux, garantie franchissable) ----------------
const BASE_PLATFORMS = [
  { x: 0, y: GROUND_Y, w: 700, h: 60 },
  { x: 780, y: GROUND_Y, w: 260, h: 60 },
  { x: 1120, y: GROUND_Y, w: 340, h: 60 },
  { x: 1540, y: 300, w: 160, h: 24 },
  { x: 1780, y: 240, w: 160, h: 24 },
  { x: 2020, y: 300, w: 160, h: 24 },
  { x: 2260, y: GROUND_Y, w: 500, h: 60 },
  { x: 2840, y: 320, w: 140, h: 24 },
  { x: 3060, y: GROUND_Y, w: 340, h: 60 },
];

const BASE_COINS = [
  ...[820, 870, 920, 970].map(x => ({ x, y: GROUND_Y - 60 })),
  ...[1150, 1200, 1250, 1300, 1350].map(x => ({ x, y: GROUND_Y - 60 })),
  { x: 1600, y: 250 }, { x: 1840, y: 190 }, { x: 2080, y: 250 },
  ...[2320, 2400, 2480, 2560, 2640, 2720].map(x => ({ x, y: GROUND_Y - 60 })),
  { x: 2890, y: 270 },
  ...[3110, 3180, 3250, 3320].map(x => ({ x, y: GROUND_Y - 60 })),
];

// slots d'ennemis possibles (zones au sol uniquement)
const ENEMY_SLOTS = [
  { x: 500, min: 400, max: 650, dir: 1 },
  { x: 1180, min: 1130, max: 1420, dir: 1 },
  { x: 2350, min: 2280, max: 2500, dir: 1 },
  { x: 2600, min: 2550, max: 2740, dir: -1 },
  { x: 3120, min: 3080, max: 3350, dir: 1 },
];

// ---------------- 6 niveaux thématiques ----------------
const LEVELS = [
  {
    id: 1, name: "Prairie Dorée", stars: "★☆☆☆☆☆",
    sky: ["#5b8fd6", "#8fc3e8", "#cfe9f7"], accent: "rgba(178,58,92,0.28)", accent2: "rgba(107,63,92,0.35)",
    ground: ["#e8c98a", "#d4a857", "#6b3f5c", "#3d2740"],
    ambient: "fireflies", enemySpeed: 60, enemySlots: 3, doubled: false,
  },
  {
    id: 2, name: "Crépuscule Améthyste", stars: "★★☆☆☆☆",
    sky: ["#c86fa0", "#8a5c9e", "#4a3466"], accent: "rgba(212,168,87,0.22)", accent2: "rgba(178,58,92,0.3)",
    ground: ["#e6a8c9", "#b968a0", "#5b3766", "#2f1f3d"],
    ambient: "petals", enemySpeed: 72, enemySlots: 3, doubled: false,
  },
  {
    id: 3, name: "Glacier Argenté", stars: "★★★☆☆☆",
    sky: ["#9fc6e8", "#c9e4f5", "#eef7fb"], accent: "rgba(159,198,232,0.35)", accent2: "rgba(107,140,163,0.3)",
    ground: ["#eaf6fb", "#bfe1ef", "#5f7c8c", "#33454e"],
    ambient: "snow", enemySpeed: 82, enemySlots: 4, doubled: false,
  },
  {
    id: 4, name: "Volcan Ambré", stars: "★★★★☆☆",
    sky: ["#3a1c22", "#8a3a2c", "#e0793f"], accent: "rgba(224,121,63,0.3)", accent2: "rgba(138,58,44,0.4)",
    ground: ["#f2a35c", "#c9622f", "#5c2418", "#2c110c"],
    ambient: "embers", enemySpeed: 92, enemySlots: 4, doubled: true,
  },
  {
    id: 5, name: "Nuit Étoilée", stars: "★★★★★☆",
    sky: ["#0c0e2e", "#1c2358", "#3b3178"], accent: "rgba(107,63,92,0.4)", accent2: "rgba(43,27,46,0.5)",
    ground: ["#8a86c9", "#5b5599", "#2c2854", "#161331"],
    ambient: "stars", enemySpeed: 102, enemySlots: 5, doubled: false,
  },
  {
    id: 6, name: "Château Céleste", stars: "★★★★★★",
    sky: ["#fdf3d8", "#f7dfa0", "#e8c98a"], accent: "rgba(232,201,138,0.4)", accent2: "rgba(212,168,87,0.35)",
    ground: ["#fff7e6", "#f5c95d", "#b98a2e", "#6b4f1e"],
    ambient: "rays", enemySpeed: 115, enemySlots: 5, doubled: true,
  },
];

const LEVEL_STORAGE_KEY = "cg_platformer_unlocked";
function getUnlockedLevel() {
  return Number(localStorage.getItem(LEVEL_STORAGE_KEY) || 1);
}
function setUnlockedLevel(n) {
  const current = getUnlockedLevel();
  if (n > current) localStorage.setItem(LEVEL_STORAGE_KEY, String(n));
}

// ---------------- État de jeu ----------------
let currentLevel = LEVELS[0];
let platforms, coins, enemies;
let player, camX, lives, score, coinCount, particles, ambientParticles, running, startTime, keys = {};

function buildLevelEntities(theme) {
  platforms = BASE_PLATFORMS.map(p => ({ ...p }));
  coins = BASE_COINS.map(c => ({ ...c, collected: false }));
  const slots = ENEMY_SLOTS.slice(0, theme.enemySlots);
  enemies = [];
  slots.forEach(s => {
    enemies.push({ x: s.x, min: s.min, max: s.max, dir: s.dir, alive: true, speed: theme.enemySpeed });
    if (theme.doubled) {
      enemies.push({ x: (s.min + s.max) / 2, min: s.min, max: s.max, dir: -s.dir, alive: true, speed: theme.enemySpeed * 1.05 });
    }
  });
}

function buildAmbientParticles(theme) {
  const arr = [];
  const count = theme.ambient === "stars" ? 60 : theme.ambient === "rays" ? 8 : 34;
  for (let i = 0; i < count; i++) {
    arr.push({
      x: Math.random() * LEVEL_WIDTH,
      y: Math.random() * VIEW_H,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
      size: 1 + Math.random() * 2.4,
    });
  }
  return arr;
}

function resetGame() {
  buildLevelEntities(currentLevel);
  ambientParticles = buildAmbientParticles(currentLevel);
  player = { x: 40, y: GROUND_Y - 60, w: 34, h: 56, vx: 0, vy: 0, onGround: false, facing: 1, invincibleUntil: 0, squash: 1 };
  camX = 0;
  lives = 3;
  score = 0;
  coinCount = 0;
  particles = [];
  running = true;
  startTime = performance.now();
  updateHud();
}

function updateHud() {
  document.getElementById("hud-coins").textContent = coinCount;
  document.getElementById("hud-score").textContent = score;
  document.getElementById("hud-lives").textContent = "❤️".repeat(Math.max(0, lives));
  document.getElementById("hud-level-label").textContent = `🗺️ ${currentLevel.name}`;
}

// ---------------- Rendu décor (parallax + ambiance thématique) ----------------
function drawBackground(t) {
  const [c1, c2, c3] = currentLevel.sky;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, c1); sky.addColorStop(0.55, c2); sky.addColorStop(1, c3);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (currentLevel.ambient === "stars") {
    ctx.fillStyle = "#f5ede4";
    ctx.beginPath(); ctx.arc(720, 80, 34, 0, Math.PI * 2); ctx.fill(); // lune
    ctx.fillStyle = currentLevel.sky[0];
    ctx.beginPath(); ctx.arc(732, 72, 30, 0, Math.PI * 2); ctx.fill(); // ombre lune (croissant)
  }

  // montagnes lointaines (parallax lent)
  ctx.fillStyle = currentLevel.accent2;
  drawParallaxRange(camX * 0.15, 260, 220, 4);

  // collines (parallax moyen)
  ctx.fillStyle = currentLevel.accent;
  drawParallaxRange(camX * 0.35, 320, 150, 6);

  drawAmbient(t);

  // nuages
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 420 - camX * 0.25) % (VIEW_W + 300)) - 150;
    drawCloud(cx, 60 + (i % 3) * 30);
  }

  // vignette pour la profondeur
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.4, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.9);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawAmbient(t) {
  const type = currentLevel.ambient;
  ambientParticles.forEach(p => {
    const sx = p.x - camX * 0.6;
    if (sx < -30 || sx > VIEW_W + 30) return;

    if (type === "fireflies") {
      const y = p.y + Math.sin(t * p.speed + p.phase) * 14;
      ctx.fillStyle = "rgba(232,201,138,0.9)";
      ctx.shadowColor = "#e8c98a"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(sx, y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (type === "petals") {
      const y = (p.y + t * 20 * p.speed) % VIEW_H;
      const x = sx + Math.sin(t * p.speed + p.phase) * 20;
      ctx.fillStyle = "rgba(255,214,232,0.85)";
      ctx.beginPath(); ctx.ellipse(x, y, p.size * 1.6, p.size, t * 0.5 + p.phase, 0, Math.PI * 2); ctx.fill();
    } else if (type === "snow") {
      const y = (p.y + t * 40 * p.speed) % VIEW_H;
      const x = sx + Math.sin(t * 0.6 * p.speed + p.phase) * 16;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (type === "embers") {
      const y = VIEW_H - ((t * 55 * p.speed + p.phase * 40) % (VIEW_H + 40));
      ctx.fillStyle = `rgba(245,${120 + Math.floor(60 * Math.sin(t + p.phase))},60,0.85)`;
      ctx.shadowColor = "#e0793f"; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(sx, y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (type === "stars") {
      const tw = 0.5 + 0.5 * Math.sin(t * p.speed + p.phase);
      ctx.fillStyle = `rgba(245,237,228,${0.3 + tw * 0.6})`;
      ctx.beginPath(); ctx.arc(sx, p.y % (VIEW_H * 0.7), p.size, 0, Math.PI * 2); ctx.fill();
    } else if (type === "rays") {
      ctx.save();
      ctx.globalAlpha = 0.08 + 0.03 * Math.sin(t * 0.4 + p.phase);
      ctx.fillStyle = "#ffffff";
      ctx.translate(sx, -40);
      ctx.rotate(0.25);
      ctx.fillRect(0, 0, 26, VIEW_H + 80);
      ctx.restore();
    }
  });
}

function drawParallaxRange(offset, baseY, amp, count) {
  const span = VIEW_W / count + 40;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let i = -1; i <= count + 1; i++) {
    const x = i * span - (offset % span);
    const h = amp * (0.6 + 0.4 * Math.sin(i * 1.7));
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

function drawCloud(x, y) {
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 26, y + 4, 24, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 24, y + 6, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround() {
  const [g1, g2, g3, g4] = currentLevel.ground;
  platforms.forEach(p => {
    const sx = p.x - camX;
    if (sx + p.w < -50 || sx > VIEW_W + 50) return;

    // ombre portée au sol (profondeur)
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(sx + p.w / 2, p.y + p.h + 6, p.w / 2.2, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    grad.addColorStop(0, g1); grad.addColorStop(0.22, g2); grad.addColorStop(0.22, g3); grad.addColorStop(1, g4);
    ctx.fillStyle = grad;
    ctx.fillRect(sx, p.y, p.w, p.h);

    // relief : liseré clair en haut, ombre en bas pour un effet de volume
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(sx, p.y, p.w, 4);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(sx, p.y + p.h - 4, p.w, 4);
  });
}

function drawFlag() {
  const sx = FLAG_X - camX;
  if (sx < -60 || sx > VIEW_W + 60) return;
  ctx.strokeStyle = "#e8c98a";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx, GROUND_Y); ctx.lineTo(sx, GROUND_Y - 140); ctx.stroke();
  const wave = Math.sin(performance.now() / 240) * 6;
  ctx.fillStyle = "#b23a5c";
  ctx.beginPath();
  ctx.moveTo(sx, GROUND_Y - 140);
  ctx.quadraticCurveTo(sx + 30, GROUND_Y - 132 + wave, sx + 46, GROUND_Y - 122);
  ctx.quadraticCurveTo(sx + 30, GROUND_Y - 112 + wave, sx, GROUND_Y - 104);
  ctx.closePath();
  ctx.fill();
}

function drawCoins() {
  const t = performance.now() / 200;
  coins.forEach(c => {
    if (c.collected) return;
    const sx = c.x - camX;
    if (sx < -30 || sx > VIEW_W + 30) return;
    const squeeze = Math.abs(Math.sin(t + c.x));
    ctx.save();
    ctx.translate(sx, c.y + Math.sin(t * 1.4 + c.x) * 3);
    ctx.scale(Math.max(0.15, squeeze), 1);
    const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
    g.addColorStop(0, "#fff2c9"); g.addColorStop(0.5, "#f5c95d"); g.addColorStop(1, "#b98a2e");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a641e"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  });
}

function drawEnemies() {
  enemies.forEach(e => {
    if (!e.alive) return;
    const sx = e.x - camX;
    if (sx < -40 || sx > VIEW_W + 40) return;
    const wob = Math.sin(performance.now() / 150 + e.x) * 3;

    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.ellipse(sx, GROUND_Y + 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(sx, GROUND_Y + wob);
    const bg = ctx.createRadialGradient(-6, -20, 2, 0, -14, 22);
    bg.addColorStop(0, "#8a5c78"); bg.addColorStop(1, "#4a2c3f");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, -14, 20, 16 + wob * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5ede4";
    ctx.beginPath(); ctx.arc(-7, -18, 4, 0, Math.PI * 2); ctx.arc(7, -18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1c1220";
    ctx.beginPath(); ctx.arc(-7 + e.dir * 1.5, -18, 2, 0, Math.PI * 2); ctx.arc(7 + e.dir * 1.5, -18, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

function drawPlayer() {
  const sx = player.x - camX;
  const bob = player.onGround ? Math.sin(performance.now() / 90) * (Math.abs(player.vx) > 10 ? 3 : 0) : 0;
  const invincible = performance.now() < player.invincibleUntil;

  // ombre portée sous le joueur (ancrage au sol, effet de profondeur)
  const groundedY = GROUND_Y_of(player.x) ?? (player.y + player.h);
  const shadowScale = Math.max(0.3, 1 - (groundedY - (player.y + player.h)) / 220);
  ctx.fillStyle = `rgba(0,0,0,${0.28 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(sx + player.w / 2, groundedY + 4, 16 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(sx + player.w / 2, player.y + player.h - bob);
  ctx.scale(player.facing, 1);
  if (invincible && Math.floor(performance.now() / 80) % 2 === 0) ctx.globalAlpha = 0.4;

  const squashY = player.squash;
  ctx.scale(1, squashY);

  ctx.fillStyle = "#3d2740";
  ctx.fillRect(-10, -20 / squashY, 8, 20 / squashY);
  ctx.fillRect(2, -20 / squashY, 8, 20 / squashY);

  const bodyGrad = ctx.createLinearGradient(-14, -50 / squashY, 14, -14 / squashY);
  bodyGrad.addColorStop(0, "#e46f8f"); bodyGrad.addColorStop(1, "#b23a5c");
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -14, -50 / squashY, 28, 36 / squashY, 8);
  ctx.fill();

  const headGrad = ctx.createRadialGradient(-4, -62 / squashY, 2, 0, -58 / squashY, 15);
  headGrad.addColorStop(0, "#ffdcb0"); headGrad.addColorStop(1, "#e0ab7c");
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.arc(0, -58 / squashY, 13, 0, Math.PI * 2); ctx.fill();

  const capGrad = ctx.createLinearGradient(-13, -70 / squashY, 13, -55 / squashY);
  capGrad.addColorStop(0, "#f0c98a"); capGrad.addColorStop(1, "#d4a857");
  ctx.fillStyle = capGrad;
  ctx.beginPath(); ctx.arc(0, -62 / squashY, 13, Math.PI, 0); ctx.fill();
  ctx.fillRect(0, -66 / squashY, 16, 5);

  ctx.restore();
}

// approx : renvoie le y du sol sous une position x donnée (pour l'ombre)
function GROUND_Y_of(x) {
  const under = platforms.filter(p => x + player.w > p.x && x < p.x + p.w);
  if (!under.length) return null;
  return Math.min(...under.map(p => p.y));
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camX, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y, color,
      vx: (Math.random() - 0.5) * 220,
      vy: -Math.random() * 260 - 40,
      size: 3 + Math.random() * 3,
      life: 0.6, maxLife: 0.6,
    });
  }
}

// ---------------- Physique / logique ----------------
function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function updatePlayer(dt) {
  const left = keys["ArrowLeft"] || keys["q"] || keys["a"];
  const right = keys["ArrowRight"] || keys["d"];
  const jumpKey = keys["ArrowUp"] || keys[" "] || keys["w"] || keys["z"];

  player.vx = left ? -MOVE_SPEED : right ? MOVE_SPEED : 0;
  if (left) player.facing = -1;
  if (right) player.facing = 1;

  if (jumpKey && player.onGround) {
    player.vy = JUMP_VELOCITY;
    player.onGround = false;
    player.squash = 1.3;
  }

  // traînée de poussière en course
  if (player.onGround && Math.abs(player.vx) > 10 && Math.random() < 0.3) {
    particles.push({
      x: player.x + player.w / 2, y: player.y + player.h,
      vx: -player.vx * 0.3 + (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 30,
      size: 2 + Math.random() * 2, life: 0.35, maxLife: 0.35, color: "rgba(245,237,228,0.5)",
    });
  }

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.squash += (1 - player.squash) * Math.min(1, dt * 10);

  const wasOnGround = player.onGround;
  player.onGround = false;
  const feet = { x: player.x, y: player.y, w: player.w, h: player.h };
  platforms.forEach(p => {
    if (rectsOverlap(feet, p) && player.vy >= 0 && player.y + player.h - player.vy * dt <= p.y + 1) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
      if (!wasOnGround) {
        player.squash = 0.7;
        spawnParticles(player.x + player.w / 2, player.y + player.h, "rgba(245,237,228,0.6)", 6);
      }
    }
  });

  if (player.x < 0) player.x = 0;

  coins.forEach(c => {
    if (c.collected) return;
    const dist = Math.hypot((player.x + player.w / 2) - c.x, (player.y + player.h / 2) - c.y);
    if (dist < 30) {
      c.collected = true;
      coinCount++;
      score += 10;
      spawnParticles(c.x, c.y, "#f5c95d", 10);
      updateHud();
    }
  });

  enemies.forEach(e => {
    if (!e.alive) return;
    e.x += e.dir * e.speed * dt;
    if (e.x < e.min || e.x > e.max) e.dir *= -1;

    const enemyBox = { x: e.x - 18, y: GROUND_Y - 28, w: 36, h: 28 };
    const playerBox = { x: player.x, y: player.y, w: player.w, h: player.h };
    if (rectsOverlap(playerBox, enemyBox)) {
      const stomping = player.vy > 0 && (player.y + player.h) - enemyBox.y < 22;
      if (stomping) {
        e.alive = false;
        player.vy = JUMP_VELOCITY * 0.6;
        score += 50;
        spawnParticles(e.x, GROUND_Y - 20, "#6b3f5c", 12);
        updateHud();
      } else if (performance.now() > player.invincibleUntil) {
        loseLife();
      }
    }
  });

  if (player.y > VIEW_H + 100) loseLife();
  if (player.x > FLAG_X) endGame(true);

  camX = Math.max(0, Math.min(player.x - VIEW_W / 2 + player.w / 2, LEVEL_WIDTH - VIEW_W));

  particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; p.life -= dt; });
  particles = particles.filter(p => p.life > 0);
}

function loseLife() {
  if (performance.now() < player.invincibleUntil) return;
  lives--;
  updateHud();
  player.invincibleUntil = performance.now() + 1500;
  if (lives <= 0) {
    endGame(false);
  } else {
    player.x = Math.max(40, camX + 40);
    player.y = GROUND_Y - player.h;
    player.vy = 0;
  }
}

// ---------------- Boucle de jeu ----------------
let lastTime = null;
function loop(now) {
  if (!running) return;
  const dt = Math.min(0.033, lastTime ? (now - lastTime) / 1000 : 0.016);
  lastTime = now;
  const t = now / 1000;

  updatePlayer(dt);

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(t);
  drawGround();
  drawFlag();
  drawCoins();
  drawEnemies();
  drawParticles();
  drawPlayer();

  requestAnimationFrame(loop);
}

async function endGame(won) {
  running = false;
  const timeMs = Math.round(performance.now() - startTime);
  document.getElementById("end-overlay").style.display = "flex";
  document.getElementById("end-title").textContent = won ? `🏁 ${currentLevel.name} terminé !` : "💫 Partie terminée";
  document.getElementById("end-detail").textContent =
    `Score : ${score} · Pièces : ${coinCount}/${coins.length}` + (won ? ` · Temps : ${(timeMs / 1000).toFixed(1)}s` : "");

  if (won) setUnlockedLevel(currentLevel.id + 1);

  if (room && currentUser) {
    await supabaseClient.from("platformer_scores").insert({
      room_id: room.id, player_id: currentUser.id, level: currentLevel.id, score, time_ms: timeMs, won,
    });
    loadLeaderboard();
  }
}

async function loadLeaderboard() {
  document.getElementById("leaderboard-level-label").textContent = currentLevel.name;
  if (!room) return;
  const { data } = await supabaseClient
    .from("platformer_scores")
    .select("*")
    .eq("room_id", room.id)
    .eq("level", currentLevel.id)
    .order("score", { ascending: false })
    .limit(30);
  if (!data) return;
  const bestByPlayer = {};
  data.forEach(r => { if (!bestByPlayer[r.player_id] || r.score > bestByPlayer[r.player_id]) bestByPlayer[r.player_id] = r.score; });
  const rows = Object.entries(bestByPlayer)
    .sort((a, b) => b[1] - a[1])
    .map(([pid, s]) => {
      const label = pid === currentUser.id ? "Toi" : "Partenaire";
      return `<div class="leaderboard-row"><span>${label}</span><span style="color:var(--gold-soft); font-family:var(--font-mono);">${s} pts</span></div>`;
    });
  document.getElementById("leaderboard").innerHTML = rows.join("") || `<p style="color:var(--cream-dim);">Pas encore de score enregistré.</p>`;
}

// ---------------- Écrans ----------------
function renderLevelGrid() {
  const unlocked = getUnlockedLevel();
  const grid = document.getElementById("level-grid");
  grid.innerHTML = LEVELS.map(lv => {
    const isLocked = lv.id > unlocked;
    return `
      <div class="level-card ${isLocked ? "locked" : ""}" data-level="${lv.id}" style="background: linear-gradient(160deg, ${lv.sky[0]}22, ${lv.sky[2]}11);">
        <div class="lv-num">Niveau ${lv.id}${isLocked ? " · 🔒" : ""}</div>
        <div class="lv-name">${lv.name}</div>
        <div class="lv-stars" style="color:${lv.sky[1]};">${lv.stars}</div>
      </div>`;
  }).join("");

  grid.querySelectorAll(".level-card:not(.locked)").forEach(card => {
    card.addEventListener("click", () => {
      const id = Number(card.dataset.level);
      currentLevel = LEVELS.find(l => l.id === id);
      startGame();
    });
  });
}

function showLevelSelect() {
  document.getElementById("level-select-overlay").style.display = "flex";
  document.getElementById("end-overlay").style.display = "none";
  document.getElementById("hud-overlay").style.display = "none";
  running = false;
  renderLevelGrid();
}

function startGame() {
  document.getElementById("level-select-overlay").style.display = "none";
  document.getElementById("end-overlay").style.display = "none";
  document.getElementById("hud-overlay").style.display = "flex";
  resetGame();
  loadLeaderboard();
  lastTime = null;
  requestAnimationFrame(loop);
}

async function init() {
  const code = getCurrentRoomCode();
  if (code) {
    currentUser = await ensurePlayerSession();
    room = await getRoomByCode(code);
    document.getElementById("room-badge").innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;
  }

  window.addEventListener("keydown", (e) => {
    keys[e.key] = true;
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { keys[e.key] = false; });

  document.getElementById("retry-btn").addEventListener("click", startGame);
  document.getElementById("back-to-levels-btn").addEventListener("click", showLevelSelect);

  showLevelSelect();
  buildLevelEntities(currentLevel);
  drawBackground(0); drawGround(); drawFlag(); drawCoins(); drawEnemies();
}

init();
