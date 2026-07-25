-- 講習ノート（koshu-note）テーブル v2
-- 変更点:
--   1) 講習会専用の生徒テーブル koshu_students を新設（yesta_students とは分離）
--   2) koshu_records を成長記録むけに項目追加（できるようになったこと/課題/理解度5段階/次の取り組み）
--      + 参照先の生徒を koshu_students に付け替え
--
-- まだ本番データが無い前提の移行です。Supabase の SQL Editor で実行してください。
-- koshu_terms はそのまま使います。

create extension if not exists "pgcrypto";

-- ① 講習会専用の生徒（yesta_students とは別管理）
create table if not exists koshu_students (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  grade      text not null default '',   -- 学年（任意。小6/中1/高2 など）
  note       text not null default '',   -- メモ（任意。教科や志望校など）
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ② 記録テーブルの項目を追加（既存の空テーブルにカラムを足す）
alter table koshu_records add column if not exists can_do    text not null default '';
alter table koshu_records add column if not exists struggle  text not null default '';
alter table koshu_records add column if not exists next_task text not null default '';

-- ③ 生徒参照を yesta_students から koshu_students へ付け替え
--    （空テーブル前提。既存の外部キー制約名は環境で異なるため動的に外す）
do $$
declare fk record;
begin
  for fk in
    select conname from pg_constraint
    where conrelid = 'koshu_records'::regclass and contype = 'f'
      and confrelid = 'yesta_students'::regclass
  loop
    execute format('alter table koshu_records drop constraint %I', fk.conname);
  end loop;
end $$;

alter table koshu_records
  add constraint koshu_records_student_fk
  foreign key (student_id) references koshu_students(id) on delete cascade;

create index if not exists idx_koshu_records_term_student
  on koshu_records (term_id, student_id, lesson_date);

-- 動作確認用の生徒サンプル（不要なら消してOK。アプリの「生徒」画面からも追加できます）
-- insert into koshu_students (name, grade) values ('山田 太郎', '中2'), ('鈴木 花子', '中3');
