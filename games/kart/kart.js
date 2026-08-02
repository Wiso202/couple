const CX = 300, CY = 220;
const OUTER_RX = 280, OUTER_RY = 180;
const INNER_RX = 140, INNER_RY = 90;
const TOTAL_LAPS = 3;

const BOOST_PADS = [
  { angle: Math.PI / 4 },
  { angle: (3 * Math.PI) / 4 },
  { angle: (5 * Math.PI) / 4 },
  { angle: (7 * Math.PI) / 4 },
].map(b => {
  const rx = (OUTER_RX + INNER_RX) / 2, ry = (OUTER_RY + INNER_RY) / 2;
  return { x: CX + Math.cos(b.angle) * rx, y: CY + Math.sin(b.angle) * ry, cooldownUntil: 0 };
});

const canvas = document.getElementById("kart-canvas");
const ctx = canvas.getContext("2d");

let room = null;
let currentUser = null;
let raceChannel = null;

let kart = { x: CX, y: CY - (OUTER_RY + INNER_RY) / 2, angle: -Math.PI / 2, speed: 0 };
let partnerKart = null;
let keys = {};
let totalRotation = 0;
let lastAngle = angleOf(kart);
let lap = 1;
let finished = false;
let raceStartTime = null;
let animFrame = null;

function angleOf(k) {
  return Math.atan2(k.y - CY, k.x - CX);
}

function normalizedEllipseDist(x, y, rx, ry) {
  return Math.pow((x - CX) / rx, 2) + Math.pow((y - CY) / ry, 2);
}

function drawTrack() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#241726";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // piste (anneau)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(CX, CY, OUTER_RX, OUTER_RY, 0, 0, Math.PI * 2);
  ctx.ellipse(CX, CY, INNER_RX, INNER_RY, 0, 0, Math.PI * 2, true);
  ctx.fillStyle = "#3d2740";
  ctx.fill("evenodd");
  ctx.strokeStyle = "rgba(245,237,228,0.3)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(CX, CY, OUTER_RX, OUTER_RY, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(CX, CY, INNER_RX, INNER_RY, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // ligne de départ
  const startX = CX, startY = CY - (OUTER_RY + INNER_RY) / 2;
  ctx.strokeStyle = "#d4a857";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(startX, CY - OUTER_RY); ctx.lineTo(startX, CY - INNER_RY);
  ctx.stroke();

  // boosts
  BOOST_PADS.forEach(b => {
    const active = performance.now() > b.cooldownUntil;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(212,168,87,0.85)" : "rgba(212,168,87,0.2)";
    ctx.fill();
  });

  drawKart(kart, "#d4577a");
  if (partnerKart) drawKart(partnerKart, "#8a4a63");
}

