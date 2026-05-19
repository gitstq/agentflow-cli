/**
 * AgentFlow CLI - validate 命令
 * 验证工作流文件
 */

import { Command } from 'commander';
import * as fs from 'fs-extra';
import chalk from 'chalk';
import ora from 'ora';
import { Logger } from '../utils/logger';
import { WorkflowParser } from '../utils/workflow-parser';

const logger = new Logger('ValidateCommand');

/**
 * 注册validate命令
 */
export function registerValidateCommand(program: Command): void {
  program
    .command('validate <workflow>')
    .description('验证工作流文件')
    .option('-s, --strict', '严格模式')
    .action(async (workflowPath, options) => {
      try {
        await validateWorkflow(workflowPath, options);
      } catch (error) {
        logger.error('验证失败', error);
        process.exit(1);
      }
    });
}

/**
 * 验证工作流
 */
async function validateWorkflow(
  workflowPath: string,
  options: { strict?: boolean }
): Promise<void> {
  // 检查文件是否存在
  if (!(await fs.pathExists(workflowPath))) {
    throw new Error(`工作流文件不存在: ${workflowPath}`);
  }

  const spinner = ora('验证工作流...').start();

  try {
    // 解析工作流
    const parser = new WorkflowParser();
    const workflow = await parser.parseFromFile(workflowPath);
    spinner.succeed('工作流解析成功');

    // 验证工作流
    const validation = parser.validate(workflow);

    console.log(chalk.cyan('\n验证结果:'));
    console.log(chalk.gray('─'.repeat(50)));

    if (validation.valid) {
      console.log(chalk.green('✅ 工作流有效'));
    } else {
      console.log(chalk.red('❌ 工作流无效'));
    }

    // 显示工作流信息
    console.log(chalk.cyan('\n工作流信息:'));
    console.log(`  名称: ${workflow.name}`);
    console.log(`  版本: ${workflow.version}`);
    console.log(`  描述: ${workflow.description || '无'}`);
    console.log(`  作者: ${workflow.author || '无'}`);
    console.log(`  步骤数: ${workflow.steps.length}`);
    console.log(`  入口点: ${workflow.entryPoint}`);

    // 显示变量
    if (workflow.variables && Object.keys(workflow.variables).length > 0) {
      console.log(chalk.cyan('\n变量定义:'));
      for (const [name, def] of Object.entries(workflow.variables)) {
        const required = def.required ? chalk.red('(必需)') : chalk.gray('(可选)');
        console.log(`  ${name}: ${def.type} ${required}`);
        if (def.description) {
          console.log(`    ${chalk.gray(def.description)}`);
        }
        if (def.default !== undefined) {
          console.log(`    默认值: ${chalk.yellow(JSON.stringify(def.default))}`);
        }
      }
    }

    // 显示步骤
    console.log(chalk.cyan('\n步骤列表:'));
    for (const step of workflow.steps) {
      const icon = getStepIcon(step.type);
      console.log(`  ${icon} ${step.id} (${step.type})`);
      if (step.description) {
        console.log(`    ${chalk.gray(step.description)}`);
      }
    }

    // 显示错误和警告
    if (validation.errors.length > 0) {
      console.log(chalk.red('\n错误:'));
      validation.errors.forEach((error) => {
        console.log(chalk.red(`  ❌ ${error}`));
      });
    }

    if (options.strict && validation.errors.length > 0) {
      process.exit(1);
    }
  } catch (error) {
    spinner.fail('验证失败');
    throw error;
  }
}

/**
 * 获取步骤图标
 */
function getStepIcon(type: string): string {
  const icons: Record<string, string> = {
    llm: '🤖',
    tool: '🔧',
    condition: '🔀',
    loop: '🔄',
    parallel: '⚡',
    human: '👤',
  };
  return icons[type] || '📄';
}
