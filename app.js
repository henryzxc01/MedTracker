// ==========================================
// MedTracker 主應用程式邏輯 (app.js)
// 使用原生 JavaScript DOM 操作，完全無需 React 或 TypeScript
// ==========================================

// 全域狀態 (State)
let currentUser = null;            // 當前登入的使用者資訊 ({ id, username })
let activeTab = 'today';           // 當前選取的分頁 ('today' | 'dashboard' | 'medications')
let medications = [];              // 藥品庫清單
let todayLogs = [];                // 今日打卡紀錄清單
let stats = null;                  // 服藥順從率統計資料
let selectedTimePreset = '08:00';   // 新增藥品時預設選擇的時間

// ==========================================
// 1. 初始化與資料載入
// ==========================================

// 當網頁 HTML 載入完成後執行
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();
  await checkUserSession();
});

/**
 * 檢查本地是否有歷史登入憑證
 */
async function checkUserSession() {
  const token = getAuthToken();
  if (token) {
    try {
      const data = await fetchWithAuth('/auth/me');
      currentUser = data.user;
    } catch (err) {
      console.error('Session 驗證失敗:', err);
      removeAuthToken();
      currentUser = null;
    }
  }
  await refreshData();
  renderApp();
}

/**
 * 從後端 API 重新載入所有最新資料
 */
async function refreshData() {
  if (!currentUser) return;
  try {
    const medsData = await fetchWithAuth('/medications');
    medications = medsData || [];

    const logsData = await fetchWithAuth('/analytics/logs/today');
    todayLogs = logsData || [];

    const statsData = await fetchWithAuth('/analytics/adherence');
    stats = statsData || null;
  } catch (err) {
    console.error('載入資料失敗:', err);
  }
}

// ==========================================
// 2. 畫面渲染函式 (Render Functions)
// ==========================================

/**
 * 根據目前狀態總渲染整頁 UI
 */
function renderApp() {
  renderNavbar();
  renderMainArea();
}

/**
 * 渲染頁首頂欄 (Navbar)
 */
