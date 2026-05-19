/**
 * AgentFlow CLI - run 命令
 * 执行工作流文件
 */

import { Command } from 'commander';
import * as fs from 'fs-extra';
import * as path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { Logger } from '../utils/logger';
import { WorkflowParser } from '../utils/workflow-parser';
import { WorkflowEngine } from '../core/workflow-engine';

const logger = new Logger('RunCommand');

/**
 * 注册run命令
 */
export function registerRunCommand(program: Command): void {
  program
    .command('run <workflow>')
    .description('执行工作流文件')
    .option('-v, --var <vars...>', '设置变量 (key=value)')
    .option('-f, --file <file>', '从文件加载变量')
    .option('-d, --dry-run', '干运行，不实际执行')
    .option('-o, --output <dir>', '输出目录', 'outputs')
    .action(async (workflowPath, options) => {
      try {
        await runWorkflow(workflowPath, options);
      } catch (error) {
        logger.error('执行失败', error);
        process.exit(1);
      }
    });
}

/**
 * 执行工作流
 */
async function runWorkflow(
  workflowPath: string,
  options: {
    var?: string[];
    file?: string;
    dryRun?: boolean;
    output: string;
  }
): Promise<void> {
  // 检查文件是否存在
  if (!(await fs.pathExists(workflowPath))) {
    throw new Error(`工作流文件不存在: ${workflowPath}`);
  }

  const spinner = ora('加载工作流...').start();

  try {
    // 解析工作流
    const parser = new WorkflowParser();
    const workflow = await parser.parseFromFile(workflowPath);
    spinner.succeed(`工作流加载成功: ${workflow.name}`);

    // 验证工作流
    const validation = parser.validate(workflow);
    if (!validation.valid) {
      logger.error('工作流验证失败:');
      validation.errors.forEach((error) => {
        logger.error(`  - ${error}`);
      });
      throw new Error('工作流验证失败');
    }

    // 准备变量
    const variables = await prepareVariables(workflow, options);

    logger.info('变量:');
    Object.entries(variables).forEach(([key, value]) => {
      logger.info(`  ${key}: ${JSON.stringify(value)}`);
    });

    if (options.dryRun) {
      logger.info('干运行模式，跳过实际执行');
      return;
    }

    // 确保输出目录存在
    await fs.ensureDir(options.output);

    // 执行工作流
    console.log(chalk.cyan('\n开始执行工作流...\n'));

    const engine = new WorkflowEngine();
    const result = await engine.execute(workflow, variables);

    // 输出结果
    console.log(chalk.cyan('\n执行结果:'));
    console.log(chalk.gray('─'.repeat(50)));

    if (result.status === 'success') {
      console.log(chalk.green(`✅ 状态: 成功`));
    } else {
      console.log(chalk.red(`❌ 状态: 失败`));
    }

    console.log(chalk.white(`⏱️  执行时间: ${result.executionTime}ms`));
    console.log(chalk.white(`📊 步骤数: ${result.results.size}`));

    // 显示每个步骤的结果
    console.log(chalk.cyan('\n步骤详情:'));
    for (const [stepId, stepResult] of result.results) {
      const statusIcon = stepResult.status === 'completed' ? '✅' : '❌';
      const statusColor = stepResult.status === 'completed' ? chalk.green : chalk.red;
      console.log(
        `  ${statusIcon} ${stepId}: ${statusColor(stepResult.status)} (${stepResult.executionTime}ms)`
      );
    }

    // 保存结果
    const outputFile = path.join(
      options.output,
      `result-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    );
    await fs.writeFile(
      outputFile,
      JSON.stringify(
        {
          workflow: workflow.name,
          status: result.status,
          executionTime: result.executionTime,
          output: result.output,
          steps: Array.from(result.results.entries()).map(([id, r]) => ({
            id,
            status: r.status,
            executionTime: r.executionTime,
          })),
        },
        null,
        2
      )
    );

    console.log(chalk.cyan(`\n💾 结果已保存: ${outputFile}`));

    if (result.status !== 'success') {
      process.exit(1);
    }
  } catch (error) {
    spinner.fail('执行失败');
    throw error;
  }
}

/**
 * 准备变量
 */
async function prepareVariables(
  workflow: import('../types').Workflow,
  options: { var?: string[]; file?: string }
): Promise<Record<string, unknown>> {
  const variables: Record<string, unknown> = {};

  // 从文件加载变量
  if (options.file) {
    if (!(await fs.pathExists(options.file))) {
      throw new Error(`变量文件不存在: ${options.file}`);
    }

    const content = await fs.readFile(options.file, 'utf-8');
    const ext = path.extname(options.file).toLowerCase();

    if (ext === '.json') {
      Object.assign(variables, JSON.parse(content));
    } else if (ext === '.yaml' || ext === '.yml') {
      const yaml = await import('yaml');
      Object.assign(variables, yaml.parse(content));
    } else {
      // 尝试解析为 key=value 格式
      content.split('\n').forEach((line) => {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
          variables[match[1].trim()] = match[2].trim();
        }
      });
    }
  }

  // 从命令行参数加载变量
  if (options.var) {
    for (const varDef of options.var) {
      const match = varDef.match(/^([^=]+)=(.*)$/);
      if (match) {
        const [, key, value] = match;
        // 尝试解析为JSON
        try {
          variables[key] = JSON.parse(value);
        } catch {
          variables[key] = value;
        }
      } else {
        throw new Error(`无效的变量定义: ${varDef}`);
      }
    }
  }

  // 检查必需变量
  if (workflow.variables) {
    for (const [name, def] of Object.entries(workflow.variables)) {
      if (
        def.required &&
        !(name in variables) &&
        def.default === undefined
      ) {
        throw new Error(`缺少必需变量: ${name}`);
      }

      // 应用默认值
      if (!(name in variables) && def.default !== undefined) {
        variables[name] = def.default;
      }
    }
  }

  return variables;
}
