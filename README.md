# GBELearning — 遊戲式學習冒險島

專為臺灣國小單一班級（25 人以內）設計的「**養成 × 回合制戰鬥**」遊戲式學習平台，涵蓋**國語、數學、社會**三大領域挑戰，採嚴格模組化程式架構，並以 **Google 試算表 + Google Apps Script** 自動儲存與載入學生進度。

## 技術棧
- **前端介面**：React 19 + TypeScript + Vite + Tailwind CSS
- **2D 遊戲引擎**：Phaser 3（回合制戰鬥、個人小島網格編輯器）
- **角色美術**：2D 可愛向量 SVG 紙娃娃系統
- **雲端資料庫**：Google 試算表 + Google Apps Script（含本機緩衝＋斷線自動補傳＋`LockService` 防覆寫）

## 嚴格模組化目錄結構
```text
├── gas/                       # Google Apps Script 後端程式與部署教學
└── src/
    ├── core/                  # 共用核心（event-bus、store、repository、zhuyin）
    ├── data/                  # 靜態設定與範例題庫
    ├── modules/               # 11 個獨立功能模組（僅透過 index.ts 公開介面）
    │   ├── auth-account/      # 學生帳密登入/註冊、老師登入
    │   ├── question-bank/     # 國語/數學/社會題庫引擎、直式注音、錯題本
    │   ├── battle/            # Phaser 3 回合制答題戰鬥
    │   ├── avatar/            # 主角捏臉、服裝搭配改色、裝備與飾品
    │   ├── pet/               # 寵物養成、服裝配件與助戰技能
    │   ├── mount/             # 坐騎收集與加成
    │   ├── island/            # 個人小島家園網格編輯器
    │   ├── economy-shop/      # 商店、金幣/徽章、背包
    │   ├── learning-analytics/# 學習歷程與成就
    │   ├── teacher-admin/     # 老師管理後台
    │   └── sound-vfx/         # 音效與打擊感控制
    └── app/                   # 應用程式殼層
```

## 快速啟動
```bash
npm install
npm run dev
```
- 未設定 `.env` 時會自動啟用**本機測試模式**（示範學生帳號 `s01 / 1234`，老師帳號 `teacher / 1234`）。
- 串接自己的 Google 試算表請參閱 [`gas/SETUP.md`](./gas/SETUP.md)。

## 開發進度
- [x] **Phase 0**：安裝精選 AI Gamedev Skills、建立嚴格模組化架構、完成 `gas/Code.gs` 自動存檔後端與帳密登入雛形
- [ ] **Phase 1**：三大領域題庫引擎 + Phaser 3 回合制戰鬥 + 錯題本 + 老師基礎後台
- [ ] **Phase 2**：主角 SVG 捏臉與服裝/裝備/飾品 + 商店背包 + 寵物養成換裝 + 坐騎系統
- [ ] **Phase 3**：Phaser 2D 個人小島家園編輯器 + GitHub Pages 自動部署
