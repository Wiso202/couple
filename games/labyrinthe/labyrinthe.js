const GRID_SIZE = 10;
const CELL = 40;

let room = null;
let currentUser = null;
let isCaptured = true;
let soloMode = false;
let maze = null;       // { cells, doors, goal }
let mazeStateRow = null;
let playerPos = { x: 0, y: 0 };
let won = false;

const canvas = document.getElementById("maze-canvas");
const ctx = canvas.getContext("2d");

// -------- RNG déterministe (mulberry32) pour générer le même labyrinthe des deux côtés --------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// -------- Génération du labyrinthe (recursive backtracking) --------
function generateMaze(seed) {
  const rand = mulberry32(seed);
  const cells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ x, y, walls: { top: true, right: true, bottom: true, left: true }, visited: false });
    }
    cells.push(row);
  }

  const stack = [];
  let current = cells[0][0];
  current.visited = true;
  stack.push(current);

  function neighbors(cell) {
    const dirs = [
      { dx: 0, dy: -1, wall: "top", opp: "bottom" },
      { dx: 1, dy: 0, wall: "right", opp: "left" },
      { dx: 0, dy: 1, wall: "bottom", opp: "top" },
      { dx: -1, dy: 0, wall: "left", opp: "right" },
    ];
    const result = [];
    for (const d of dirs) {
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE && !cells[ny][nx].visited) {
        result.push({ cell: cells[ny][nx], ...d });
      }
    }
    return result;
  }

  while (stack.length) {
    current = stack[stack.length - 1];
    const options = neighbors(current);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const choice = options[Math.floor(rand() * options.length)];
    current.walls[choice.wall] = false;
    choice.cell.walls[choice.opp] = false;
    choice.cell.visited = true;
    stack.push(choice.cell);
  }

  // BFS pour trouver le chemin solution du départ (0,0) à l'arrivée (N-1,N-1)
  const goal = { x: GRID_SIZE - 1, y: GRID_SIZE - 1 };
  const path = bfsPath(cells, { x: 0, y: 0 }, goal);

  // Choisit 2 portes verrouillées sur le chemin solution
  const doorCandidates = [];
  for (let i = 0; i < path.length - 1; i++) {
    doorCandidates.push({ a: path[i], b: path[i + 1] });
  }
  const doors = [];
  const usedIdx = new Set();
  const doorCount = Math.min(2, doorCandidates.length);
  while (doors.length < doorCount && usedIdx.size < doorCandidates.length) {
    const idx = Math.floor(rand() * doorCandidates.length);
    if (usedIdx.has(idx)) continue;
    usedIdx.add(idx);
    const pair = doorCandidates[idx];
    doors.push({ id: `door-${doors.length + 1}`, a: pair.a, b: pair.b });
  }

  return { cells, doors, goal };
}

function bfsPath(cells, start, goal) {
  const visited = new Set([`${start.x},${start.y}`]);
  const queue = [[cells[start.y][start.x]]];
  while (queue.length) {
    const path = queue.shift();
    const cell = path[path.length - 1];
    if (cell.x === goal.x && cell.y === goal.y) return path.map(c => ({ x: c.x, y: c.y }));
    const dirs = [
      { dx: 0, dy: -1, wall: "top" }, { dx: 1, dy: 0, wall: "right" },
      { dx: 0, dy: 1, wall: "bottom" }, { dx: -1, dy: 0, wall: "left" },
    ];
    for (const d of dirs) {
      if (cell.walls[d.wall]) continue;
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push([...path, cells[ny][nx]]);
    }
  }
  return [];
}

function doorBetween(x1, y1, x2, y2) {
  return maze.doors.find(d =>
    (d.a.x === x1 && d.a.y === y1 && d.b.x === x2 && d.b.y === y2) ||
    (d.a.x === x2 && d.a.y === y2 && d.b.x === x1 && d.b.y === y1)
  );
}

