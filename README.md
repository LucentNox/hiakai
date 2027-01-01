# hiakai.tw

`hiakai.tw` 的個人網站倉庫（純靜態 HTML / CSS / JS，透過 GitHub Pages 部署）。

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
