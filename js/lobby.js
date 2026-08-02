const ICONS = {
  platformer: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gPlat" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#e8c98a"/><stop offset="1" stop-color="#b23a5c"/></linearGradient></defs>
    <path d="M2 26 L11 10 L16 18 L20 12 L30 26 Z" fill="url(#gPlat)"/>
    <circle cx="22" cy="7" r="2.4" fill="#f5ede4"/>
    <path d="M11 10 V3" stroke="#e8c98a" stroke-width="1.6"/>
    <path d="M11 3 L16 5.4 L11 7.4 Z" fill="#d4577a"/>
  </svg>`,
  roue: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gRoue" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#f5c95d"/><stop offset="1" stop-color="#b23a5c"/></linearGradient></defs>
    <circle cx="16" cy="16" r="13" fill="url(#gRoue)" opacity="0.25"/>
    <circle cx="16" cy="16" r="13" stroke="#e8c98a" stroke-width="1.6"/>
    <path d="M16 3 L16 29 M3 16 L29 16 M6.8 6.8 L25.2 25.2 M25.2 6.8 L6.8 25.2" stroke="#e8c98a" stroke-width="1.2" opacity="0.8"/>
    <circle cx="16" cy="16" r="3.2" fill="#f5ede4"/>
  </svg>`,
  quiz: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gQuiz" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#e8c98a"/><stop offset="1" stop-color="#8a4a63"/></linearGradient></defs>
    <circle cx="12.5" cy="16" r="9" fill="url(#gQuiz)" opacity="0.55"/>
    <circle cx="19.5" cy="16" r="9" fill="url(#gQuiz)" opacity="0.55"/>
    <path d="M16 8 L17.2 12.8 L22 14 L17.2 15.2 L16 20 L14.8 15.2 L10 14 L14.8 12.8 Z" fill="#f5ede4"/>
  </svg>`,
  labyrinthe: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gLab" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#e8c98a"/><stop offset="1" stop-color="#b23a5c"/></linearGradient></defs>
    <circle cx="11" cy="12" r="6.4" fill="none" stroke="url(#gLab)" stroke-width="2.6"/>
    <rect x="15.5" y="17.5" width="3" height="11" rx="1" transform="rotate(45 17 23)" fill="url(#gLab)"/>
    <rect x="19" y="20" width="5" height="2.6" rx="1" transform="rotate(45 21.5 21.5)" fill="url(#gLab)"/>
    <rect x="22" y="17" width="5" height="2.6" rx="1" transform="rotate(45 24.5 18.5)" fill="url(#gLab)"/>
  </svg>`,
  kart: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gKart" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#e8c98a"/><stop offset="1" stop-color="#b23a5c"/></linearGradient></defs>
    <path d="M4 20 Q6 12 12 12 H20 Q26 12 28 20 Z" fill="url(#gKart)"/>
    <rect x="10" y="8" width="10" height="6" rx="2" fill="#f5ede4" opacity="0.85"/>
    <circle cx="9" cy="22" r="3.4" fill="#1c1220"/><circle cx="9" cy="22" r="1.5" fill="#e8c98a"/>
    <circle cx="23" cy="22" r="3.4" fill="#1c1220"/><circle cx="23" cy="22" r="1.5" fill="#e8c98a"/>
  </svg>`,
  catch: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="gCatch" x1="0" y1="0" x2="32" y2="32"><stop offset="0" stop-color="#d4577a"/><stop offset="1" stop-color="#6b3f5c"/></linearGradient></defs>
    <circle cx="10" cy="17" r="6.5" fill="url(#gCatch)"/>
    <rect x="4.5" y="13" width="6" height="4.5" rx="2" fill="url(#gCatch)"/>
    <circle cx="22" cy="17" r="6.5" fill="url(#gCatch)" opacity="0.85"/>
    <rect x="21.5" y="13" width="6" height="4.5" rx="2" fill="url(#gCatch)" opacity="0.85"/>
    <path d="M14 17 L18 17" stroke="#f5ede4" stroke-width="1.4" stroke-dasharray="2 2"/>
  </svg>`,
};