function renderNavbar() {
  const userArea = document.getElementById('navbar-user-area');
  const navTabs = document.getElementById('navbar-tabs');

  if (!currentUser) {
    navTabs.style.display = 'none';
    userArea.innerHTML = `
      <button class="btn btn-primary" onclick="openAuthModal()">
        🔑 登入 / 註冊
      </button>
    `;
  } else {
    navTabs.style.display = 'flex';
    userArea.innerHTML = `
      <div style="display: flex; align-items: center; gap: 12px;">
        <button class="btn btn-outline" onclick="openReportModal()" style="font-size: 0.85rem; padding: 6px 14px;">
          📄 匯出報告
        </button>
        <span style="color: var(--text-muted); font-size: 0.9rem;">
          👤 <strong style="color: var(--text-main);">${currentUser.username}</strong>
        </span>
        <button class="btn btn-outline" onclick="handleLogout()" style="font-size: 0.85rem; padding: 6px 12px; border-color: rgba(255,255,255,0.2); color: var(--text-muted);">
          登出
        </button>
      </div>
    `;
  }

  // 更新 Tab 按鈕高亮狀態
  document.querySelectorAll('.nav-tab').forEach(btn => {
    const tabName = btn.getAttribute('data-tab');
    if (tabName === activeTab) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

/**
 * 渲染主內容區域 (根據未登入或各 Tab 顯示)
 */
function renderMainArea() {
  const welcomeCard = document.getElementById('welcome-card');
  const mainContent = document.getElementById('main-content');

  if (!currentUser) {
    welcomeCard.style.display = 'block';
    mainContent.style.display = 'none';
    return;
  }

  welcomeCard.style.display = 'none';
  mainContent.style.display = 'block';

  // 切換分頁 display
  document.getElementById('tab-today').style.display = activeTab === 'today' ? 'block' : 'none';
  document.getElementById('tab-dashboard').style.display = activeTab === 'dashboard' ? 'block' : 'none';
  document.getElementById('tab-medications').style.display = activeTab === 'medications' ? 'block' : 'none';

  // 渲染當前 active 的 Tab 畫面
  if (activeTab === 'today') renderTodayTimeline();
  if (activeTab === 'dashboard') renderAnalyticsDashboard();
  if (activeTab === 'medications') renderMedicationManager();
}

/**
 * 渲染 Tab 1: 今日服藥打卡清單
 */
function renderTodayTimeline() {
  const container = document.getElementById('tab-today');

  // 對應打卡紀錄 Map (medication_id -> log)
  const logMap = new Map();
  todayLogs.forEach(log => logMap.set(log.medication_id, log));

  const pendingMeds = medications.filter(med => !logMap.has(med.id));
  const completedMeds = medications.filter(med => logMap.has(med.id));

  let pendingHTML = '';
  if (medications.length === 0) {
    pendingHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
        <p style="font-size: 1.1rem; margin-bottom: 8px;">⚠️ 目前沒有服藥提醒</p>
        <p style="font-size: 0.9rem;">請切換至「藥品庫管理」頁面新增藥品與提醒時間。</p>
      </div>
    `;
  } else if (pendingMeds.length === 0) {
    pendingHTML = `
      <div style="text-align: center; padding: 36px 20px; background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.2); border-radius: 16px;">
        <h3 style="color: var(--success); font-size: 1.3rem; margin-bottom: 6px;">太棒了！今日藥品已全數服用完畢 🎉</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem;">保持優良服藥習慣，維護您的健康順從率。</p>
      </div>
    `;
  } else {
    pendingHTML = pendingMeds.map(med => {
      const scheduledTime = (med.schedules && med.schedules.length > 0) ? med.schedules[0].time : '08:00';
      return `
        <div class="glass-card" style="background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(255,255,255,0.08); padding: 18px 22px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 16px;">
          <div>
            <h3 style="font-size: 1.25rem; color: var(--primary-light); margin-bottom: 4px;">💊 ${escapeHtml(med.name)}</h3>
            <p style="font-size: 0.95rem; color: var(--text-main);">單次劑量：<strong>${escapeHtml(med.dosage)} ${escapeHtml(med.unit)}</strong></p>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">⏰ 預定提醒時間：${scheduledTime}</p>
          </div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button class="btn btn-success" onclick="handleLogAction(${med.id}, '${scheduledTime}', 'TAKEN')">
              🟢 一鍵服藥
            </button>
            <button class="btn btn-warning" onclick="handleLogAction(${med.id}, '${scheduledTime}', 'SKIPPED')">
              🟡 跳過
            </button>
            <button class="btn btn-outline" onclick="speakMedication('${escapeJs(med.name)}', '${escapeJs(med.dosage)}', '${escapeJs(med.unit)}')">
              🔊 語音提醒
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  const todayDateStr = getFormattedTodayDate();

  let completedHTML = '';
  if (completedMeds.length > 0) {
    const completedItems = completedMeds.map(med => {
      const log = logMap.get(med.id);
      const isTaken = log && log.status === 'TAKEN';
      const actionTime = log && log.action_time ? formatLocalTime(log.action_time) : '';

      return `
        <div style="background: rgba(30, 41, 59, 0.4); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; opacity: 0.85; margin-bottom: 10px;">
          <div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="text-decoration: line-through; font-size: 1.05rem; color: var(--text-muted); font-weight: 600;">${escapeHtml(med.name)}</span>
              <span style="background: ${isTaken ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)'}; color: ${isTaken ? 'var(--success)' : 'var(--warning)'}; padding: 2px 8px; border-radius: 6px; font-size: 0.8rem; font-weight: 600;">
                ${isTaken ? `🟢 已於 ${actionTime} 服用` : '🟡 已跳過'}
              </span>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">劑量：${escapeHtml(med.dosage)} ${escapeHtml(med.unit)}</p>
          </div>
          <button class="btn btn-outline" style="font-size: 0.8rem; padding: 6px 12px; border: 1px solid rgba(255,255,255,0.2); color: var(--text-muted);" onclick="handleUndoLogAction(${med.id})">
            🔄 復原狀態
          </button>
        </div>
      `;
    }).join('');

    completedHTML = `
      <div class="glass-card" style="background: rgba(15, 23, 42, 0.4); border: 1px solid rgba(34, 197, 94, 0.2); margin-top: 24px;">
        <h3 style="font-size: 1.15rem; color: var(--success); margin-bottom: 16px;">
          🎉 今日已完成用藥 (${completedMeds.length})
        </h3>
        <div>${completedItems}</div>
      </div>
    `;
  }

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 24px;">
      <div class="glass-card">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 style="font-size: 1.4rem;">⏰ 今日待服藥清單</h2>
            <p style="font-size: 0.85rem; color: var(--primary); margin-top: 4px;">📅 ${todayDateStr}</p>
          </div>
          <span style="background: rgba(56, 189, 248, 0.15); color: var(--primary); padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 600;">
            剩餘 ${pendingMeds.length} 項未服
          </span>
        </div>
        ${pendingHTML}
      </div>
      ${completedHTML}
    </div>
  `;
}

/**
 * 渲染 Tab 2: 健康分析順從率 Dashboard
 */
function renderAnalyticsDashboard() {
  const container = document.getElementById('tab-dashboard');

  if (!stats) {
    container.innerHTML = `<div class="glass-card">載入服藥順從率分析數據中...</div>`;
    return;
  }

  const total = stats.totalLogs || 0;
  const taken = stats.takenCount || 0;
  const skipped = stats.skippedCount || 0;
  const missed = stats.missedCount || 0;
  const rate = stats.adherenceRate || 0;

  // 計算百分比條比例
  const takenPct = total > 0 ? ((taken / total) * 100).toFixed(1) : 0;
  const skippedPct = total > 0 ? ((skipped / total) * 100).toFixed(1) : 0;
  const missedPct = total > 0 ? ((missed / total) * 100).toFixed(1) : 0;

  container.innerHTML = `
    <div class="glass-card">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
        <h2 style="font-size: 1.4rem;">📊 服藥順從率分析 Dashboard</h2>
        <button class="btn btn-outline" style="border-color: var(--danger); color: var(--danger); font-size: 0.85rem;" onclick="openConfirmClearModal()">
          🗑️ 清除所有歷史紀錄
        </button>
      </div>

      <div class="grid-two" style="margin-bottom: 24px;">
        <div class="glass-card" style="background: rgba(15, 23, 42, 0.4); text-align: center;">
          <h3 style="font-size: 2.8rem; color: var(--primary); font-weight: 700; margin-bottom: 4px;">
            ${rate}%
          </h3>
          <p style="color: var(--text-muted);">近 30 天服藥順從率 (Adherence Rate)</p>
        </div>

        <div class="glass-card" style="background: rgba(15, 23, 42, 0.4); display: flex; flex-direction: column; justify-content: center; gap: 12px;">
          <div style="display: flex; justify-content: space-between;">
            <span>🟢 準時服藥次數</span>
            <strong style="color: #22c55e;">${taken} 次 (${takenPct}%)</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>🟡 主動跳過次數</span>
            <strong style="color: #f59e0b;">${skipped} 次 (${skippedPct}%)</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>🔴 遺漏未服次數</span>
            <strong style="color: #ef4444;">${missed} 次 (${missedPct}%)</strong>
          </div>
        </div>
      </div>

      <!-- 視覺化數據條 (Visual Progress Bar) -->
      <div style="background: rgba(15, 23, 42, 0.5); padding: 20px; border-radius: 16px; border: 1px solid var(--card-border);">
        <h3 style="font-size: 1.05rem; color: var(--text-muted); margin-bottom: 12px;">服藥比例視覺化統計數據</h3>
        
        <div style="height: 24px; width: 100%; background: #1e293b; border-radius: 12px; overflow: hidden; display: flex; margin-bottom: 16px;">
          <div style="width: ${takenPct}%; background: #22c55e; height: 100%;" title="準時服藥 ${takenPct}%"></div>
          <div style="width: ${skippedPct}%; background: #f59e0b; height: 100%;" title="主動跳過 ${skippedPct}%"></div>
          <div style="width: ${missedPct}%; background: #ef4444; height: 100%;" title="遺漏未服 ${missedPct}%"></div>
        </div>

        <div style="display: flex; justify-content: space-around; flex-wrap: wrap; gap: 12px; font-size: 0.9rem;">
          <span style="color: #22c55e;">🟢 準時服藥: ${takenPct}%</span>
          <span style="color: #f59e0b;">🟡 主動跳過: ${skippedPct}%</span>
          <span style="color: #ef4444;">🔴 遺漏未服: ${missedPct}%</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * 渲染 Tab 3: 藥品庫管理清單
 */
function renderMedicationManager() {
  const container = document.getElementById('tab-medications');

  let listHTML = '';
  if (medications.length === 0) {
    listHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: var(--text-muted);">
        目前藥品庫為空，請點擊右上方按鈕新增第一筆藥品提醒！
      </div>
    `;
  } else {
    listHTML = medications.map(med => {
      const times = med.schedules ? med.schedules.map(s => s.time).join(', ') : '未設定';
      return `
        <div class="glass-card" style="background: rgba(15, 23, 42, 0.5); border: 1px solid var(--card-border);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <h3 style="font-size: 1.2rem; color: var(--primary);">💊 ${escapeHtml(med.name)}</h3>
              <span style="display: inline-block; background: rgba(56, 189, 248, 0.15); color: var(--primary); padding: 2px 8px; border-radius: 6px; font-size: 0.85rem; margin-top: 6px;">
                單次劑量：${escapeHtml(med.dosage)} ${escapeHtml(med.unit)}
              </span>
            </div>
            <button onclick="handleDeleteMedication(${med.id})" style="background: none; border: none; color: var(--danger); cursor: pointer; opacity: 0.8; font-size: 1.1rem;" title="刪除藥品">
              🗑️
            </button>
          </div>
          ${med.notes ? `<p style="margin-top: 12px; font-size: 0.85rem; color: var(--text-muted);">備註：${escapeHtml(med.notes)}</p>` : ''}
          <div style="margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 0.85rem; color: var(--text-muted);">
            ⏰ 提醒時間：${times}
          </div>
        </div>
      `;
    }).join('');
  }

  container.innerHTML = `
    <div class="glass-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px;">
        <div>
          <h2 style="font-size: 1.4rem;">💊 藥品庫與服藥排程管理</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 4px;">維護您的日常用藥清單與每日提醒時間點</p>
        </div>
        <button class="btn btn-primary" onclick="openAddMedModal()">
          ➕ 新增藥品提醒
        </button>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px;">
        ${listHTML}
      </div>
    </div>
  `;
}

// ==========================================
// 3. 事件處理與 API 動作 (Handlers)
// ==========================================

/**
 * 註冊全域事件監聽器
 */
function setupEventListeners() {
  // 分頁切換
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      activeTab = e.target.getAttribute('data-tab');
      renderApp();
    });
  });

  // 登入 / 註冊 Modal 切換與提交
  document.getElementById('auth-form').addEventListener('submit', handleAuthSubmit);
  
  // 新增藥品 Modal 提交
  document.getElementById('add-med-form').addEventListener('submit', handleAddMedSubmit);
}

/**
 * 切換登入 / 註冊 模式
 */
function toggleAuthMode(isLoginMode) {
  const modalTitle = document.getElementById('auth-modal-title');
  const submitBtn = document.getElementById('auth-submit-btn');
  const toggleBtn = document.getElementById('auth-toggle-btn');
  const form = document.getElementById('auth-form');

  form.setAttribute('data-mode', isLoginMode ? 'login' : 'register');
  modalTitle.innerText = isLoginMode ? '🔑 會員登入' : '📝 帳號註冊';
  submitBtn.innerText = isLoginMode ? '登入系統' : '完成註冊並登入';
  toggleBtn.innerText = isLoginMode ? '還沒有帳號？點此免費註冊' : '已有帳號？點此登入';
}

/**
 * 處理登入或註冊表單送出
 */
async function handleAuthSubmit(e) {
  e.preventDefault();
  const errorBox = document.getElementById('auth-error-box');
  errorBox.style.display = 'none';

  const mode = e.target.getAttribute('data-mode') || 'login';
  const username = document.getElementById('auth-username').value;
  const password = document.getElementById('auth-password').value;

  try {
    const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
    const data = await fetchWithAuth(endpoint, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    setAuthToken(data.token);
    currentUser = data.user;
    closeAuthModal();
    await refreshData();
    renderApp();
  } catch (err) {
    errorBox.innerText = err.message || '驗證失敗，請檢查帳號密碼';
    errorBox.style.display = 'block';
  }
}

/**
 * 處理會員登出
 */
function handleLogout() {
  removeAuthToken();
  currentUser = null;
  medications = [];
  todayLogs = [];
  stats = null;
  activeTab = 'today';
  renderApp();
}

/**
 * 服藥打卡動作 (TAKEN, SKIPPED, MISSED)
 */
async function handleLogAction(medId, scheduledTime, status) {
  try {
    await fetchWithAuth('/analytics/logs', {
      method: 'POST',
      body: JSON.stringify({ medicationId: medId, scheduledTime, status }),
    });
    await refreshData();
    renderApp();
  } catch (err) {
    alert('打卡紀錄失敗');
  }
}

/**
 * 復原服藥打卡
 */
async function handleUndoLogAction(medId) {
  try {
    await fetchWithAuth(`/analytics/logs/today/${medId}`, { method: 'DELETE' });
    await refreshData();
    renderApp();
  } catch (err) {
    alert('復原打卡紀錄失敗');
  }
}

/**
 * 刪除藥品
 */
async function handleDeleteMedication(id) {
  if (!confirm('確定要刪除此藥品 Reminder 嗎？')) return;
  try {
    await fetchWithAuth(`/medications/${id}`, { method: 'DELETE' });
    await refreshData();
    renderApp();
  } catch (err) {
    alert('刪除藥品失敗');
  }
}

/**
 * 處理新增藥品表單送出
 */
async function handleAddMedSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('med-name').value;
  const dosage = document.getElementById('med-dosage').value;
  const unit = document.getElementById('med-unit').value;
  const notes = document.getElementById('med-notes').value;
  const time = document.getElementById('med-time').value;

  if (!name.trim()) return;

  try {
    await fetchWithAuth('/medications', {
      method: 'POST',
      body: JSON.stringify({ name, dosage, unit, notes, times: [time] }),
    });
    closeAddMedModal();
    await refreshData();
    renderApp();
  } catch (err) {
    alert('新增藥品失敗');
  }
}

/**
 * 清除所有歷史紀錄
 */
async function handleConfirmClearLogs() {
  try {
    await fetchWithAuth('/analytics/logs', { method: 'DELETE' });
    closeConfirmClearModal();
    await refreshData();
    renderApp();
  } catch (err) {
    alert('清空紀錄失敗');
  }
}

/**
 * TTS 語音朗讀提醒 (呼叫瀏覽器原生語音合成)
 */
function speakMedication(name, dosage, unit) {
  if ('speechSynthesis' in window) {
    const text = `吃藥時間到囉！請服用 ${name}，劑量 ${dosage} ${unit}。`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-TW';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  } else {
    alert('您的瀏覽器不支援語音合成功能');
  }
}

/**
 * 匯出 CSV 回診報告
 */
async function exportCSVReport() {
  try {
    const token = getAuthToken();
    const response = await fetch('http://localhost:5000/api/reports/export-csv', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medication_adherence_report.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    closeReportModal();
  } catch (err) {
    alert('匯出 CSV 報告失敗');
  }
}

// ==========================================
// 4. Modals 顯示與隱藏
// ==========================================
function openAuthModal() {
  document.getElementById('auth-modal').classList.remove('hidden');
}
function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}
function openAddMedModal() {
  document.getElementById('add-med-modal').classList.remove('hidden');
}
function closeAddMedModal() {
  document.getElementById('add-med-modal').classList.add('hidden');
}
function openReportModal() {
  document.getElementById('report-modal').classList.remove('hidden');
}
function closeReportModal() {
  document.getElementById('report-modal').classList.add('hidden');
}
function openConfirmClearModal() {
  document.getElementById('confirm-clear-modal').classList.remove('hidden');
}
function closeConfirmClearModal() {
  document.getElementById('confirm-clear-modal').classList.add('hidden');
}

// ==========================================
// 輔助工具函式 (Helper Utilities)
// ==========================================
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeJs(str) {
  return String(str || '').replace(/'/g, "\\'");
}

/**
 * 格式化目前在地日期標題 (例如：2026年8月7日 星期五)
 */
function getFormattedTodayDate() {
  const now = new Date();
  return now.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
}

/**
 * 安全解析與轉譯打卡時間戳記為在地時間 (例如：15:38)
 */
function formatLocalTime(timeStr) {
  if (!timeStr) return '';
  let isoStr = String(timeStr);
  if (!isoStr.endsWith('Z') && !isoStr.includes('+')) {
    isoStr = isoStr.replace(' ', 'T') + 'Z';
  }
  const date = new Date(isoStr);
  return date.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
}
