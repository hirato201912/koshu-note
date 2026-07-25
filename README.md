# 講習ノート（koshu-note）

**講習会（夏期・冬期・春期）**専用の講師用アプリ。講師が授業の合間に生徒の記録を入力し、
「何ができるようになったか／まだ難しいか」を蓄積して、講習の終わりに**成長レポート**としてまとめる。
保護者へは最後に管理者がまとめて渡す前提。

イエスタ系アプリ（yesta-study 等）とは**UI・生徒データを切り離した独立アプリ**。
講師ログインだけ既存の `itoshima_teachers` を共有（同じ Supabase プロジェクト）。

## セットアップ
1. `npm install`
2. Supabase の SQL Editor で `supabase/koshu_tables_v2.sql` を実行
3. `koshu_terms` に講習会を1件登録（下記SQL）
4. `npm run dev` → http://localhost:3000
5. ログイン後、「生徒」タブで生徒を登録 → 「記録する」で入力

```sql
-- 夏期講習を登録（記録画面はこれを初期選択します）
insert into koshu_terms (name, season, year, start_date, end_date)
  values ('2026 夏期講習', 'summer', 2026, '2026-07-21', '2026-08-31');
```

## 画面
- `/`（ログイン）: `itoshima_teachers` で認証、`localStorage: koshu_teacher`
- `/record`（記録する）: 講習会（夏期を初期選択）＋生徒を選び、
  教科・学習内容・**理解度(5段階)**・**できるようになったこと**・**まだ難しいこと**・**次までに取り組むこと(任意)**を入力。
  入力は自動で端末に下書き保存（`localStorage: koshu_draft_{term}_{student}`）。冒頭に履歴確認への導線あり。
- `/history`（履歴・レポート）: 生徒別に「成長サマリー（できたことの積み上げ／理解度の推移／今の課題）」と授業タイムラインを表示。
  「レポート用にコピー」で報告文をクリップボードへ（管理者が最終編集）。
- `/students`（生徒）: 講習会用の生徒を追加・編集・一覧から外す。

## テーブル
- `koshu_terms`: 講習会マスタ（name / season(summer|winter|spring) / year / 期間 / active）
- `koshu_students`: 講習会専用の生徒（name / grade / note / active）
- `koshu_records`: 1コマ1レコード（term_id, student_id, teacher_id, lesson_date, subject, content, can_do, struggle, understanding, next_task）

## アイコン
`app/icon.png`（favicon）/ `app/apple-icon.png`（iOSホーム画面）/ `public/icon-192.png`・`icon-512.png`（PWA）。
emerald 背景＋白チェックマーク。作り直す場合は SVG を sharp でPNG化（AGENTS.md 参照）。
