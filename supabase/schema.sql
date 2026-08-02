-- ============================================================
-- Couple Games — Schéma Supabase
-- À exécuter dans Supabase > SQL Editor
-- ============================================================

-- On utilise l'auth anonyme de Supabase (supabase.auth.signInAnonymously())
-- pour donner un id stable à chaque joueur, sans compte/mot de passe.
-- Pense à activer "Anonymous Sign-Ins" dans Authentication > Providers.

-- ------------------------------------------------------------
-- ROOMS : une salle = un couple (ou groupe d'amis) qui joue ensemble
-- ------------------------------------------------------------
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,               -- code à 6 caractères ex: "AB12CD"
  name text,
  player1_id uuid,
  player2_id uuid,
  created_at timestamptz default now()
);

alter table rooms enable row level security;

-- Tout le monde authentifié (même anonymement) peut voir/rejoindre une room via son code
create policy "rooms_select" on rooms for select
  using (true);

create policy "rooms_insert" on rooms for insert
  with check (auth.uid() = player1_id);

create policy "rooms_update_join" on rooms for update
  using (player2_id is null or auth.uid() in (player1_id, player2_id))
  with check (auth.uid() in (player1_id, player2_id));

-- ------------------------------------------------------------
-- ROUE DU DÉSIR
-- ------------------------------------------------------------
create table if not exists wheel_segments (
  room_id uuid primary key references rooms(id) on delete cascade,
  segments jsonb not null,     -- [{ "label": "Massage 10min", "category": "tendresse" }, ...]
  updated_at timestamptz default now()
);

create table if not exists wheel_spins (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  result text not null,
  spun_by uuid not null,
  created_at timestamptz default now()
);

alter table wheel_segments enable row level security;
alter table wheel_spins enable row level security;

create policy "wheel_segments_all" on wheel_segments for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = wheel_segments.room_id
      union
      select player2_id from rooms where rooms.id = wheel_segments.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = wheel_segments.room_id
      union
      select player2_id from rooms where rooms.id = wheel_segments.room_id
    )
  );

create policy "wheel_spins_all" on wheel_spins for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = wheel_spins.room_id
      union
      select player2_id from rooms where rooms.id = wheel_spins.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = wheel_spins.room_id
      union
      select player2_id from rooms where rooms.id = wheel_spins.room_id
    )
  );

-- ------------------------------------------------------------
-- QUIZ MIROIR — réponses privées jusqu'à ce que les deux aient répondu
-- ------------------------------------------------------------
create table if not exists quiz_answers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  player_id uuid not null,
  question_id text not null,
  answer jsonb not null,       -- { "type": "scale", "value": 7 } ou { "type": "choice", "value": "..." }
  created_at timestamptz default now(),
  unique (room_id, player_id, question_id)
);

alter table quiz_answers enable row level security;

-- Un joueur voit toujours sa propre réponse.
-- Il ne voit la réponse du partenaire QUE si les deux ont déjà répondu à cette question.
create policy "quiz_answers_select" on quiz_answers for select
  using (
    player_id = auth.uid()
    or (
      select count(*) from quiz_answers qa2
      where qa2.room_id = quiz_answers.room_id
        and qa2.question_id = quiz_answers.question_id
    ) >= 2
  );

create policy "quiz_answers_insert" on quiz_answers for insert
  with check (player_id = auth.uid());

-- ------------------------------------------------------------
-- LABYRINTHE COMPLICE
-- ------------------------------------------------------------
create table if not exists maze_state (
  room_id uuid primary key references rooms(id) on delete cascade,
  seed integer not null default floor(random() * 1000000),
  player_position jsonb default '{"x":0,"y":0}'::jsonb,
  unlocked_doors jsonb default '[]'::jsonb,
  levers jsonb default '{}'::jsonb,
  won boolean default false,
  updated_at timestamptz default now()
);
alter table maze_state enable row level security;
create policy "maze_state_all" on maze_state for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = maze_state.room_id
      union select player2_id from rooms where rooms.id = maze_state.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = maze_state.room_id
      union select player2_id from rooms where rooms.id = maze_state.room_id
    )
  );

-- ------------------------------------------------------------
-- MINI KART (structure prête)
-- ------------------------------------------------------------
create table if not exists races (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  player_id uuid not null,
  lap_time_ms integer,
  created_at timestamptz default now()
);
alter table races enable row level security;
create policy "races_all" on races for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = races.room_id
      union select player2_id from rooms where rooms.id = races.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = races.room_id
      union select player2_id from rooms where rooms.id = races.room_id
    )
  );

-- ------------------------------------------------------------
-- CATCH 2D (structure prête)
-- ------------------------------------------------------------
create table if not exists fight_state (
  room_id uuid primary key references rooms(id) on delete cascade,
  player1_hp integer default 100,
  player2_hp integer default 100,
  moves jsonb default '{}'::jsonb,   -- { "p1": "attaque", "p2": "parade" }
  round integer default 1,
  log jsonb default '[]'::jsonb,
  winner uuid,
  updated_at timestamptz default now()
);
alter table fight_state enable row level security;
create policy "fight_state_all" on fight_state for all
  using (
    auth.uid() in (
      select player1_id from rooms where rooms.id = fight_state.room_id
      union select player2_id from rooms where rooms.id = fight_state.room_id
    )
  )
  with check (
    auth.uid() in (
      select player1_id from rooms where rooms.id = fight_state.room_id
      union select player2_id from rooms where rooms.id = fight_state.room_id
    )
  );

-- ------------------------------------------------------------
-- SAUTEUR DORÉ (jeu de plateforme)
-- ------------------------------------------------------------
create table if not exists platformer_scores (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  player_id uuid not null,
  level integer not null default 1,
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

-- ------------------------------------------------------------
-- Active le Realtime sur les tables qui en ont besoin
-- ------------------------------------------------------------
alter publication supabase_realtime add table wheel_spins;
alter publication supabase_realtime add table quiz_answers;
alter publication supabase_realtime add table maze_state;
alter publication supabase_realtime add table fight_state;
alter publication supabase_realtime add table races;
alter publication supabase_realtime add table rooms;
