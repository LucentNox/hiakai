# hiakai.tw

`hiakai.tw` 的個人網站倉庫（純靜態 HTML / CSS / JS，透過 GitHub Actions 部署至 GitHub Pages）。

## 自訂轉址服務

- **轉址資料來源**：根目錄 `redirects.json`（不會發佈到公開網站）。
- **線上管理頁**：`https://hiakai.tw/link-console/`（僅限本人使用，具進入密碼保護與本機瀏覽器 Token 驗證）。
- **部署與自動生成**：每次 `main` 更新時，`.github/workflows/deploy.yml` 會在 GitHub 雲端執行 `node scripts/build-site.mjs`，將現有網站與各 `<slug>/index.html`（HTTP 200）打包至 `dist/` 並發佈上線。
- **雙重防撞名**：
  1. 線上管理表單即時讀取根目錄既有子目錄／檔案清單，撞名立即提示「此名稱不可用」。
  2. GitHub Actions 建置時再次檢查，若 `redirects.json` 與既有子目錄衝突會中止部署，不會覆蓋子網頁。

### 首次啟用步驟（一次性）

1. 在 GitHub 倉庫 `LucentNox/hiakai` → **Settings → Pages → Build and deployment → Source**，將來源切換為 **GitHub Actions**。
2. 到 GitHub 建立一組 **Fine-grained Personal Access Token**：
   - **Repository access**：`Only select repositories` → 選擇 `LucentNox/hiakai`
   - **Repository permissions**：
     - `Contents`：`Read and write`（必填）
     - `Actions`：`Read-only`（選填，用於在管理頁顯示「部署中 / 已上線 ✓」）
3. 打開 `https://hiakai.tw/link-console/`，輸入管理密碼並貼上 Token 即可開始新增轉址。

### 本機開發提醒

因為線上管理頁會直接更新遠端的 `redirects.json`，在本機新增子網頁前建議先執行：

```powershell
git pull --rebase
```

若忘記先 pull，Git 會在 push 時拒絕推送（不會覆蓋線上轉址），補執行 `git pull --rebase` 再 `git push` 即可安全合併。

## 本機 Git SSH 綁定

本機使用多帳號 SSH 分流（`~/.ssh/config`），此倉庫綁定至教育帳號 `LucentNox`（主機別名 `github-tmail`）：

- Remote：`git@github-tmail:LucentNox/hiakai.git`
- Local author：`LucentNox <291456781+LucentNox@users.noreply.github.com>`

## DNS 設定（TWNIC → GitHub Pages）

- `A`（主機 `@` 或留空）：
  - `185.199.108.153`
  - `185.199.109.153`
  - `185.199.110.153`
  - `185.199.111.153`
- `AAAA`（選填，IPv6）：
  - `2606:50c0:8000::153`
  - `2606:50c0:8001::153`
  - `2606:50c0:8002::153`
  - `2606:50c0:8003::153`
- `CNAME`（主機 `www`）：`lucentnox.github.io`