// -------- Rendu --------
function drawMaze(fullReveal) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e8c98a";
  ctx.lineWidth = 2;

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cell = maze.cells[y][x];
      const px = x * CELL, py = y * CELL;

      const drawWall = (has, x1, y1, x2, y2) => {
        if (!has) return;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      };
      drawWall(cell.walls.top, px, py, px + CELL, py);
      drawWall(cell.walls.right, px + CELL, py, px + CELL, py + CELL);
      drawWall(cell.walls.bottom, px, py + CELL, px + CELL, py + CELL);
      drawWall(cell.walls.left, px, py, px, py + CELL);
    }
  }

  // portes
  maze.doors.forEach(door => {
    const unlocked = mazeStateRow?.unlocked_doors?.includes(door.id);
    const midX = ((door.a.x + door.b.x) / 2 + 0.5) * CELL;
    const midY = ((door.a.y + door.b.y) / 2 + 0.5) * CELL;
    ctx.fillStyle = unlocked ? "rgba(212,168,87,0.35)" : "#b23a5c";
    ctx.beginPath();
    ctx.arc(midX, midY, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // but
  ctx.fillStyle = "rgba(212,168,87,0.9)";
  ctx.font = "20px serif";
  ctx.fillText("🏁", maze.goal.x * CELL + 8, maze.goal.y * CELL + 26);

  // joueur (toujours visible pour le guide ; pour le capturé c'est lui-même)
  ctx.fillStyle = "#d4577a";
  ctx.beginPath();
  ctx.arc(playerPos.x * CELL + CELL / 2, playerPos.y * CELL + CELL / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f5ede4";
  ctx.lineWidth = 2;
  ctx.stroke();
}

// -------- Déplacement --------
function canMove(dx, dy) {
  const cell = maze.cells[playerPos.y][playerPos.x];
  const dirMap = { "1,0": "right", "-1,0": "left", "0,1": "bottom", "0,-1": "top" };
  const wallKey = dirMap[`${dx},${dy}`];
  const nx = playerPos.x + dx, ny = playerPos.y + dy;
  if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) return false;

  const door = doorBetween(playerPos.x, playerPos.y, nx, ny);
  if (door) {
    const unlocked = mazeStateRow?.unlocked_doors?.includes(door.id);
    return !!unlocked;
  }
  return !cell.walls[wallKey];
}

async function move(dx, dy) {
  if (won) return;
  if (!canMove(dx, dy)) return;
  playerPos = { x: playerPos.x + dx, y: playerPos.y + dy };
  drawMaze();

  const isGoal = playerPos.x === maze.goal.x && playerPos.y === maze.goal.y;
  const { data } = await supabaseClient
    .from("maze_state")
    .update({ player_position: playerPos, won: isGoal, updated_at: new Date().toISOString() })
    .eq("room_id", room.id)
    .select()
    .single();
  if (data) mazeStateRow = data;
  if (isGoal) showWin();
}

function showWin() {
  won = true;
  document.getElementById("win-banner").style.display = "block";
}

// -------- Console du guide --------
function renderDoorsPanel() {
  const list = document.getElementById("doors-list");
  list.innerHTML = maze.doors.map((d, i) => {
    const unlocked = mazeStateRow?.unlocked_doors?.includes(d.id);
    return `<button class="btn btn-cg btn-cg-gold door-btn ${unlocked ? "unlocked" : ""}" data-door="${d.id}">
      ${unlocked ? "✓ Porte " + (i + 1) + " ouverte" : "Ouvrir la porte " + (i + 1)}
    </button>`;
  }).join("");

  list.querySelectorAll(".door-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const doorId = btn.dataset.door;
      const current = mazeStateRow?.unlocked_doors || [];
      if (current.includes(doorId)) return;
      const updated = [...current, doorId];
      const { data } = await supabaseClient
        .from("maze_state")
        .update({ unlocked_doors: updated, updated_at: new Date().toISOString() })
        .eq("room_id", room.id)
        .select()
        .single();
      if (data) mazeStateRow = data;
      renderDoorsPanel();
      drawMaze();
    });
  });
}

function subscribeToMazeState() {
  supabaseClient
    .channel(`maze-${room.id}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "maze_state", filter: `room_id=eq.${room.id}` },
      (payload) => {
        mazeStateRow = payload.new;
        if (!isCaptured || soloMode) {
          playerPos = mazeStateRow.player_position || playerPos;
        }
        if (mazeStateRow.won && !won) showWin();
        drawMaze();
        if (!isCaptured || soloMode) renderDoorsPanel();
      }
    )
    .subscribe();
}

async function ensureMazeState() {
  let { data } = await supabaseClient.from("maze_state").select("*").eq("room_id", room.id).maybeSingle();
  if (!data) {
    const seed = Math.floor(Math.random() * 1000000);
    const { data: inserted } = await supabaseClient
      .from("maze_state")
      .insert({ room_id: room.id, seed, player_position: { x: 0, y: 0 } })
      .select()
      .single();
    data = inserted;
  }
  return data;
}

async function init() {
  const code = getCurrentRoomCode();
  if (!code) { window.location.href = "../../index.html"; return; }
  currentUser = await ensurePlayerSession();
  room = await getRoomByCode(code);
  document.getElementById("room-badge").innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;

  soloMode = !room.player2_id;
  isCaptured = soloMode || currentUser.id === room.player1_id;

  mazeStateRow = await ensureMazeState();
  maze = generateMaze(mazeStateRow.seed);
  playerPos = mazeStateRow.player_position || { x: 0, y: 0 };
  won = !!mazeStateRow.won;

  const rolePill = document.getElementById("role-pill");
  const instructions = document.getElementById("role-instructions");
  const controlsHint = document.getElementById("controls-hint");

  if (isCaptured) {
    rolePill.textContent = soloMode ? "Mode solo — capturé(e) & guide" : "Tu es le/la capturé(e)";
    instructions.textContent = soloMode
      ? "Ta partenaire n'a pas encore rejoint : tu peux aussi ouvrir les portes toi-même en attendant."
      : "Déplace-toi avec les flèches du clavier. Les points rouges sont des portes verrouillées — ta partenaire doit te les ouvrir.";
    controlsHint.textContent = "Flèches du clavier pour se déplacer";
    document.getElementById("guide-panel").style.display = soloMode ? "block" : "none";
  } else {
    rolePill.textContent = "Tu es le/la guide";
    instructions.textContent = "Tu vois tout le labyrinthe. Ouvre les portes verrouillées pour que ta partenaire puisse avancer.";
    controlsHint.textContent = "";
    document.getElementById("guide-panel").style.display = "block";
  }

  if (won) showWin();
  drawMaze();
  if (!isCaptured || soloMode) renderDoorsPanel();
  subscribeToMazeState();

  if (isCaptured) {
    window.addEventListener("keydown", (e) => {
      const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (map[e.key]) {
        e.preventDefault();
        move(...map[e.key]);
      }
    });
  }
}

init();
