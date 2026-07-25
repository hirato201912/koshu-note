-- 教材の記録を追加
--   material    … 使った教材（フォレスタステップ / 塾コピー、複数可は「・」区切り）
--   copy_lesson … 塾コピーの講座（第1講座〜第8講座、複数可は「・」区切り）
-- Supabase の SQL Editor で実行してください。

alter table koshu_records add column if not exists material    text not null default '';
alter table koshu_records add column if not exists copy_lesson text not null default '';
