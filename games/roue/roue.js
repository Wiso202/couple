const CATEGORY_COLORS = {
  tendresse: "#b23a5c",
  complicite: "#d4a857",
  defi: "#6b3f5c",
  souvenir: "#8a4a63",
};

const DEFAULT_SEGMENTS = [
  { label: "Massage 10 minutes", category: "tendresse" },
  { label: "Un compliment sincère", category: "complicite" },
  { label: "Raconte le souvenir qui t'a fait craquer", category: "souvenir" },
  { label: "Un défi coquin au choix du partenaire", category: "defi" },
  { label: "Envoie un message doux maintenant", category: "complicite" },
  { label: "Une danse improvisée en visio", category: "defi" },
  { label: "Décris ton rendez-vous de rêve", category: "souvenir" },
  { label: "Compliment + bisou virtuel", category: "tendresse" },
];

let room = null;
let currentUser = null;
let segments = DEFAULT_SEGMENTS;
let rotation = 0;
let spinning = false;
let spinChannel = null;

const canvas = document.getElementById("wheel-canvas");
const ctx = canvas.getContext("2d");
const RADIUS = 200;
const CENTER = 210;

function drawWheel() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const n = segments.length;
  const angleStep = (2 * Math.PI) / n;

  ctx.save();
  ctx.translate(CENTER, CENTER);
  ctx.rotate(rotation);

  for (let i = 0; i < n; i++) {
    const start = i * angleStep;
    const end = start + angleStep;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, RADIUS, start, end);
    ctx.closePath();
    ctx.fillStyle = CATEGORY_COLORS[segments[i].category] || "#6b3f5c";
    ctx.fill();
    ctx.strokeStyle = "rgba(245,237,228,0.15)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.rotate(start + angleStep / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f5ede4";
    ctx.font = "600 12px Inter, sans-serif";
    const label = segments[i].label.length > 28 ? segments[i].label.slice(0, 26) + "…" : segments[i].label;
    ctx.fillText(label, RADIUS - 14, 4);
    ctx.restore();
  }

  // moyeu central
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#1c1220";
  ctx.fill();
  ctx.strokeStyle = "#d4a857";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function animateSpin(finalRotation, onDone) {
  spinning = true;
  const start = rotation;
  const duration = 4200;
  const startTime = performance.now();

  function frame(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 4); // ease-out
    rotation = start + (finalRotation - start) * eased;
    drawWheel();
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      spinning = false;
      onDone();
    }
  }
  requestAnimationFrame(frame);
}

