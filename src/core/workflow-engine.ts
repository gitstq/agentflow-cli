/**
 * AgentFlow CLI - 工作流引擎
 * 核心执行引擎，负责解析和执行工作流
 */

import {
  Workflow,
  WorkflowStep,
  ExecutionContext,
  StepResult,
  WorkflowResult,
  StepStatus,
  StepType,
  LLMStepConfig,
  ToolStepConfig,
  ConditionStepConfig,
  LoopStepConfig,
  ParallelStepConfig,
  HumanStepConfig,
} from '../types';
import { Logger } from '../utils/logger';
import { TemplateEngine } from '../utils/template-engine';
import { LLMProvider } from './llm-provider';
import { ToolRegistry } from './tool-registry';
import { v4 as uuidv4 } from 'uuid';

/**
 * 工作流引擎类
 * 负责工作流的完整生命周期管理
 */
export class WorkflowEngine {
  private logger: Logger;
  private templateEngine: TemplateEngine;
  private llmProvider: LLMProvider;
  private toolRegistry: ToolRegistry;

  constructor() {
    this.logger = new Logger('WorkflowEngine');
    this.templateEngine = new TemplateEngine();
    this.llmProvider = new LLMProvider();
    this.toolRegistry = new ToolRegistry();
  }

  /**
   * 执行工作流
   * @param workflow 工作流定义
   * @param variables 输入变量
   * @returns 执行结果
   */
  async execute(workflow: Workflow, variables: Record<string, unknown> = {}): Promise<WorkflowResult> {
    const runId = uuidv4();
    const startTime = new Date();

    this.logger.info(`开始执行工作流: ${workflow.name} (Run: ${runId})`);

    // 验证输入变量
    this.validateVariables(workflow, variables);

    // 初始化执行上下文
    const context: ExecutionContext = {
      workflowId: workflow.name,
      runId,
      variables: { ...this.getDefaultVariables(workflow), ...variables },
      stepResults: new Map(),
      startTime,
      metadata: {},
    };

    try {
      // 从入口点开始执行
      let currentStepId = workflow.entryPoint;
      let finalOutput: unknown;

      while (currentStepId) {
        const step = workflow.steps.find((s) => s.id === currentStepId);
        if (!step) {
          throw new Error(`步骤不存在: ${currentStepId}`);
        }

        context.currentStep = currentStepId;
        const result = await this.executeStep(step, context, workflow);
        context.stepResults.set(step.id, result);

        if (result.status === 'failed') {
          throw result.error || new Error(`步骤执行失败: ${step.id}`);
        }

        finalOutput = result.output;

        // 确定下一步
        const nextStepId = this.determineNextStep(step, result, context);
        if (!nextStepId) {
          break;
        }
        currentStepId = nextStepId;
      }

      const endTime = new Date();
      const executionTime = endTime.getTime() - startTime.getTime();

      this.logger.info(`工作流执行完成: ${workflow.name} (${executionTime}ms)`);

      return {
        workflowId: workflow.name,
        runId,
        status: 'success',
        results: context.stepResults,
        output: finalOutput,
        startTime,
        endTime,
        executionTime,
      };
    } catch (error) {
      const endTime = new Date();
      const executionTime = endTime.getTime() - startTime.getTime();

      this.logger.error(`工作流执行失败: ${workflow.name}`, error);

      return {
        workflowId: workflow.name,
        runId,
        status: 'failed',
        results: context.stepResults,
        output: undefined,
        startTime,
        endTime,
        executionTime,
      };
    }
  }

  /**
   * 执行单个步骤
   */
  private async executeStep(
    step: WorkflowStep,
    context: ExecutionContext,
    workflow: Workflow
  ): Promise<StepResult> {
    const startTime = new Date();
    this.logger.info(`执行步骤: ${step.name} (${step.type})`);

    try {
      let output: unknown;

      switch (step.type) {
        case 'llm':
          output = await this.executeLLMStep(step.config as LLMStepConfig, context);
          break;
        case 'tool':
          output = await this.executeToolStep(step.config as ToolStepConfig, context);
          break;
        case 'condition':
          output = await this.executeConditionStep(step.config as ConditionStepConfig, context);
          break;
        case 'loop':
          output = await this.executeLoopStep(step.config as LoopStepConfig, context, workflow);
          break;
        case 'parallel':
          output = await this.executeParallelStep(step.config as ParallelStepConfig, context, workflow);
          break;
        case 'human':
          output = await this.executeHumanStep(step.config as HumanStepConfig, context);
          break;
        default:
          throw new Error(`未知的步骤类型: ${step.type}`);
      }

      const endTime = new Date();
      return {
        stepId: step.id,
        status: 'completed',
        output,
        startTime,
        endTime,
        executionTime: endTime.getTime() - startTime.getTime(),
      };
    } catch (error) {
      const endTime = new Date();
      this.logger.error(`步骤执行失败: ${step.name}`, error);

      return {
        stepId: step.id,
        status: 'failed',
        error: error as Error,
        startTime,
        endTime,
        executionTime: endTime.getTime() - startTime.getTime(),
      };
    }
  }

