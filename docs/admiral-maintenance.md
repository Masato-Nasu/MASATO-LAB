# ADMIRAL INDUSTRIES 更新チェックリスト

対象: MASATO-LAB / Cloudflare Pages `masato-lab` / `admiral-industries/`。
製品追加・削除・改名・起動先変更時は以下を一式として確認する。既存作品とKV累計を保持する。

## 変更箇所

- [ ] `admiral-industries/index.html`: 製品一覧、紹介文、画像、製品詳細へのリンク、日英表記。
- [ ] `admiral-industries/products/<id>/index.html`: 製品詳細、購入ボタン（`class="btn primary app-launch"`、`data-launch="<id>"`）、起動先URL、MASATO LABの個別作品ページへのリンク、日英表記。
- [ ] `admiral-industries/leadership/index.html`: 中核製品名・製品数・計画・仮想売上の換算単価説明、起動数・仮想売上・最多起動製品・社長報告。
- [ ] `admiral-industries/assets/site.js`: 集計対象ID、製品表示名、社内換算単価、必要に応じ画像取得の別名設定。変更後は関連HTMLのJSキャッシュバージョンも更新。
- [ ] `functions/api/admiral/launch.js`: 新製品IDを記録許可リストに登録。
- [ ] `functions/api/admiral/stats.js`: 同じIDを取得対象に登録。
- [ ] NEWSの一覧・トップ最新情報（発表を伴う場合）。全ページのナビゲーション、日英切替、デザインの整合性。
- [ ] 製品IDは全箇所で統一。仮想換算単価は既存方針に合わせ、未指定なら仮定を明示。実際の販売価格（¥0）と混同しない。

## 検証と公開

- [ ] 既存のKVキー `admiral:launch:<id>` と累計を維持。ADMIRAL経由の購入ボタンクリックを記録する仕様を維持し、直リンクからの起動や実ダウンロードとは区別する。
- [ ] GitHub main の変更差分を確認。既存テストと、起動ボタン・launch API・stats API・集計表示の整合を確認。
- [ ] 通常のMASATO-LABデプロイ手順でCloudflare Pagesへ反映（移行済みアプリの準備スクリプト等を省略しない）。
- [ ] 公開ページの購入ボタン、stats API、経営方針の数値と社長報告を確認。実際のクリックが記録されるか確認する場合、テストクリックも実カウントになることに留意。KVの反映遅延・近接書き込みによる概算性も考慮。
- [ ] 修正・デプロイ・実動作確認のうち未実施のものを報告する。架空のカウントで補完しない。

## 再発防止記録

2026-11-30: UNNECESSARY BEING（無用生成）の購入ボタン、launch/stats API、共通JSの集計登録が漏れていたため修正。仮想換算単価は暫定50円。今後は作品追加と集計登録を同時に行う。
