# 太陽系探險隊 V4｜溫柔系宇宙博物館

以 Vite + Three.js 製作，可部署到 GitHub Pages。AI 功能透過既有 Google Apps Script Web App `/exec` 呼叫 Gemini；API Key 僅存於 GAS 的 Script Properties。

## V4 功能
- 真正的 Three.js 3D 太陽系：太陽、八大行星、土星光環、公轉軌道、程序生成表面紋理、星空、滑鼠拖曳旋轉與滾輪縮放。
- 點擊太陽顯示太陽介紹；點擊行星或收藏卡片開啟獨立學習關卡。
- 八大行星各有適齡介紹、特色、小知識、三題測驗。
- 每答對一題獲得一顆星，每關最多三星；進度儲存在使用者目前的瀏覽器。
- Gemini AI 產生每關三題；若 AI 暫時無法連線，自動使用內建題庫，遊戲仍可進行。
- Gemini AI 小星導遊，使用繁體中文及國小三、四年級程度回答。
- 響應式版面、低飽和色彩與減少動態效果偏好支援。

## 專案結構
```
solar-explorer-v4/
├─ .github/workflows/deploy.yml
├─ gas/Code.gs
├─ src/
│  ├─ main.js
│  ├─ planets.js
│  └─ style.css
├─ index.html
├─ package.json
├─ package-lock.json
├─ vite.config.js
└─ README.md
```

## 重要：既有 GAS 不需重建
目前前端已沿用 V3 Repository 中找到的既有 GAS `/exec` 網址。網址只用來呼叫後端，不包含 API Key。請不要把 Gemini API Key 貼到 `src/main.js`、任何 `.env` 檔案或 GitHub。

若你要更新 GAS 程式，請先確認現有 `GEMINI_API_KEY` Script Properties 仍在，再將 `gas/Code.gs` 貼到原本 Apps Script 的 `Code.gs`，並使用「部署 → 管理部署作業 → 編輯 → 新增版本 → 部署」。既有 Web App URL 若沒有改變，前端不必修改；若 GAS 產生新 `/exec` 網址，只需修改 `src/main.js` 最上方的 `GAS_URL`。

> 注意：此專案沿用既有公開 JSONP Web App。任何知道 `/exec` 網址的人都可能呼叫 AI，請在 Google AI Studio / Cloud 留意 API 配額與用量；不要公開 API Key。

## Windows 本機預覽
1. 安裝 Node.js 22 LTS（若電腦已安裝可略過）。
2. 將 ZIP 解壓縮到容易找到的位置。
3. 在資料夾空白處按住 Shift 並按滑鼠右鍵，選擇「在終端機中開啟」。
4. 輸入 `npm install`，等待安裝完成。
5. 輸入 `npm run dev`，用瀏覽器開啟終端機顯示的本機網址。
6. 結束預覽時，在終端機按 `Ctrl + C`。

## 部署到既有 GitHub Repository
1. 先在 GitHub 將 Repository `u11317024-0802/1221` 下載備份，避免覆蓋舊版後無法還原。
2. 解壓縮本 ZIP。將本專案內的所有檔案與資料夾上傳至 Repository 的 `main` 分支根目錄，包含 `.github` 隱藏資料夾；選擇覆蓋同名檔案。
3. Repository → Settings → Pages，確認 Source 為 **GitHub Actions**。
4. Repository → Actions，等待 `Deploy to GitHub Pages` 工作流程顯示綠色勾勾。
5. 開啟 `https://u11317024-0802.github.io/1221/`，按 Ctrl + F5 強制重新整理。

## GAS API 格式
- `?action=health&callback=...`：檢查服務。
- `?action=quiz&planet=火星&callback=...`：回傳三道選擇題。
- `?action=chat&planet=火星&question=...&callback=...`：回傳導遊回答。

## 測試提醒
建置：`npm run build`。測試 3D、行星點擊、太陽資訊、八關題目、三星進度與 AI 功能。AI 服務需由原本 GAS Web App 與 Gemini 配額正常運作才能完成線上呼叫；離線題庫可在 AI 不通時提供備援。
