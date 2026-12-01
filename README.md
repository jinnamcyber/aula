# Aula · 教師白板
白板入口為 [jinnamcyber.github.io/aula](https://jinnamcyber.github.io/aula/)。

## 新增教材
- 在這個儲存庫的 main 分支上傳 HTML 和它使用的圖片、聲音等檔案，例如 `SG3/U8/index.html`。網頁的 `<title>` 是教材卡名稱。GitHub Pages 會在發佈時重新產生 aula-pages.json。
- 原有 17 個入口所屬的公開教材儲存庫也會被檢查。新增另一個公開教材庫時，在 GitHub 的 About → Topics 加入 `aula-material`，啟用 Pages。外部來源支援預設分支根目錄，以及只有 docs/index.html 的 docs 發佈方式。
- 首頁開啟或回到白板分頁時會更新。每個瀏覽器快取十分鐘；GitHub Pages 要先完成部署。公開 API 暫時不可用時會保留上次成功讀取的教材，頁面亦提供重試按鈕。
- 收錄 .html 和 .htm，以路徑中的班級名稱分類，例如 SG3、SG1、SC1、SC2。每個候選網址須能公開開啟並有 HTML 標題。原有專案的舊範本、教師答案、草稿、原始碼及管理頁不作學生教材入口。已收錄的主要教材保存在 catalogue.js。
