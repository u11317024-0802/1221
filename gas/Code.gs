/**
 * 太陽系探險隊 V4 - Google Apps Script 後端
 * 請沿用原本 GAS 專案與現有 /exec 網址。
 * Script Properties 必須保留 GEMINI_API_KEY，切勿放進前端或 GitHub。
 */
const GEMINI_MODEL = 'gemini-3.8-flash';

function doGet(e) {
  const params = (e && e.parameter) || {};
  const callback = String(params.callback || '');
  const action = String(params.action || 'health');
  let result;
  try {
    if (action === 'health') {
      result = { ok: true, message: 'Solar Explorer V4 AI backend is running.' };
    } else if (action === 'chat') {
      const question = String(params.question || '').trim().slice(0, 300);
      const planet = String(params.planet || '太陽系').slice(0, 20);
      if (!question) throw new Error('請先輸入問題。');
      const prompt = '你是「太陽系探險隊」裡親切、有耐心的小星導遊。對象是台灣國小三、四年級學生。請使用繁體中文、簡單短句、友善鼓勵的語氣回答，通常控制在 100 至 180 個中文字。以正確天文科學事實為主，不確定時坦白說明，不要編造。若問題偏離太陽系或天文，簡短提醒並引導回主題。孩子目前正在探索：' + planet + '。孩子的問題：' + question;
      result = { ok: true, answer: askGemini_(prompt) };
    } else if (action === 'quiz') {
      const planet = String(params.planet || '').trim().slice(0, 20);
      if (!planet) throw new Error('缺少行星名稱。');
      const prompt = '你是國小三、四年級天文教材出題老師。請針對「' + planet + '」產生剛好 3 道繁體中文單選題，難度適合國小三、四年級。只輸出合法 JSON，不要 Markdown 或程式碼區塊。格式：{"questions":[{"q":"題目","a":["選項A","選項B","選項C"],"c":0,"why":"簡短解釋"}]}。c 是正確答案索引，只能是 0、1、2。題目不得重複，選項清楚，科學內容正確。';
      const raw = askGemini_(prompt);
      const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed.questions || parsed.questions.length !== 3) throw new Error('AI 題目格式不正確。');
      parsed.questions.forEach((q) => {
        if (!q.q || !Array.isArray(q.a) || q.a.length !== 3 || ![0,1,2].includes(Number(q.c)) || !q.why) throw new Error('AI 題目欄位不完整。');
        q.c = Number(q.c);
      });
      result = { ok: true, questions: parsed.questions };
    } else {
      throw new Error('不支援的操作。');
    }
  } catch (err) {
    result = { ok: false, error: String(err && err.message ? err.message : err).slice(0, 500) };
  }
  // JSONP 避免 GitHub Pages 呼叫 GAS 時遇到跨網域預檢問題。
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]{0,100}$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(result) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function askGemini_(prompt) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('找不到 GEMINI_API_KEY，請到專案設定 > 指令碼屬性檢查。');
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent';
  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 900, temperature: 0.55 } }),
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  let body;
  try { body = JSON.parse(response.getContentText()); } catch (_) { throw new Error('Gemini 回應格式無法讀取。'); }
  if (status < 200 || status >= 300) {
    const message = body && body.error && body.error.message ? body.error.message : 'Gemini API 呼叫失敗（HTTP ' + status + '）。';
    throw new Error(message);
  }
  const text = body && body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts
    ? body.candidates[0].content.parts.map(p => p.text || '').join('').trim() : '';
  if (!text) throw new Error('Gemini 沒有回傳文字，請稍後再試。');
  return text;
}