function drawKart(k, color) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, 8);
  ctx.lineTo(-10, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function updatePhysics(dt) {
  const ACCEL = 220, FRICTION = 60, TURN_SPEED = 3.2, MAX_SPEED = 260, BOOST_SPEED = 420;

  let accelInput = 0;
  if (keys["ArrowUp"] || keys["z"] || keys["w"]) accelInput = 1;
  if (keys["ArrowDown"] || keys["s"]) accelInput = -0.6;

  kart.speed += accelInput * ACCEL * dt;
  kart.speed -= Math.sign(kart.speed) * FRICTION * dt * (accelInput === 0 ? 1 : 0.3);
  if (Math.abs(kart.speed) < 5 && accelInput === 0) kart.speed = 0;
  kart.speed = Math.max(-MAX_SPEED / 2, Math.min(kart.maxSpeed || MAX_SPEED, kart.speed));

  const turnInput = (keys["ArrowLeft"] || keys["q"] || keys["a"] ? -1 : 0) + (keys["ArrowRight"] || keys["d"] ? 1 : 0);
  if (kart.speed !== 0) {
    kart.angle += turnInput * TURN_SPEED * dt * Math.sign(kart.speed) * Math.min(1, Math.abs(kart.speed) / 80);
  }

  const nx = kart.x + Math.cos(kart.angle) * kart.speed * dt;
  const ny = kart.y + Math.sin(kart.angle) * kart.speed * dt;

  const outerD = normalizedEllipseDist(nx, ny, OUTER_RX, OUTER_RY);
  const innerD = normalizedEllipseDist(nx, ny, INNER_RX, INNER_RY);

  if (outerD > 1 || innerD < 1) {
    kart.speed *= 0.5; // pénalité si on sort de la piste
  } else {
    kart.x = nx;
    kart.y = ny;
  }

  // boosts
  BOOST_PADS.forEach(b => {
    const dist = Math.hypot(kart.x - b.x, kart.y - b.y);
    if (dist < 20 && performance.now() > b.cooldownUntil) {
      kart.speed = BOOST_SPEED;
      b.cooldownUntil = performance.now() + 2500;
    }
  });

  // comptage des tours via rotation totale autour du centre
  const angle = angleOf(kart);
  let delta = angle - lastAngle;
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;
  totalRotation += delta;
  lastAngle = angle;

  const lapsDone = Math.floor(Math.abs(totalRotation) / (2 * Math.PI));
  if (lapsDone + 1 !== lap && lapsDone < TOTAL_LAPS) {
    lap = lapsDone + 1;
    document.getElementById("lap-display").textContent = `${lap} / ${TOTAL_LAPS}`;
  }
  if (lapsDone >= TOTAL_LAPS && !finished) {
    finishRace();
  }
}

function updateHud() {
  document.getElementById("speed-display").textContent = Math.round(Math.abs(kart.speed));
  if (raceStartTime && !finished) {
    const elapsed = (performance.now() - raceStartTime) / 1000;
    document.getElementById("time-display").textContent = elapsed.toFixed(2);
  }
}

let lastBroadcast = 0;
function broadcastPosition(now) {
  if (!raceChannel) return;
  if (now - lastBroadcast < 80) return; // ~12x/s
  lastBroadcast = now;
  raceChannel.send({
    type: "broadcast",
    event: "pos",
    payload: { id: currentUser.id, x: kart.x, y: kart.y, angle: kart.angle },
  });
}

function loop(now) {
  const dt = Math.min(0.05, (loop.last ? now - loop.last : 16) / 1000);
  loop.last = now;

  if (!finished) updatePhysics(dt);
  drawTrack();
  updateHud();
  broadcastPosition(now);

  animFrame = requestAnimationFrame(loop);
}

async function finishRace() {
  finished = true;
  const elapsedMs = Math.round(performance.now() - raceStartTime);
  document.getElementById("finish-banner").style.display = "block";
  document.getElementById("finish-time").textContent = `Ton temps : ${(elapsedMs / 1000).toFixed(2)}s`;
  await supabaseClient.from("races").insert({
    room_id: room.id,
    player_id: currentUser.id,
    lap_time_ms: elapsedMs,
  });
  loadLeaderboard();
}

function resetRace() {
  kart = { x: CX, y: CY - (OUTER_RY + INNER_RY) / 2, angle: -Math.PI / 2, speed: 0 };
  totalRotation = 0;
  lastAngle = angleOf(kart);
  lap = 1;
  finished = false;
  raceStartTime = performance.now();
  document.getElementById("lap-display").textContent = `1 / ${TOTAL_LAPS}`;
  document.getElementById("finish-banner").style.display = "none";
}

async function loadLeaderboard() {
  const { data } = await supabaseClient
    .from("races")
    .select("*")
    .eq("room_id", room.id)
    .order("lap_time_ms", { ascending: true })
    .limit(20);
  if (!data) return;

  const bestByPlayer = {};
  data.forEach(r => {
    if (!bestByPlayer[r.player_id] || r.lap_time_ms < bestByPlayer[r.player_id]) {
      bestByPlayer[r.player_id] = r.lap_time_ms;
    }
  });
  const rows = Object.entries(bestByPlayer)
    .sort((a, b) => a[1] - b[1])
    .map(([pid, ms]) => {
      const label = pid === currentUser.id ? "Toi" : "Partenaire";
      return `<div class="leaderboard-row"><span>${label}</span><span style="color:var(--gold-soft); font-family:var(--font-mono);">${(ms / 1000).toFixed(2)}s</span></div>`;
    });
  document.getElementById("leaderboard").innerHTML = rows.join("") || `<p style="color:var(--cream-dim);">Pas encore de temps enregistré.</p>`;
}

function subscribeToPartner() {
  raceChannel = supabaseClient.channel(`kart-${room.id}`, { config: { broadcast: { self: false } } });
  raceChannel.on("broadcast", { event: "pos" }, (payload) => {
    const p = payload.payload;
    if (p.id === currentUser.id) return;
    partnerKart = { x: p.x, y: p.y, angle: p.angle };
  });
  raceChannel.subscribe();
}

async function init() {
  const code = getCurrentRoomCode();
  if (!code) { window.location.href = "../../index.html"; return; }
  currentUser = await ensurePlayerSession();
  room = await getRoomByCode(code);
  document.getElementById("room-badge").innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;

  window.addEventListener("keydown", (e) => { keys[e.key] = true; });
  window.addEventListener("keyup", (e) => { keys[e.key] = false; });

  document.getElementById("restart-btn").addEventListener("click", resetRace);

  subscribeToPartner();
  await loadLeaderboard();
  resetRace();
  animFrame = requestAnimationFrame(loop);
}

init();
