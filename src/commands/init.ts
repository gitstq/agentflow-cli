/**
 * AgentFlow CLI - init 命令
 * 初始化新项目或工作流
 */

import { Command } from 'commander';
import * as fs from 'fs-extra';
import * as path from 'path';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { Logger } from '../utils/logger';
import { WorkflowParser } from '../utils/workflow-parser';

const logger = new Logger('InitCommand');

/**
 * 注册init命令
 */
export function registerInitCommand(program: Command): void {
  program
    .command('init')
    .description('初始化新的AgentFlow项目')
    .option('-n, --name <name>', '项目名称')
    .option('-t, --template <template>', '使用模板', 'basic')
    .option('-f, --force', '强制覆盖已存在的目录')
    .action(async (options) => {
      try {
        await runInit(options);
      } catch (error) {
        logger.error('初始化失败', error);
        process.exit(1);
      }
    });
}

/**
 * 执行初始化
 */
async function runInit(options: {
  name?: string;
  template: string;
  force?: boolean;
}): Promise<void> {
  // 交互式获取项目信息
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: '项目名称:',
      default: options.name || path.basename(process.cwd()),
      when: !options.name,
    },
    {
      type: 'list',
      name: 'template',
      message: '选择模板:',
      choices: [
        { name: '基础工作流 (basic)', value: 'basic' },
        { name: 'LLM对话链 (llm-chain)', value: 'llm-chain' },
        { name: '数据处理管道 (data-pipeline)', value: 'data-pipeline' },
        { name: '条件分支 (conditional)', value: 'conditional' },
      ],
      default: options.template,
    },
    {
      type: 'input',
      name: 'description',
      message: '项目描述:',
      default: 'AgentFlow 工作流项目',
    },
    {
      type: 'input',
      name: 'author',
      message: '作者:',
      default: '',
    },
  ]);

  const projectName = options.name || answers.name;
  const projectDir = path.resolve(projectName);

  // 检查目录是否存在
  if (await fs.pathExists(projectDir)) {
    if (!options.force) {
      const { overwrite } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'overwrite',
          message: `目录 ${projectName} 已存在，是否覆盖?`,
          default: false,
        },
      ]);

      if (!overwrite) {
        logger.info('已取消初始化');
        return;
      }
    }
  } else {
    await fs.ensureDir(projectDir);
  }

  logger.info(`创建项目: ${projectName}`);

  // 创建项目结构
  await createProjectStructure(projectDir, {
    name: projectName,
    template: answers.template || options.template,
    description: answers.description,
    author: answers.author,
  });

  logger.success(`✅ 项目 ${projectName} 创建成功!`);
  console.log(chalk.cyan('\n下一步:'));
  console.log(chalk.white(`  cd ${projectName}`));
  console.log(chalk.white('  agentflow run workflow.yaml'));
}

/**
 * 创建项目结构
 */
async function createProjectStructure(
  projectDir: string,
  config: {
    name: string;
    template: string;
    description: string;
    author: string;
  }
): Promise<void> {
  // 创建目录
  await fs.ensureDir(path.join(projectDir, 'workflows'));
  await fs.ensureDir(path.join(projectDir, 'tools'));
  await fs.ensureDir(path.join(projectDir, 'outputs'));

  // 创建工作流文件
  const workflowContent = getTemplateWorkflow(config.template, config);
  await fs.writeFile(
    path.join(projectDir, 'workflow.yaml'),
    workflowContent
  );

  // 创建配置文件
  const configContent = `# AgentFlow 配置文件
# 复制为 .env 并填写你的API密钥

# OpenAI API密钥
OPENAI_API_KEY=your_openai_api_key_here

# Anthropic API密钥
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Ollama配置（如果使用本地模型）
OLLAMA_BASE_URL=http://localhost:11434

# 日志级别: debug, info, warn, error
LOG_LEVEL=info
`;
  await fs.writeFile(path.join(projectDir, '.env.example'), configContent);

  // 创建README
  const readmeContent = `# ${config.name}

${config.description}

## 快速开始

1. 安装 AgentFlow CLI:
   \`\`\`bash
   npm install -g agentflow-cli
   \`\`\`

2. 配置环境变量:
   \`\`\`bash
   cp .env.example .env
   # 编辑 .env 文件，填入你的API密钥
   \`\`\`

3. 运行工作流:
   \`\`\`bash
   agentflow run workflow.yaml
   \`\`\`

## 项目结构

- \`workflow.yaml\` - 主工作流定义
- \`workflows/\` - 工作流文件目录
- \`tools/\` - 自定义工具目录
- \`outputs/\` - 输出文件目录

## 文档

- [AgentFlow 文档](https://github.com/yourusername/agentflow-cli#readme)
- [工作流语法](https://github.com/yourusername/agentflow-cli/blob/main/docs/workflow-syntax.md)
`;
  await fs.writeFile(path.join(projectDir, 'README.md'), readmeContent);

  // 创建.gitignore
  const gitignoreContent = `# Dependencies
node_modules/

# Environment variables
.env

# Outputs
outputs/*
!outputs/.gitkeep

# Logs
*.log

# IDE
.vscode/
.idea/
`;
  await fs.writeFile(path.join(projectDir, '.gitignore'), gitignoreContent);

  // 创建.gitkeep
  await fs.writeFile(path.join(projectDir, 'outputs', '.gitkeep'), '');
}

