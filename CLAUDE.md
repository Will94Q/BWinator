# 給 Claude 的工作說明（BookWalker Planner）

- 使用者 Will：繁體中文溝通，**不要出現簡體中文**；沒有程式背景，用白話說明；大改動先討論再動手；推測要標明是推測。
- 規格與決策紀錄在 claude.ai 專案文件「claude/BW計算機_規格與決策紀錄.md」，開工前先讀，完成後更新。
- 網站在 `app/`，純 HTML/CSS/JS。CSP 不允許 inline script：JS 只能放外部檔，操作用 `data-act` 事件委派。
- 每次修改 app 都要把 `app/sw.js` 的 `VERSION` 加一號（例：bw-v1-19 → bw-v1-20），否則使用者手機不會更新快取。
- 交付前跑 `bash tests/run_all.sh`（需要 playwright + chromium）；ui8 在沒網路時的 Google 字型失敗屬正常。新功能要補測試。
- 流程：開分支 → 修改 → 測試 → push → 開 Pull Request（Netlify 會產生預覽網址）→ 使用者在手機確認後才合併到 `main`（`main` 會直接上線）。
- 動態效果參考 motion-design-kit 技能；所有動態要處理 prefers-reduced-motion 與 app 內「動態效果」設定。
- 素材原檔（ChatGPT 素材包、palettes.json、標題包原始檔）在使用者電腦「01. BW計算機」資料夾，不在 repo 裡；需要時請使用者傳。
