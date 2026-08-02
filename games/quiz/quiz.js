const QUESTIONS = [
  { id: "q1", type: "scale", text: "Envie d'essayer un nouveau resto ce mois-ci ? (0 = pas envie, 10 = à fond)" },
  { id: "q2", type: "scale", text: "Ton niveau d'envie pour un week-end surprise organisé par l'autre" },
  { id: "q3", type: "choice", text: "Ta soirée idéale en ce moment", options: ["Cocooning à la maison", "Sortie/restaurant", "Aventure/activité", "Soirée jeux à deux"] },
  { id: "q4", type: "scale", text: "Envie de plus de gestes tendres au quotidien (0 à 10)" },
  { id: "q5", type: "choice", text: "Ce qui te ferait le plus plaisir cette semaine", options: ["Un mot doux surprise", "Un massage", "Du temps qualité sans écran", "Un cadeau symbolique"] },
  { id: "q6", type: "scale", text: "Envie de pimenter la routine actuelle (0 à 10)" },
];

let room = null;
let currentUser = null;
let partnerId = null;
let answers = {}; // { question_id: value }

function renderForm() {
  const form = document.getElementById("quiz-form");
  form.innerHTML = QUESTIONS.map(q => {
    if (q.type === "scale") {
      return `
        <div class="q-card" data-qid="${q.id}">
          <h4>${q.text}</h4>
          <div class="q-scale">
            <input type="range" min="0" max="10" value="5" class="scale-input" data-qid="${q.id}">
            <span class="val" id="val-${q.id}">5</span>
          </div>
        </div>`;
    }
    return `
      <div class="q-card" data-qid="${q.id}">
        <h4>${q.text}</h4>
        <div class="q-choices">
          ${q.options.map(opt => `<button type="button" class="q-choice-btn" data-qid="${q.id}" data-val="${opt}">${opt}</button>`).join("")}
        </div>
      </div>`;
  }).join("");

  form.querySelectorAll(".scale-input").forEach(input => {
    input.addEventListener("input", (e) => {
      const qid = e.target.dataset.qid;
      answers[qid] = { type: "scale", value: Number(e.target.value) };
      document.getElementById(`val-${qid}`).textContent = e.target.value;
    });
    answers[input.dataset.qid] = { type: "scale", value: 5 };
  });

  form.querySelectorAll(".q-choice-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const qid = btn.dataset.qid;
      answers[qid] = { type: "choice", value: btn.dataset.val };
      form.querySelectorAll(`.q-choice-btn[data-qid="${qid}"]`).forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
  });
}

async function submitAnswers() {
  const rows = QUESTIONS.map(q => ({
    room_id: room.id,
    player_id: currentUser.id,
    question_id: q.id,
    answer: answers[q.id],
  }));
  const { error } = await supabaseClient.from("quiz_answers").upsert(rows, { onConflict: "room_id,player_id,question_id" });
  if (error) {
    console.error(error);
    alert("Erreur lors de l'envoi des réponses.");
    return;
  }
  const statusEl = document.getElementById("submit-status");
  statusEl.style.display = "inline-block";
  statusEl.textContent = "Réponses envoyées — en attente de ta partenaire";
  document.getElementById("submit-quiz-btn").disabled = true;
  checkReveal();
}

function computeMatch(mine, theirs) {
  let totalScore = 0;
  const rows = [];
  QUESTIONS.forEach(q => {
    const a = mine[q.id];
    const b = theirs[q.id];
    if (!a || !b) return;
    let similarity;
    if (q.type === "scale") {
      const diff = Math.abs(a.value - b.value);
      similarity = 1 - diff / 10;
    } else {
      similarity = a.value === b.value ? 1 : 0;
    }
    totalScore += similarity;
    rows.push({ text: q.text, mine: a.value, theirs: b.value, similarity });
  });
  const pct = Math.round((totalScore / QUESTIONS.length) * 100);
  return { pct, rows };
}

async function checkReveal() {
  const { data, error } = await supabaseClient
    .from("quiz_answers")
    .select("*")
    .eq("room_id", room.id);
  if (error || !data) return;

  const mineRows = data.filter(r => r.player_id === currentUser.id);
  const theirRows = data.filter(r => r.player_id !== currentUser.id);

  if (mineRows.length < QUESTIONS.length || theirRows.length < QUESTIONS.length) {
    return; // pas encore complet des deux côtés (ou RLS masque encore le partenaire)
  }

  const mine = {};
  mineRows.forEach(r => (mine[r.question_id] = r.answer));
  const theirs = {};
  theirRows.forEach(r => (theirs[r.question_id] = r.answer));

  const { pct, rows } = computeMatch(mine, theirs);

  document.getElementById("reveal-section").style.display = "block";
  document.getElementById("match-pct").textContent = pct + "%";
  document.getElementById("compare-list").innerHTML = rows.map(r => `
    <div class="compare-row">
      <span>${r.text}</span>
      <span style="color:var(--gold-soft); font-family:var(--font-mono);">
        ${typeof r.mine === "number" ? r.mine + "/10" : r.mine} vs ${typeof r.theirs === "number" ? r.theirs + "/10" : r.theirs}
      </span>
    </div>
  `).join("");

  document.getElementById("submit-status").textContent = "Révélé ✓";
}

function subscribeToAnswers() {
  supabaseClient
    .channel(`quiz-${room.id}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "quiz_answers", filter: `room_id=eq.${room.id}` },
      () => checkReveal()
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

  renderForm();
  subscribeToAnswers();
  await checkReveal(); // au cas où les deux ont déjà répondu avant cette visite

  document.getElementById("submit-quiz-btn").addEventListener("click", submitAnswers);
}

init();
