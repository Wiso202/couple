-- ============================================================
-- Migration 4 — ajout du multi-niveaux pour "Sauteur Doré"
-- À exécuter seulement si tu avais déjà déployé la table
-- platformer_scores avant cette mise à jour.
-- ============================================================

alter table platformer_scores add column if not exists level integer not null default 1;
