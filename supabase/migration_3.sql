-- ============================================================
-- Migration 3 — ajout du jeu "Sauteur Doré" (plateforme)
-- À exécuter seulement si tu avais déjà déployé le schéma avant.
-- ============================================================

create table if not exists platformer_scores (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  player_id uuid not null,
  score integer not null default 0,
  time_ms integer,
  won boolean default false,
  created_at timestamptz default now()
);
alter table platformer_scores enable row level security;

create policy "platformer_scores_all" on platformer_scores for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = platformer_scores.room_id
      union select player2_id from rooms where rooms.id = platformer_scores.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = platformer_scores.room_id
      union select player2_id from rooms where rooms.id = platformer_scores.room_id
    )
  );
