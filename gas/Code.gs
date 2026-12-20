/**
 * 太陽系探險隊 Gemini 後端
 * 將本檔全部內容貼到 Google Apps Script 的 Code.gs。
 * API 金鑰請放在「專案設定 > 指令碼屬性」：
 * GEMINI_API_KEY = 你的 Gemini API 金鑰
 */
const GEMINI_MODEL = 'gemini-3.8-flash';

function doGet(e) {
  const params = (e && e.parameter) || {};
  const callback = String(params.callback || '');
  const action = String(params.action || 'health');
  let result;

  try {
    if (action === 'health') {
      result = { ok: true, message: 'Solar Explorer AI backend is running.' };
    } else if (action === 'chat') {
      const question = String(params.question || '').trim().slice(0, 300);
      const planet = String(params.planet || '太陽系').slice(0, 20);
      if (!question) throw new Error('請先輸入問題。');
      result = { ok: true, answer: askGemini_(
        '你是「太陽系探險隊」裡親切、有耐心的小星導遊。對象是台灣國小三、四年級學生。請使用繁體中文、簡單短句、友善鼓勵的語氣回答。回答以天文科學事實為主，通常控制在 100 至 180 個中文字。不要編造資料；不確定時要坦白說明。若問題偏離太陽系或天文，可簡短提醒並引導回太空主題。孩子目前正在探索：' + planet + '。孩子的問題：' + question
      ) };
    } else if (action === 'quiz') {
      const planet = String(params.planet || '').slice(0, 20);
      if (!planet) throw new Error('缺少行星名稱。');
      const raw = askGemini_(
        '你是國小三、四年級天文教材出題老師。請針對「' + planet + '」產生 3 道繁體中文單選題，難度適合國小三、四年級。只輸出合法 JSON，不要 Markdown，不要程式碼區塊。格式必須是：{"questions":[{"q":"題目","a":["選項A","選項B","選項C"],"c":0,"why":"簡短解釋"}]}。c 是正確答案索引，只能是 0、1、2。內容要正確、不要重複。'
      );
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed.questions || parsed.questions.length !== 3) throw new Error('AI 題目格式不正確，請再試一次。');
      result = { ok: true, questions: parsed.questions };
    } else {
      throw new Error('不支援的操作。');
    }
  } catch (err) {
    result = { ok: false, error: String(err && err.message ? err.message : err).slice(0, 500) };
  }

  // 使用 JSONP，避免 GitHub Pages 呼叫 Apps Script 時常見的跨網域預檢問題。
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]{0,100}$/.test(callback)) {
    return ContentService
      .createTextOutput(callback + '(' + JSON.stringify(result) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function askGemini_(prompt) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('找不到 GEMINI_API_KEY，請到專案設定 > 指令碼屬性檢查。');

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    GEMINI_MODEL + ':generateContent';

  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 700 }
    }),
    muteHttpExceptions: true
  });

  const status = response.getResponseCode();
  const body = JSON.parse(response.getContentText());
  if (status < 200 || status >= 300) {
    const message = body && body.error && body.error.message
      ? body.error.message : 'Gemini API 呼叫失敗（HTTP ' + status + '）。';
    throw new Error(message);
  }

  const text = body && body.candidates && body.candidates[0] &&
    body.candidates[0].content && body.candidates[0].content.parts
    ? body.candidates[0].content.parts.map(p => p.text || '').join('').trim()
    : '';
  if (!text) throw new Error('Gemini 沒有回傳文字，請稍後再試。');
  return text;
}
