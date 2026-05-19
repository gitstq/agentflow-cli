#!/usr/bin/env node

/**
 * AgentFlow CLI - 主入口
 * 轻量级AI Agent任务编排工具
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { registerInitCommand } from './commands/init';
import { registerRunCommand } from './commands/run';
import { registerValidateCommand } from './commands/validate';

// 创建命令行程序
const program = new Command();

// 配置程序信息
program
  .name('agentflow')
  .description('🚀 AgentFlow CLI - 轻量级AI Agent任务编排工具')
  .version('1.0.0', '-v, --version', '显示版本号')
  .usage('<command> [options]')
  .helpOption('-h, --help', '显示帮助信息')
  .configureOutput({
    outputError: (str, write) => write(chalk.red(str)),
  });

// 显示欢迎信息
program.on('--help', () => {
  console.log('');
  console.log(chalk.cyan('示例:'));
  console.log('  $ agentflow init my-project');
  console.log('  $ agentflow run workflow.yaml');
  console.log('  $ agentflow validate workflow.yaml');
  console.log('');
  console.log(chalk.cyan('文档:'));
  console.log('  https://github.com/yourusername/agentflow-cli#readme');
});

// 注册命令
registerInitCommand(program);
registerRunCommand(program);
registerValidateCommand(program);

// 处理未识别的命令
program.on('command:*', (operands) => {
  console.error(chalk.red(`错误: 未知命令 '${operands[0]}'`));
  console.log(chalk.yellow('运行 `agentflow --help` 查看可用命令'));
  process.exit(1);
});

// 如果没有参数，显示帮助
if (process.argv.length === 2) {
  program.help();
}

// 解析命令行参数
program.parse(process.argv);