/**
 * 获取模板工作流
 */
function getTemplateWorkflow(
  template: string,
  config: { name: string; description: string; author: string }
): string {
  const templates: Record<string, string> = {
    basic: `name: ${config.name}
version: "1.0.0"
description: ${config.description}
author: ${config.author}

# 输入变量定义
variables:
  input:
    type: string
    required: true
    description: "输入内容"

# 工作流入口点
entryPoint: start

# 工作流步骤
steps:
  - id: start
    name: 开始
    type: llm
    description: 处理输入并生成回复
    config:
      provider: openai
      model: gpt-4o-mini
      prompt: "请处理以下内容: {{vars.input}}"
      temperature: 0.7
    next: end

  - id: end
    name: 结束
    type: tool
    description: 输出结果
    config:
      tool: log_info
      parameters:
        message: "工作流执行完成"
`,

    'llm-chain': `name: ${config.name}
version: "1.0.0"
description: ${config.description}
author: ${config.author}

variables:
  topic:
    type: string
    required: true
    description: "讨论主题"

entryPoint: research

steps:
  - id: research
    name: 研究主题
    type: llm
    config:
      provider: openai
      model: gpt-4o-mini
      systemPrompt: "你是一个研究助手，请提供关于主题的3个关键要点。"
      prompt: "主题: {{vars.topic}}"
      responseFormat: json
    next: analyze

  - id: analyze
    name: 分析要点
    type: llm
    config:
      provider: openai
      model: gpt-4o-mini
      systemPrompt: "你是一个分析专家，请总结研究的要点。"
      prompt: "请分析以下研究结果: {{steps.research.output.content}}"
    next: output

  - id: output
    name: 输出结果
    type: tool
    config:
      tool: file_write
      parameters:
        path: "outputs/result.txt"
        content: "主题: {{vars.topic}}\\n\\n分析结果: {{steps.analyze.output.content}}"
`,

    'data-pipeline': `name: ${config.name}
version: "1.0.0"
description: ${config.description}
author: ${config.author}

variables:
  inputFile:
    type: string
    required: true
    description: "输入文件路径"

entryPoint: read

steps:
  - id: read
    name: 读取数据
    type: tool
    config:
      tool: file_read
      parameters:
        path: "{{vars.inputFile}}"
    next: process

  - id: process
    name: 处理数据
    type: llm
    config:
      provider: openai
      model: gpt-4o-mini
      systemPrompt: "你是一个数据处理专家。"
      prompt: "请分析以下数据并提取关键信息:\\n{{steps.read.output.content}}"
    next: save

  - id: save
    name: 保存结果
    type: tool
    config:
      tool: file_write
      parameters:
        path: "outputs/processed.json"
        content: "{{steps.process.output.content}}"
`,

    conditional: `name: ${config.name}
version: "1.0.0"
description: ${config.description}
author: ${config.author}

variables:
  score:
    type: number
    required: true
    description: "分数"

entryPoint: evaluate

steps:
  - id: evaluate
    name: 评估分数
    type: condition
    config:
      expression: "{{vars.score}}"
      branches:
        - condition: "{{vars.score}} >= 90"
          target: excellent
        - condition: "{{vars.score}} >= 60"
          target: pass
      defaultBranch: fail

  - id: excellent
    name: 优秀
    type: tool
    config:
      tool: log_info
      parameters:
        message: "成绩优秀！"
    next: end

  - id: pass
    name: 及格
    type: tool
    config:
      tool: log_info
      parameters:
        message: "成绩及格"
    next: end

  - id: fail
    name: 不及格
    type: tool
    config:
      tool: log_error
      parameters:
        message: "成绩不及格"
    next: end

  - id: end
    name: 结束
    type: tool
    config:
      tool: log_info
      parameters:
        message: "评估完成"
`,
  };

  return templates[template] || templates.basic;
}
