// ==========================================
// MedTracker API 溝通模組 (api.js)
// 負責與後端 Express 伺服器進行 HTTP 請求與身份驗證
// ==========================================

// 後端 API 基礎路徑
const API_BASE = 'http://localhost:5000/api';

/**
 * 取得儲存在瀏覽器 LocalStorage 中的登入憑證 (Token)
 */
function getAuthToken() {
  return localStorage.getItem('medtracker_token');
}

/**
 * 將登入憑證 (Token) 儲存至 LocalStorage
 */
function setAuthToken(token) {
  localStorage.setItem('medtracker_token', token);
}

/**
 * 移除 LocalStorage 中的登入憑證 (登出時使用)
 */
function removeAuthToken() {
  localStorage.removeItem('medtracker_token');
}

/**
 * 統一發送 API 請求的通用函式 (帶有 JWT Auth Header)
 * @param {string} endpoint - API 端點路徑 (例如: '/medications')
 * @param {object} options - Fetch 選項 (例如: method, body 等)
 * @returns {Promise<any>} API 回傳的 JSON 資料
 */
async function fetchWithAuth(endpoint, options = {}) {
  const token = getAuthToken();
  
  // 設定預設標頭 (Header)
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // 發送網絡請求
  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  
  // 若回應失敗 (非 20x 狀態碼)
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'API 請求失敗');
  }

  // 解析並回傳 JSON 數據
  return response.json();
}