function pickWinningIndexFromRotation(finalRotation) {
  const n = segments.length;
  const angleStep = (2 * Math.PI) / n;
  // le pointeur est en haut (angle -PI/2 dans le repère canvas standard, ici 0 = vers la droite avant rotation)
  const normalized = ((-finalRotation - Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return Math.floor(normalized / angleStep) % n;
}

function showResult(label, spunByMe) {
  const banner = document.getElementById("result-banner");
  document.getElementById("result-text").textContent = label;
  document.getElementById("result-meta").textContent = spunByMe
    ? "C'est toi qui as lancé la roue !"
    : "Ta partenaire vient de lancer la roue !";
  banner.style.display = "block";
}

async function doSpin() {
  if (spinning) return;
  const winnerIndex = Math.floor(Math.random() * segments.length);
  const angleStep = (2 * Math.PI) / segments.length;
  // on vise le centre du segment gagnant, + plusieurs tours complets pour l'effet
  const targetAngle = -(winnerIndex * angleStep + angleStep / 2) - Math.PI / 2;
  const extraSpins = 6 + Math.random() * 2;
  const finalRotation = rotation + extraSpins * 2 * Math.PI + (targetAngle - (rotation % (2 * Math.PI)));

  animateSpin(finalRotation, async () => {
    const label = segments[winnerIndex].label;
    showResult(label, true);
    if (room) {
      await supabaseClient.from("wheel_spins").insert({
        room_id: room.id,
        result: label,
        spun_by: currentUser.id,
      });
    }
  });
}

function renderSegmentsEditor() {
  const list = document.getElementById("segments-list");
  list.innerHTML = segments.map((s, i) => `
    <div class="segment-row" data-index="${i}">
      <select class="seg-category">
        <option value="tendresse" ${s.category === "tendresse" ? "selected" : ""}>Tendresse</option>
        <option value="complicite" ${s.category === "complicite" ? "selected" : ""}>Complicité</option>
        <option value="defi" ${s.category === "defi" ? "selected" : ""}>Défi</option>
        <option value="souvenir" ${s.category === "souvenir" ? "selected" : ""}>Souvenir</option>
      </select>
      <input type="text" class="seg-label" value="${s.label.replace(/"/g, '&quot;')}">
      <button class="remove-seg" title="Supprimer">×</button>
    </div>
  `).join("");

  list.querySelectorAll(".segment-row").forEach(row => {
    const idx = Number(row.dataset.index);
    row.querySelector(".seg-label").addEventListener("input", (e) => {
      segments[idx].label = e.target.value;
    });
    row.querySelector(".seg-category").addEventListener("change", (e) => {
      segments[idx].category = e.target.value;
    });
    row.querySelector(".remove-seg").addEventListener("click", () => {
      if (segments.length <= 3) return alert("Il faut au moins 3 segments.");
      segments.splice(idx, 1);
      renderSegmentsEditor();
      drawWheel();
    });
  });
}

async function loadSegments() {
  if (!room) return;
  const { data } = await supabaseClient
    .from("wheel_segments")
    .select("segments")
    .eq("room_id", room.id)
    .maybeSingle();
  if (data && data.segments) {
    segments = data.segments;
  } else {
    segments = DEFAULT_SEGMENTS;
  }
  renderSegmentsEditor();
  drawWheel();
}

async function saveSegments() {
  if (!room) return;
  await supabaseClient
    .from("wheel_segments")
    .upsert({ room_id: room.id, segments, updated_at: new Date().toISOString() });
  const confirm = document.getElementById("save-confirm");
  confirm.style.display = "inline";
  setTimeout(() => (confirm.style.display = "none"), 2000);
}

function subscribeToSpins() {
  if (!room) return;
  spinChannel = supabaseClient
    .channel(`wheel-spins-${room.id}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "wheel_spins", filter: `room_id=eq.${room.id}` },
      (payload) => {
        const spin = payload.new;
        if (spin.spun_by === currentUser.id) return; // déjà affiché localement
        // trouve l'index du résultat pour rejouer l'animation côté spectateur
        const idx = segments.findIndex(s => s.label === spin.result);
        if (idx >= 0) {
          const angleStep = (2 * Math.PI) / segments.length;
          const targetAngle = -(idx * angleStep + angleStep / 2) - Math.PI / 2;
          const extraSpins = 6;
          const finalRotation = rotation + extraSpins * 2 * Math.PI + (targetAngle - (rotation % (2 * Math.PI)));
          animateSpin(finalRotation, () => showResult(spin.result, false));
        } else {
          showResult(spin.result, false);
        }
      }
    )
    .subscribe();
}

async function init() {
  const code = getCurrentRoomCode();
  if (!code) {
    window.location.href = "../../index.html";
    return;
  }
  currentUser = await ensurePlayerSession();
  room = await getRoomByCode(code);
  document.getElementById("room-badge").innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;

  await loadSegments();
  subscribeToSpins();

  document.getElementById("spin-btn").addEventListener("click", doSpin);
  document.getElementById("save-segments-btn").addEventListener("click", saveSegments);
  document.getElementById("add-segment-btn").addEventListener("click", () => {
    segments.push({ label: "Nouvelle case", category: "complicite" });
    renderSegmentsEditor();
    drawWheel();
  });
}

init();
