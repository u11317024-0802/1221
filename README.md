# 太陽系探險隊｜Gemini AI + Google Apps Script 版

這是可部署到 GitHub Pages 的 3D 八大行星學習遊戲，AI 後端使用 Google Apps Script (GAS)，Gemini API 金鑰保存在 GAS 指令碼屬性，不放進 GitHub 前端。

## 先做：更新 GAS 後端

你已經建立 GAS 專案並填好 `GEMINI_API_KEY`，請：

1. 打開原本的 Google Apps Script 專案。
2. 把本資料夾 `gas/Code.gs` 的完整內容，貼到 GAS 的 `Code.gs`，取代舊測試程式。
3. 確認「專案設定 > 指令碼屬性」仍有 `GEMINI_API_KEY`。
4. 點「部署 > 管理部署作業」。
5. 點現有網頁應用程式旁的鉛筆圖示，版本選「新增版本」，再按「部署」。
6. 複製網頁應用程式網址，確認結尾是 `/exec`。如果部署網址沒變，仍可沿用；若出現新網址，就使用新網址。

網頁應用程式部署建議：
- 執行身分：我
- 存取權：所有人

> 因為此端點允許匿名訪客呼叫，任何知道網址的人都可能消耗你的 Gemini 額度。請在 Google AI Studio / Google Cloud 設定可用的配額或預算提醒，並留意使用量。不要把 API 金鑰貼給任何人。

## 再做：把 GAS 網址填入遊戲

打開 `src/main.js`，在檔案最上方找到：

```js
const GAS_URL = '請在這裡貼上你的_GAS網頁應用程式_exec網址';
```

把引號裡的文字替換成你的 GAS `/exec` 網址，例如：

```js
const GAS_URL = 'https://script.google.com/macros/s/你的部署識別碼/exec';
```

只貼網址，不要貼 API 金鑰。

## 上傳 GitHub Pages

1. 將整個資料夾內容上傳到 GitHub Repository 的 `main` 分支。
2. 確認 `.github/workflows/deploy.yml` 也有上傳（GitHub 有時會隱藏 `.github` 資料夾）。
3. Repository > Settings > Pages。
4. Build and deployment 的 Source 選擇 **GitHub Actions**。
5. 到 Actions 頁面等候部署完成，網站網址會顯示在 Pages 設定頁。

## 本機預覽（可選）

需要 Node.js 22 或更新的 LTS 版本：

```bash
npm install
npm run dev
```

正式建置：

```bash
npm run build
```

## 功能

- Three.js 互動式 3D 太陽系、八大行星、軌道和星空。
- 點選行星閱讀適齡繁體中文知識。
- 每顆行星 3 道內建小測驗，答對累積星星。
- 小星導遊透過 GAS 呼叫 Gemini 回答問題。
- GAS 後端另提供 `action=quiz` 的 AI 題目生成端點，方便後續接入關卡。

## AI 題目生成端點

目前遊戲先使用內建題目，確保沒有 AI 連線時仍可遊玩。GAS 已提供 JSONP `action=quiz&planet=火星` 端點；下一版可把 AI 題目接入關卡。此版已整合 AI 導遊對話。

## 安全提醒

- 不要將 Gemini API Key 寫進 `src/main.js`、`.env` 或 GitHub repository。
- API Key 只放在 GAS 的 Script Properties：`GEMINI_API_KEY`。
- JSONP 是為了讓靜態 GitHub Pages 可簡單讀取 GAS 回應；請勿用它傳送機密資料。此遊戲只傳送孩子輸入的問題和目前星球名稱。
- 公開網站仍可能被濫用。上線前應設定 Gemini API 配額、監控使用量，必要時再加上驗證碼或更嚴格的存取限制。
