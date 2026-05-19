/**
 * AgentFlow CLI - 类型定义
 * 核心类型接口，定义工作流、步骤、上下文等数据结构
 */

/** 工作流步骤类型 */
export type StepType = 'llm' | 'tool' | 'condition' | 'loop' | 'parallel' | 'human';

/** 步骤执行状态 */
export type StepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

/** LLM提供商 */
export type LLMProvider = 'openai' | 'anthropic' | 'ollama' | 'custom';

/** 工具调用参数 */
export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

/** LLM响应 */
export interface LLMResponse {
  content: string;
  toolCalls?: ToolCall[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/** 工作流步骤定义 */
export interface WorkflowStep {
  id: string;
  name: string;
  type: StepType;
  description?: string;
  config: StepConfig;
  next?: string | string[] | ConditionBranch[];
  onError?: 'stop' | 'skip' | 'retry' | string;
  retryCount?: number;
}

/** 步骤配置 */
export type StepConfig =
  | LLMStepConfig
  | ToolStepConfig
  | ConditionStepConfig
  | LoopStepConfig
  | ParallelStepConfig
  | HumanStepConfig;

/** LLM步骤配置 */
export interface LLMStepConfig {
  provider?: LLMProvider;
  model?: string;
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  tools?: string[];
  responseFormat?: 'text' | 'json';
}

/** 工具步骤配置 */
export interface ToolStepConfig {
  tool: string;
  parameters: Record<string, string | number | boolean>;
}

/** 条件分支 */
export interface ConditionBranch {
  condition: string;
  target: string;
}

/** 条件步骤配置 */
export interface ConditionStepConfig {
  expression: string;
  branches: ConditionBranch[];
  defaultBranch?: string;
}

/** 循环步骤配置 */
export interface LoopStepConfig {
  items: string;
  itemName: string;
  loopBody: string;
  maxIterations?: number;
}

/** 并行步骤配置 */
export interface ParallelStepConfig {
  branches: string[];
  waitAll?: boolean;
}

/** 人工介入步骤配置 */
export interface HumanStepConfig {
  message: string;
  inputType?: 'text' | 'confirm' | 'select';
  options?: string[];
  timeout?: number;
}

/** 工作流定义 */
export interface Workflow {
  name: string;
  version: string;
  description?: string;
  author?: string;
  variables?: Record<string, VariableDefinition>;
  steps: WorkflowStep[];
  entryPoint: string;
}

/** 变量定义 */
export interface VariableDefinition {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required?: boolean;
  default?: unknown;
  description?: string;
}

/** 执行上下文 */
export interface ExecutionContext {
  workflowId: string;
  runId: string;
  variables: Record<string, unknown>;
  stepResults: Map<string, StepResult>;
  currentStep?: string;
  startTime: Date;
  metadata: Record<string, unknown>;
}

/** 步骤执行结果 */
export interface StepResult {
  stepId: string;
  status: StepStatus;
  output?: unknown;
  error?: Error;
  startTime: Date;
  endTime?: Date;
  executionTime?: number;
}

/** 工作流执行结果 */
export interface WorkflowResult {
  workflowId: string;
  runId: string;
  status: 'success' | 'failed' | 'cancelled';
  results: Map<string, StepResult>;
  output?: unknown;
  startTime: Date;
  endTime: Date;
  executionTime: number;
}

/** 工具定义 */
export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameter[];
  handler: (args: Record<string, unknown>) => Promise<unknown>;
}

/** 工具参数 */
export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description?: string;
  default?: unknown;
}

/** 配置选项 */
export interface ConfigOptions {
  defaultProvider: LLMProvider;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  ollamaBaseUrl?: string;
  customBaseUrl?: string;
  defaultModel: string;
  timeout: number;
  maxRetries: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

/** 模板定义 */
export interface WorkflowTemplate {
  name: string;
  description: string;
  category: string;
  workflow: Workflow;
}
