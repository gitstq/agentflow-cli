# 🚀 AgentFlow CLI

<p align="center">
  <strong>輕量級AI Agent任務編排工具</strong><br>
  <em>讓AI Agent開發更簡單、更高效</em>
</p>

<p align="center">
  <a href="./README.zh-CN.md">简体中文</a> |
  <a href="./README.zh-TW.md">繁體中文</a> |
  <a href="./README.md">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue.svg" alt="version">
  <img src="https://img.shields.io/badge/license-MIT-green.svg" alt="license">
  <img src="https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg" alt="node">
</p>

---

## 🎉 專案介紹

AgentFlow CLI 是一款專為開發者設計的輕量級AI Agent任務編排工具。它借鑑了 **12-Factor Agents** 的方法論，但更加輕量、易用，特別適合華人開發者使用。

### 靈感來源

本專案靈感來源於 GitHub Trending 上的 [12-factor-agents](https://github.com/humanlayer/12-factor-agents) 專案，但我們進行了**獨立自研開發**，專注於：

- 🎯 **更輕量的架構** - 無需複雜配置，開箱即用
- 🇨🇳 **中文優化** - 內建中文自然語言理解優化
- 🔧 **在地化支援** - 完美支援本地網路環境和常用API
- 📦 **豐富模板** - 提供多種常用工作流模板

### 核心價值

- **簡化開發** - 用YAML定義工作流，無需編寫複雜程式碼
- **靈活擴展** - 支援自訂工具和LLM提供商
- **生產就緒** - 內建錯誤處理、重試機制和日誌系統
- **類型安全** - TypeScript編寫，提供完整類型支援

---

## ✨ 核心特性

### 🤖 多LLM支援
- ✅ OpenAI (GPT-4, GPT-3.5)
- ✅ Anthropic (Claude系列)
- ✅ Ollama (本地模型)
- ✅ 自訂API端點

### 🛠️ 豐富工具集
- **HTTP工具** - GET/POST請求
- **檔案工具** - 讀寫、檢查檔案
- **資料工具** - JSON解析、文字處理
- **系統工具** - 環境變數、日期時間

### 🔄 靈活控制流
- **順序執行** - 步驟按順序執行
- **條件分支** - 根據條件選擇分支
- **迴圈處理** - 遍歷陣列資料
- **並行執行** - 同時執行多個分支

### 📝 模板引擎
- 變數替換 `{{vars.name}}`
- 步驟結果引用 `{{steps.step1.output}}`
- HTML自動轉義
- 表達式求值

---

## 🚀 快速開始

### 環境要求

- **Node.js** >= 16.0.0
- **npm** 或 **yarn**

### 安裝

```bash
# 全域安裝
npm install -g agentflow-cli

# 或使用 npx
npx agentflow-cli <command>
```

### 建立第一個專案

```bash
# 初始化專案
agentflow init my-project
cd my-project

# 配置環境變數
cp .env.example .env
# 編輯 .env 檔案，填入你的API金鑰

# 執行工作流
agentflow run workflow.yaml
```

### 範例工作流

```yaml
name: hello-world
version: "1.0.0"
description: 我的第一個工作流

variables:
  name:
    type: string
    required: true
    default: "World"

entryPoint: greet

steps:
  - id: greet
    name: 問候
    type: llm
    config:
      provider: openai
      model: gpt-4o-mini
      prompt: "你好，{{vars.name}}！請用一句話介紹自己。"
      temperature: 0.7
    next: save

  - id: save
    name: 儲存結果
    type: tool
    config:
      tool: file_write
      parameters:
        path: "outputs/result.txt"
        content: "{{steps.greet.output.content}}"
```

---

## 📖 詳細使用指南

### 命令列表

| 命令 | 描述 | 範例 |
|------|------|------|
| `init` | 初始化新專案 | `agentflow init my-project` |
| `run` | 執行工作流 | `agentflow run workflow.yaml` |
| `validate` | 驗證工作流 | `agentflow validate workflow.yaml` |

### 執行命令選項

```bash
agentflow run <workflow> [options]

Options:
  -v, --var <vars...>   設定變數 (key=value)
  -f, --file <file>     從檔案載入變數
  -d, --dry-run         乾執行，不實際執行
  -o, --output <dir>    輸出目錄 (預設: outputs)
```

### 變數傳遞

```bash
# 命令列傳遞變數
agentflow run workflow.yaml -v name=AgentFlow -v count=42

# 從檔案載入變數
agentflow run workflow.yaml -f vars.json
```

### 工作流模板

```bash
# 使用模板初始化
agentflow init my-project --template llm-chain

可用模板:
- basic          基礎工作流
- llm-chain      LLM對話鏈
- data-pipeline  資料處理管道
- conditional    條件分支
```

---

## 💡 設計思路與迭代規劃

### 設計理念

1. **簡單優先** - 降低AI Agent開發門檻
2. **宣告式配置** - YAML定義，無需程式設計
3. **可擴展性** - 外掛化架構，易於擴展
4. **類型安全** - TypeScript提供完整類型支援

### 技術選型

- **TypeScript** - 類型安全，開發體驗好
- **Node.js** - 生態豐富，跨平台支援
- **Commander.js** - CLI框架
- **Jest** - 測試框架

### 後續迭代計劃

- [ ] 視覺化工作流編輯器
- [ ] 更多內建工具（資料庫、訊息佇列等）
- [ ] 工作流除錯器
- [ ] 效能監控和最佳化
- [ ] 社群模板市場

---

## 📦 打包與部署

### 本地開發

```bash
# 克隆倉庫
git clone https://github.com/gitstq/agentflow-cli.git
cd agentflow-cli

# 安裝依賴
npm install

# 建置
npm run build

# 執行測試
npm test

# 本地執行
npm run dev -- <command>
```

### 發布到npm

```bash
# 登入npm
npm login

# 發布
npm publish
```

---

## 🤝 貢獻指南

我們歡迎所有形式的貢獻！

### 提交Issue

- 使用清晰的標題描述問題
- 提供復現步驟
- 附上相關日誌和錯誤資訊

### 提交PR

1. Fork 本倉庫
2. 建立特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 建立 Pull Request

### 程式碼規範

- 使用 TypeScript
- 遵循 ESLint 規則
- 編寫單元測試
- 提交資訊遵循 [Conventional Commits](https://conventionalcommits.org/)

---

## 📄 開源協議

本專案基於 [MIT License](LICENSE) 開源。

---

<p align="center">
  Made with ❤️ by AgentFlow Team
</p>
