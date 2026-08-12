# MedTracker Pro

> 智慧用藥提醒與服藥順從率分析平台

MedTracker Pro 是一套全端用藥管理與健康數據分析系統，提供個人用藥排程追蹤、每日服藥打卡紀錄、順從率視覺化統計以及醫療報告匯出功能。

![Frontend](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JavaScript-38bdf8?style=for-the-badge)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express%20%7C%20SQLite-22c55e?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

---

## 🛠️ 技術棧 (Tech Stack)

- **前端 (Frontend)**: HTML5, CSS3 (Glassmorphism UI), Vanilla JavaScript (ES6+), Web Speech API
- **後端 (Backend)**: Node.js, Express.js, JWT Authentication, bcryptjs
- **資料庫 (Database)**: SQLite (`sqlite3`)

---

## ✨ 功能特點 (Features)

- **帳號驗證與安全控管**：支援 JWT Token 身份驗證與密碼雜湊加密 (bcryptjs)。
- **今日用藥排程與打卡**：展示每日需服用的藥品與提醒時間，支援一鍵服藥打卡與跳過狀態更新。
- **藥品庫管理**：可新增與管理藥品名稱、單次用量、劑量單位、提醒時間及備註事項。
- **服藥順從率分析**：即時計算與統計服藥順從率、準時服藥次數、跳過與遺漏數據。
- **語音朗讀提醒**：整合瀏覽器 Web Speech API 進行用藥名稱與劑量語音提醒。
- **數據匯出**：支援匯出標準 CSV 格式之歷史服藥紀錄報告。

---

## 📂 專案目錄結構 (Project Structure)

```
MedTracker/
├── index.html        # 前端主頁面 HTML
├── style.css         # 樣式檔 (深色玻璃擬態 UI)
├── api.js            # 前端 API 請求與驗證封裝
├── app.js            # 前端應用程式核心邏輯
├── start.bat         # Windows 啟動腳本
├── package.json      # 前端專案設定檔
├── server/           # 後端伺服器與資料庫
│   ├── server.js     # Express API 伺服器主入口
│   ├── initDb.js     # SQLite 資料庫初始化腳本
│   ├── db.js         # SQLite 資料庫連線模組
│   ├── middleware/   # JWT 身份驗證中間件
│   └── routes/       # API 路由設定 (auth, medications, analytics, reports)
└── README.md         # 專案說明文件
```

---

## 🚀 快速開始 (Getting Started)

### 先決條件 (Prerequisites)
- [Node.js](https://nodejs.org/) (v16 或以上版本)

### 啟動步驟

#### 方式一：使用腳本啟動 (Windows)
雙擊執行專案根目錄下的 [start.bat](file:///d:/VSCode/MedTracker/start.bat)。

#### 方式二：手動啟動
1. 安裝後端依賴套件：
   ```bash
   cd server
   npm install
   ```

2. (選擇性) 初始化資料庫：
   ```bash
   node initDb.js
   ```

3. 啟動後端伺服器 (Port 5000)：
   ```bash
   node server.js
   ```

4. 開啟前端：
   回到專案根目錄，使用瀏覽器直接開啟 [index.html](file:///d:/VSCode/MedTracker/index.html) 即可。

---

## 📄 授權條款 (License)

本專案基於 [MIT License](LICENSE) 開源。
