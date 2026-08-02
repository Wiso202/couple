const RULES = {
  attaque_attaque: [10, 10],
  attaque_parade: [5, 0],
  attaque_special: [0, 25],
  parade_attaque: [0, 5],
  parade_parade: [0, 0],
  parade_special: [25, 0],
  special_attaque: [25, 0],
  special_parade: [0, 25],
  special_special: [20, 20],
};
const MOVE_LABELS = { attaque: "Attaque ⚔️", parade: "Parade 🛡️", special: "Spécial ✨" };

let room = null;
let currentUser = null;
let myKey = null;   // 'p1' ou 'p2'
let otherKey = null;
let isHost = false;
let resolving = false;
let myMoveChosen = false;

function damageKeyPair() {
  return `${myKey}_${otherKey}`; // pas utilisé directement, RULES est indexé p1_p2
}

async function ensureFightState() {
  let { data } = await supabaseClient.from("fight_state").select("*").eq("room_id", room.id).maybeSingle();
  if (!data) {
    const { data: inserted } = await supabaseClient
      .from("fight_state")
      .insert({ room_id: room.id, player1_hp: 100, player2_hp: 100, moves: {}, round: 1 })
      .select()
      .single();
    data = inserted;
  }
  return data;
}

function renderState(state) {
  const myHpVal = myKey === "p1" ? state.player1_hp : state.player2_hp;
  const oppHpVal = myKey === "p1" ? state.player2_hp : state.player1_hp;

  document.getElementById("hp-you").style.width = Math.max(0, myHpVal) + "%";
  document.getElementById("hp-opp").style.width = Math.max(0, oppHpVal) + "%";
  document.getElementById("round-timer").textContent = `Round ${state.round}`;

  const iHaveChosen = !!state.moves?.[myKey];
  const oppHasChosen = !!state.moves?.[otherKey];

  document.querySelectorAll(".move-btn").forEach(btn => (btn.disabled = iHaveChosen));
  document.getElementById("wait-status").textContent = iHaveChosen
    ? (oppHasChosen ? "Résolution du round..." : "En attente de ta partenaire...")
    : "";

  if (myHpVal <= 0 || oppHpVal <= 0) {
    showWinner(myHpVal > oppHpVal);
  }
}

function renderLog(log) {
  const el = document.getElementById("combat-log");
  el.innerHTML = (log || []).slice().reverse().map(entry => `<div>${entry}</div>`).join("");
}

function playHitAnimation(target) {
  const el = document.getElementById(target === "you" ? "fighter-you" : "fighter-opp");
  el.classList.add("hit");
  setTimeout(() => el.classList.remove("hit"), 400);
}

function showWinner(iWon) {
  const banner = document.getElementById("win-banner");
  banner.style.display = "block";
  document.getElementById("win-text").textContent = iWon ? "🏆 Tu as gagné !" : "💫 Ta partenaire a gagné !";
  document.querySelectorAll(".move-btn").forEach(btn => (btn.disabled = true));
}

async function chooseMove(move) {
  if (myMoveChosen) return;
  myMoveChosen = true;
  const { data: current } = await supabaseClient.from("fight_state").select("moves").eq("room_id", room.id).single();
  const moves = { ...(current?.moves || {}), [myKey]: move };
  const { data } = await supabaseClient
    .from("fight_state")
    .update({ moves, updated_at: new Date().toISOString() })
    .eq("room_id", room.id)
    .select()
    .single();
  if (data) {
    renderState(data);
    renderLog(data.log);
    await maybeResolve(data);
  }
}

async function maybeResolve(state) {
  if (!isHost) return;
  if (resolving) return;
  const m1 = state.moves?.p1;
  const m2 = state.moves?.p2;
  if (!m1 || !m2) return;

  resolving = true;
  const key = `${m1}_${m2}`;
  const [dmg1, dmg2] = RULES[key];

  const newHp1 = Math.max(0, state.player1_hp - dmg1);
  const newHp2 = Math.max(0, state.player2_hp - dmg2);

  const logEntry = `Round ${state.round} — Toi: ${MOVE_LABELS[m1]} · Partenaire: ${MOVE_LABELS[m2]}`;
  const newLog = [...(state.log || []), logEntry];

  const gameOver = newHp1 <= 0 || newHp2 <= 0;
  const winner = gameOver ? (newHp1 > newHp2 ? room.player1_id : room.player2_id) : null;

  const { data } = await supabaseClient
    .from("fight_state")
    .update({
      player1_hp: newHp1,
      player2_hp: newHp2,
      moves: {},
      round: state.round + 1,
      log: newLog,
      winner,
      updated_at: new Date().toISOString(),
    })
    .eq("room_id", room.id)
    .select()
    .single();

  resolving = false;
  if (data) {
    if (dmg1 > 0) playHitAnimation(myKey === "p1" ? "you" : "opp");
    if (dmg2 > 0) playHitAnimation(myKey === "p2" ? "you" : "opp");
  }
}

function subscribeToFight() {
  supabaseClient
    .channel(`fight-${room.id}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "fight_state", filter: `room_id=eq.${room.id}` },
      (payload) => {
        const state = payload.new;
        myMoveChosen = !!state.moves?.[myKey];
        renderState(state);
        renderLog(state.log);
        maybeResolve(state);
      }
    )
    .subscribe();
}

async function restartFight() {
  await supabaseClient
    .from("fight_state")
    .update({ player1_hp: 100, player2_hp: 100, moves: {}, round: 1, log: [], winner: null, updated_at: new Date().toISOString() })
    .eq("room_id", room.id);
  document.getElementById("win-banner").style.display = "none";
  myMoveChosen = false;
}

async function init() {
  const code = getCurrentRoomCode();
  if (!code) { window.location.href = "../../index.html"; return; }
  currentUser = await ensurePlayerSession();
  room = await getRoomByCode(code);
  document.getElementById("room-badge").innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;

  if (!room.player2_id) {
    document.getElementById("wait-status").textContent = "En attente que ta partenaire rejoigne la salle...";
  }

  myKey = currentUser.id === room.player1_id ? "p1" : "p2";
  otherKey = myKey === "p1" ? "p2" : "p1";
  isHost = myKey === "p1";

  const state = await ensureFightState();
  myMoveChosen = !!state.moves?.[myKey];
  renderState(state);
  renderLog(state.log);
  subscribeToFight();

  document.querySelectorAll(".move-btn").forEach(btn => {
    btn.addEventListener("click", () => chooseMove(btn.dataset.move));
  });
  document.getElementById("restart-btn").addEventListener("click", restartFight);
}

init();
