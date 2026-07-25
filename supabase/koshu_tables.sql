-- 講習ノート（koshu-note）用テーブル
-- 同じ Supabase プロジェクトに作成する。講師 itoshima_teachers・生徒 yesta_students を共有し、
-- 記録テーブルだけ新設する。Supabase の SQL Editor でこのファイルを実行してください。
--
-- 前提: yesta_students.id / itoshima_teachers.id は uuid 型。

-- 拡張（uuid 生成用。既に有効なら何もしない）
create extension if not exists "pgcrypto";

-- ① 講習会マスタ（2026夏期・2026冬期… を1行ずつ）
create table if not exists koshu_terms (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,                 -- 例: 2026 夏期講習
  season     text not null check (season in ('summer','winter','spring')),
  year       int  not null,
  start_date date,
  end_date   date,
  active     boolean not null default true, -- 現在受付中の講習会だけ true
  created_at timestamptz not null default now()
);

-- ② 授業記録（1コマ＝1レコード。生徒ごとに日付順で積み上がる）
create table if not exists koshu_records (
  id            uuid primary key default gen_random_uuid(),
  term_id       uuid not null references koshu_terms(id) on delete cascade,
  student_id    uuid not null references yesta_students(id),
  teacher_id    uuid references itoshima_teachers(id),
  lesson_date   date not null default current_date,
  subject       text not null default '',   -- 教科（国語/数学/英語/理科/社会）
  content       text not null default '',   -- 今日やったこと
  homework      text not null default '',   -- 宿題
  parent_note   text not null default '',   -- 保護者へ伝える様子（自由記述）
  understanding text not null default '',   -- わからない / なんとなくわかる / よくわかった
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_koshu_records_term_student
  on koshu_records (term_id, student_id, lesson_date);

-- updated_at 自動更新
create or replace function set_koshu_records_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_koshu_records_updated_at on koshu_records;
create trigger trg_koshu_records_updated_at
  before update on koshu_records
  for each row execute function set_koshu_records_updated_at();

-- 動作確認用のサンプル講習会（不要なら削除）
-- insert into koshu_terms (name, season, year, start_date, end_date)
--   values ('2026 夏期講習', 'summer', 2026, '2026-07-21', '2026-08-31');
