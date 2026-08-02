// ============================================================
// Configuration Supabase — remplace ces deux valeurs par les tiennes
// (Supabase Dashboard > Project Settings > API)
// ============================================================
const SUPABASE_URL = "https://ebjoibeucnunanvoxcdh.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImViam9pYmV1Y251bmFudm94Y2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU2ODgxNDMsImV4cCI6MjEwMTI2NDE0M30.4dVj1pnrnI8JhpUu4C3cNvq_PhHkkiVhhTj5GiK6L6c";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ------------------------------------------------------------
// Assure une session anonyme (un id stable par navigateur/joueur)
// ------------------------------------------------------------
async function ensurePlayerSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) return session.user;

  const { data, error } = await supabaseClient.auth.signInAnonymously();
  if (error) {
    console.error("Erreur de connexion anonyme :", error);
    throw error;
  }
  return data.user;
}

// ------------------------------------------------------------
// Room courante (stockée en localStorage pour retrouver sa partie)
// ------------------------------------------------------------
function getCurrentRoomCode() {
  return localStorage.getItem("cg_room_code");
}

function setCurrentRoomCode(code) {
  localStorage.setItem("cg_room_code", code);
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans caractères ambigus
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function createRoom(name) {
  const user = await ensurePlayerSession();
  const code = generateRoomCode();
  const { data, error } = await supabaseClient
    .from("rooms")
    .insert({ code, name: name || null, player1_id: user.id })
    .select()
    .single();
  if (error) throw error;
  setCurrentRoomCode(code);
  return data;
}

async function joinRoom(code) {
  const user = await ensurePlayerSession();
  const { data: room, error } = await supabaseClient
    .from("rooms")
    .select("*")
    .eq("code", code.toUpperCase())
    .single();
  if (error || !room) throw new Error("Salle introuvable. Vérifie le code.");

  if (room.player1_id !== user.id && !room.player2_id) {
    const { data: updated, error: updateError } = await supabaseClient
      .from("rooms")
      .update({ player2_id: user.id })
      .eq("id", room.id)
      .select()
      .single();
    if (updateError) throw updateError;
    setCurrentRoomCode(updated.code);
    return updated;
  }

  setCurrentRoomCode(room.code);
  return room;
}

async function getRoomByCode(code) {
  const { data, error } = await supabaseClient
    .from("rooms")
    .select("*")
    .eq("code", code.toUpperCase())
    .single();
  if (error) throw error;
  return data;
}