const GAMES = [
  {
    id: "platformer",
    icon: ICONS.platformer,
    title: "Sauteur Doré",
    desc: "6 niveaux thématiques, pièces, gelées à écraser, drapeau d'arrivée. Parallax, lumière et particules d'ambiance.",
    status: "ready",
    href: "games/platformer/index.html",
  },
  {
    id: "roue",
    icon: ICONS.roue,
    title: "Roue du Désir",
    desc: "Lancez la roue à deux, catégories personnalisables : massage, compliment, défi, souvenir tendre...",
    status: "ready",
    href: "games/roue/index.html",
  },
  {
    id: "quiz",
    icon: ICONS.quiz,
    title: "Compatibilité & Fantasmes",
    desc: "Répondez chacun en privé, découvrez ensuite vos points communs façon \"match %\".",
    status: "ready",
    href: "games/quiz/index.html",
  },
  {
    id: "labyrinthe",
    icon: ICONS.labyrinthe,
    title: "Labyrinthe Complice",
    desc: "L'un est piégé dans le labyrinthe, l'autre a le manuel et les codes pour le guider.",
    status: "ready",
    href: "games/labyrinthe/index.html",
  },
  {
    id: "kart",
    icon: ICONS.kart,
    title: "Mini Kart",
    desc: "Course vue du dessus, boosts, classement live entre vous deux.",
    status: "ready",
    href: "games/kart/index.html",
  },
  {
    id: "catch",
    icon: ICONS.catch,
    title: "Catch 2D",
    desc: "Combat léger façon Street Fighter, barres de vie, coups synchronisés en direct.",
    status: "ready",
    href: "games/catch/index.html",
  },
];

function renderGames(hasRoom) {
  const grid = document.getElementById("games-grid");
  grid.innerHTML = GAMES.map((g, i) => `
    <a class="cg-game-card ${hasRoom ? "" : "disabled"}" style="--i:${i};" href="${hasRoom ? g.href : "#"}">
      <div class="icon-badge">${g.icon}</div>
      <h3>${g.title}</h3>
      <p>${g.desc}</p>
      <span class="tag ${g.status === "soon" ? "soon" : ""}">${g.status === "ready" ? "Jouable" : "Bientôt"}</span>
    </a>
  `).join("");

  grid.querySelectorAll(".cg-game-card").forEach(card => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
      const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
      card.style.transform = `translateY(-6px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}

function updateRoomUI(room) {
  const badge = document.getElementById("room-badge");
  const noRoom = document.getElementById("no-room-view");
  const inRoom = document.getElementById("in-room-view");

  if (room) {
    badge.innerHTML = `<span class="cg-room-badge">Salle ${room.code}</span>`;
    noRoom.style.display = "none";
    inRoom.style.display = "block";
    document.getElementById("room-code-display").textContent = room.code;
    renderGames(true);
  } else {
    badge.innerHTML = "";
    noRoom.style.display = "block";
    inRoom.style.display = "none";
    renderGames(false);
  }
}

function showError(msg) {
  const el = document.getElementById("lobby-error");
  el.textContent = msg;
  el.style.display = "block";
}

async function init() {
  const savedCode = getCurrentRoomCode();
  if (savedCode) {
    try {
      const room = await getRoomByCode(savedCode);
      updateRoomUI(room);
    } catch {
      updateRoomUI(null);
    }
  } else {
    updateRoomUI(null);
  }

  document.getElementById("create-room-btn").addEventListener("click", async () => {
    try {
      const name = document.getElementById("room-name-input").value.trim();
      const room = await createRoom(name);
      updateRoomUI(room);
    } catch (e) {
      showError("Impossible de créer la salle. Vérifie ta configuration Supabase.");
      console.error(e);
    }
  });

  document.getElementById("join-room-btn").addEventListener("click", async () => {
    try {
      const code = document.getElementById("join-code-input").value.trim();
      if (code.length !== 6) return showError("Le code fait 6 caractères.");
      const room = await joinRoom(code);
      updateRoomUI(room);
    } catch (e) {
      showError(e.message || "Salle introuvable.");
    }
  });

  document.getElementById("leave-room-btn").addEventListener("click", () => {
    localStorage.removeItem("cg_room_code");
    updateRoomUI(null);
  });
}

init();
