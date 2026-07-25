# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# 講習ノート（koshu-note）

講習会（夏期・冬期・春期）専用の講師用記録アプリ。**イエスタ系アプリ（yesta-study 等）とはUI・生徒データを切り離した独立アプリ**。ただし講師ログインだけ既存の `itoshima_teachers` を共有。同じ Supabase プロジェクトを使う。

- **認証**: `itoshima_teachers`（コード＋パスワード）。ログイン状態は `localStorage: koshu_teacher`。
- **生徒**: 専用テーブル `koshu_students`（`active=true` のみ表示）。yesta_students は使わない。
- **記録**: `koshu_records`（1コマ1レコード）。項目 = subject / material(教材:フォレスタステップ/塾コピー、複数は「・」) / copy_lesson(塾コピーの講座 第1〜第8、複数は「・」) / content(学習内容) / can_do(できるようになったこと) / struggle(課題) / understanding(理解度5段階ラベル) / next_task(次までに取り組むこと=任意宿題)。
- 教材/講座の定数は `lib/ui.ts` の MATERIALS / COPY_LESSONS。列追加DDLは `supabase/koshu_add_material.sql`。
- **目標**: `koshu_goals`（term×生徒に1行、unique制約でupsert）。列は weak_points（この講習で克服したい苦手）のみ。`/history` 上部で設定、レポート冒頭・記録画面上部に表示。DDLは `supabase/koshu_goals.sql`。
- **講習会の並び**: `lib/ui.ts` の `sortTerms`（夏期→冬期→春期の時系列順）。record/history 両方で適用。
- **デザイン方針**: 絵文字アイコンは基本使わない（色・タイポ・左ボーダーで整理）。ブランドマークの白チェックはヘッダー/ログインのみ。スマホ操作前提。
- **講習会**: `koshu_terms`。記録画面は season='summer' を初期選択。
- DDLは `supabase/koshu_tables_v2.sql`（Supabase SQL Editorで要実行。v1の koshu_tables.sql は初版で歴史的参照のみ）。
- 下書きは `localStorage: koshu_draft_{term}_{student}` に自動保存（DB同期なし）。
- レポートは `/history` の成長サマリー＋「レポート用にコピー」でテキスト生成。**保護者へは最後に管理者がまとめて渡す前提**（アプリから直接送らない）。
- デザイン: emerald 基調（primary=emerald-600）。アイコンは白チェックマーク。favicon=`app/icon.png`、iOS=`app/apple-icon.png`、PWA=`public/icon-192.png`/`icon-512.png`（`gen-icons.mjs` 相当のSVGを sharp でPNG化して生成）。
- 画面: `/`(login) → `/record`(記録) / `/history`(履歴・レポート) / `/students`(生徒管理)。下タブ `app/nav.tsx`。
