-- ============================================================
-- Migration 2 — à exécuter UNIQUEMENT si tu avais déjà lancé
-- schema.sql avant l'ajout des jeux Labyrinthe / Kart / Catch.
-- Si tu déploies pour la première fois, ignore ce fichier :
-- schema.sql contient déjà tout.
-- ============================================================

alter table maze_state add column if not exists seed integer not null default floor(random() * 1000000);
alter table maze_state add column if not exists won boolean default false;
alter table maze_state alter column player_position set default '{"x":0,"y":0}'::jsonb;

alter table fight_state add column if not exists moves jsonb default '{}'::jsonb;
alter table fight_state add column if not exists round integer default 1;
alter table fight_state add column if not exists log jsonb default '[]'::jsonb;
alter table fight_state add column if not exists winner uuid;
alter table fight_state drop column if exists last_move;
