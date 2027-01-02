# AGENTS.md — hiakai.tw 協作守則

本倉庫為 `hiakai.tw` 個人網站（純靜態 HTML / CSS / JS，透過 GitHub Actions 部署至 GitHub Pages）。

## 1. 動手前必須先同步遠端（極重要）

- 本站的 `redirects.json` 會由線上管理頁（`https://hiakai.tw/link-console/`）透過 GitHub API 直接在遠端 `main` 分支提交更新。
- **每次開始修改檔案、新增子網頁目錄或準備 `git push` 之前，務必先執行 `git pull --rebase`（或先 `git fetch` 檢查與 `origin/main` 的差異）**，確保已同步最新的 `redirects.json`。
- **禁止**對 `main` 分支執行 `git push --force`，以免覆蓋線上新增的轉址紀錄。

## 2. 新增子網頁目錄前的防撞名檢查

- 未來在根目錄新增子網頁目錄（例如 `my-project/`）之前，**務必先讀取 `redirects.json`**，確認新目錄名稱（不分大小寫）沒有與任何現有轉址的 `slug` 撞名。
- 若有撞名，須先請使用者決定要更改子目錄名稱或先移除/改名該筆轉址；部署腳本 `scripts/build-site.mjs` 也會在建置時把撞名當作錯誤中止部署，避免靜默覆蓋。

## 3. 部署與打包架構

- GitHub Pages 來源為 **GitHub Actions**（`.github/workflows/deploy.yml`）。
- 建置腳本為 `node scripts/build-site.mjs`（零外部套件相依），會將網站靜態檔案複製到 `dist/`，依 `redirects.json` 自動生成各 `<slug>/index.html`，並自動掃描根目錄所有含 `index.html` 的子目錄與 `redirects.json` 寫入 `dist/link.html`（個人快速索引頁）。
- `AGENTS.md`、`README.md`、`redirects.json`、`scripts/`、`.github/`、`dist/` 不會被發佈到公開網站上。
- 修改建置流程或 `redirects.json` 後，可在本機執行 `node scripts/build-site.mjs` 驗證打包與防撞名檢查是否通過。

## 4. 安全性與 Git 綁定

- **嚴禁**將任何 GitHub Personal Access Token（PAT）或私密金鑰寫入倉庫程式碼（`link-console/` 的 Token 僅存於使用者瀏覽器 `localStorage`）。
- 本機 Git remote 綁定教育帳號 `LucentNox`（`git@github-tmail:LucentNox/hiakai.git`）。