  /**
   * 执行LLM步骤
   */
  private async executeLLMStep(config: LLMStepConfig, context: ExecutionContext): Promise<unknown> {
    const prompt = this.templateEngine.render(config.prompt, context);
    const systemPrompt = config.systemPrompt
      ? this.templateEngine.render(config.systemPrompt, context)
      : undefined;

    return await this.llmProvider.complete({
      provider: config.provider,
      model: config.model,
      prompt,
      systemPrompt,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      tools: config.tools,
      responseFormat: config.responseFormat,
    });
  }

  /**
   * 执行工具步骤
   */
  private async executeToolStep(config: ToolStepConfig, context: ExecutionContext): Promise<unknown> {
    const tool = this.toolRegistry.get(config.tool);
    if (!tool) {
      throw new Error(`工具不存在: ${config.tool}`);
    }

    // 渲染参数中的模板
    const renderedParams: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(config.parameters)) {
      if (typeof value === 'string') {
        renderedParams[key] = this.templateEngine.render(value, context);
      } else {
        renderedParams[key] = value;
      }
    }

    return await tool.handler(renderedParams);
  }

  /**
   * 执行条件步骤
   */
  private async executeConditionStep(
    config: ConditionStepConfig,
    context: ExecutionContext
  ): Promise<unknown> {
    const expression = this.templateEngine.render(config.expression, context);
    // 简化的条件求值，实际应使用更安全的表达式引擎
    const result = this.evaluateExpression(expression, context.variables);
    return { condition: expression, result, matchedBranch: result };
  }

  /**
   * 执行循环步骤
   */
  private async executeLoopStep(
    config: LoopStepConfig,
    context: ExecutionContext,
    workflow: Workflow
  ): Promise<unknown> {
    const items = this.getVariableValue(config.items, context.variables);
    if (!Array.isArray(items)) {
      throw new Error(`循环变量必须是数组: ${config.items}`);
    }

    const results: unknown[] = [];
    const maxIterations = config.maxIterations || 100;

    for (let i = 0; i < Math.min(items.length, maxIterations); i++) {
      context.variables[config.itemName] = items[i];
      context.variables[`${config.itemName}Index`] = i;

      const loopStep = workflow.steps.find((s) => s.id === config.loopBody);
      if (loopStep) {
        const result = await this.executeStep(loopStep, context, workflow);
        results.push(result.output);
      }
    }

    return results;
  }

  /**
   * 执行并行步骤
   */
  private async executeParallelStep(
    config: ParallelStepConfig,
    context: ExecutionContext,
    workflow: Workflow
  ): Promise<unknown> {
    const promises = config.branches.map(async (branchId) => {
      const branchStep = workflow.steps.find((s) => s.id === branchId);
      if (!branchStep) {
        throw new Error(`并行分支不存在: ${branchId}`);
      }
      const result = await this.executeStep(branchStep, context, workflow);
      return { branchId, result };
    });

    const results = await Promise.all(promises);
    return results.reduce((acc, { branchId, result }) => {
      acc[branchId] = result;
      return acc;
    }, {} as Record<string, unknown>);
  }

  /**
   * 执行人工介入步骤
   */
  private async executeHumanStep(
    config: HumanStepConfig,
    context: ExecutionContext
  ): Promise<unknown> {
    const message = this.templateEngine.render(config.message, context);
    // 这里应该调用交互式输入模块
    // 简化实现，实际应使用inquirer等库
    return { message, input: 'user_input_placeholder' };
  }

  /**
   * 确定下一步骤
   */
  private determineNextStep(
    step: WorkflowStep,
    result: StepResult,
    context: ExecutionContext
  ): string | undefined {
    if (!step.next) {
      return undefined;
    }

    if (typeof step.next === 'string') {
      return step.next;
    }

    if (Array.isArray(step.next)) {
      // 条件分支
      for (const branch of step.next) {
        if (typeof branch === 'object' && 'condition' in branch) {
          const condition = this.templateEngine.render(branch.condition, context);
          if (this.evaluateExpression(condition, context.variables)) {
            return branch.target;
          }
        }
      }
    }

    return undefined;
  }

  /**
   * 验证输入变量
   */
  private validateVariables(workflow: Workflow, variables: Record<string, unknown>): void {
    if (!workflow.variables) return;

    for (const [name, def] of Object.entries(workflow.variables)) {
      if (def.required && !(name in variables)) {
        throw new Error(`缺少必需变量: ${name}`);
      }
    }
  }

  /**
   * 获取默认变量值
   */
  private getDefaultVariables(workflow: Workflow): Record<string, unknown> {
    const defaults: Record<string, unknown> = {};
    if (!workflow.variables) return defaults;

    for (const [name, def] of Object.entries(workflow.variables)) {
      if (def.default !== undefined) {
        defaults[name] = def.default;
      }
    }
    return defaults;
  }

  /**
   * 获取变量值
   */
  private getVariableValue(path: string, variables: Record<string, unknown>): unknown {
    const parts = path.split('.');
    let value: unknown = variables;

    for (const part of parts) {
      if (value && typeof value === 'object') {
        value = (value as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }

    return value;
  }

  /**
   * 求值表达式（简化实现）
   */
  private evaluateExpression(expression: string, variables: Record<string, unknown>): boolean {
    try {
      // 使用Function构造器进行安全的表达式求值
      // 实际生产环境应使用更安全的表达式引擎
      const func = new Function('vars', `with(vars) { return ${expression}; }`);
      return Boolean(func(variables));
    } catch {
      return false;
    }
  }
}
