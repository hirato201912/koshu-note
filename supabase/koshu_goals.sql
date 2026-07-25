-- 講習×生徒ごとの「この講習で克服したい苦手」
-- 期末テストに向けて最初に1回設定し、レポート冒頭に表示する。
-- Supabase の SQL Editor で実行してください。

create extension if not exists "pgcrypto";

create table if not exists koshu_goals (
  id          uuid primary key default gen_random_uuid(),
  term_id     uuid not null references koshu_terms(id) on delete cascade,
  student_id  uuid not null references koshu_students(id) on delete cascade,
  weak_points text not null default '',   -- 克服したい苦手（複数は改行）
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (term_id, student_id)            -- 講習×生徒に1行（upsert 用）
);
