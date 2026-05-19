# 🚀 AgentFlow CLI

<p align="center">
  <strong>轻量级AI Agent任务编排工具</strong><br>
  <em>让AI Agent开发更简单、更高效</em>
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

## 🎉 项目介绍

AgentFlow CLI 是一款专为开发者设计的轻量级AI Agent任务编排工具。它借鉴了 **12-Factor Agents** 的方法论，但更加轻量、易用，特别适合中国开发者使用。

### 灵感来源

本项目灵感来源于 GitHub Trending 上的 [12-factor-agents](https://github.com/humanlayer/12-factor-agents) 项目，但我们进行了**独立自研开发**，专注于：

- 🎯 **更轻量的架构** - 无需复杂配置，开箱即用
- 🇨🇳 **中文优化** - 内置中文自然语言理解优化
- 🔧 **本地化支持** - 完美支持国内网络环境和常用API
- 📦 **丰富模板** - 提供多种常用工作流模板

### 核心价值

- **简化开发** - 用YAML定义工作流，无需编写复杂代码
- **灵活扩展** - 支持自定义工具和LLM提供商
- **生产就绪** - 内置错误处理、重试机制和日志系统
- **类型安全** - TypeScript编写，提供完整类型支持

---

## ✨ 核心特性

### 🤖 多LLM支持
- ✅ OpenAI (GPT-4, GPT-3.5)
- ✅ Anthropic (Claude系列)
- ✅ Ollama (本地模型)
- ✅ 自定义API端点

### 🛠️ 丰富工具集
- **HTTP工具** - GET/POST请求
- **文件工具** - 读写、检查文件
- **数据工具** - JSON解析、文本处理
- **系统工具** - 环境变量、日期时间

### 🔄 灵活控制流
- **顺序执行** - 步骤按顺序执行
- **条件分支** - 根据条件选择分支
- **循环处理** - 遍历数组数据
- **并行执行** - 同时执行多个分支

### 📝 模板引擎
- 变量替换 `{{vars.name}}`
- 步骤结果引用 `{{steps.step1.output}}`
- HTML自动转义
- 表达式求值

---

## 🚀 快速开始

### 环境要求

- **Node.js** >= 16.0.0
- **npm** 或 **yarn**

### 安装

```bash
# 全局安装
npm install -g agentflow-cli

# 或使用 npx
npx agentflow-cli <command>
```

### 创建第一个项目

```bash
# 初始化项目
agentflow init my-project
cd my-project

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的API密钥

# 运行工作流
agentflow run workflow.yaml
```

### 示例工作流

```yaml
name: hello-world
version: "1.0.0"
description: 我的第一个工作流

variables:
  name:
    type: string
    required: true
    default: "World"

entryPoint: greet

steps:
  - id: greet
    name: 问候
    type: llm
    config:
      provider: openai
      model: gpt-4o-mini
      prompt: "你好，{{vars.name}}！请用一句话介绍自己。"
      temperature: 0.7
    next: save

  - id: save
    name: 保存结果
    type: tool
    config:
      tool: file_write
      parameters:
        path: "outputs/result.txt"
        content: "{{steps.greet.output.content}}"
```

---

## 📖 详细使用指南

### 命令列表

| 命令 | 描述 | 示例 |
|------|------|------|
| `init` | 初始化新项目 | `agentflow init my-project` |
| `run` | 执行工作流 | `agentflow run workflow.yaml` |
| `validate` | 验证工作流 | `agentflow validate workflow.yaml` |

### 运行命令选项

```bash
agentflow run <workflow> [options]

Options:
  -v, --var <vars...>   设置变量 (key=value)
  -f, --file <file>     从文件加载变量
  -d, --dry-run         干运行，不实际执行
  -o, --output <dir>    输出目录 (默认: outputs)
```

### 变量传递

```bash
# 命令行传递变量
agentflow run workflow.yaml -v name=AgentFlow -v count=42

# 从文件加载变量
agentflow run workflow.yaml -f vars.json
```

### 工作流模板

```bash
# 使用模板初始化
agentflow init my-project --template llm-chain

可用模板:
- basic          基础工作流
- llm-chain      LLM对话链
- data-pipeline  数据处理管道
- conditional    条件分支
```

---

## 💡 设计思路与迭代规划

### 设计理念

1. **简单优先** - 降低AI Agent开发门槛
2. **声明式配置** - YAML定义，无需编程
3. **可扩展性** - 插件化架构，易于扩展
4. **类型安全** - TypeScript提供完整类型支持

### 技术选型

- **TypeScript** - 类型安全，开发体验好
- **Node.js** - 生态丰富，跨平台支持
- **Commander.js** - CLI框架
- **Jest** - 测试框架

### 后续迭代计划

- [ ] 可视化工作流编辑器
- [ ] 更多内置工具（数据库、消息队列等）
- [ ] 工作流调试器
- [ ] 性能监控和优化
- [ ] 社区模板市场

---

## 📦 打包与部署

### 本地开发

```bash
# 克隆仓库
git clone https://github.com/gitstq/agentflow-cli.git
cd agentflow-cli

# 安装依赖
npm install

# 构建
npm run build

# 运行测试
npm test

# 本地运行
npm run dev -- <command>
```

### 发布到npm

```bash
# 登录npm
npm login

# 发布
npm publish
```

---

## 🤝 贡献指南

我们欢迎所有形式的贡献！

### 提交Issue

- 使用清晰的标题描述问题
- 提供复现步骤
- 附上相关日志和错误信息

### 提交PR

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

### 代码规范

- 使用 TypeScript
- 遵循 ESLint 规则
- 编写单元测试
- 提交信息遵循 [Conventional Commits](https://conventionalcommits.org/)

---

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。

---

<p align="center">
  Made with ❤️ by AgentFlow Team
</p>
