/**
 * AgentFlow CLI - 工作流模板
 * 预定义的工作流模板集合
 */

import { WorkflowTemplate } from '../types';

/**
 * 基础模板
 */
export const basicTemplate: WorkflowTemplate = {
  name: 'basic',
  description: '基础工作流模板，包含简单的LLM调用',
  category: '入门',
  workflow: {
    name: 'basic-workflow',
    version: '1.0.0',
    description: '基础工作流示例',
    variables: {
      input: {
        type: 'string',
        required: true,
        description: '输入内容',
      },
    },
    entryPoint: 'process',
    steps: [
      {
        id: 'process',
        name: '处理输入',
        type: 'llm',
        config: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          prompt: '{{vars.input}}',
          temperature: 0.7,
        },
        next: 'output',
      },
      {
        id: 'output',
        name: '输出结果',
        type: 'tool',
        config: {
          tool: 'log_info',
          parameters: {
            message: '处理完成',
          },
        },
      },
    ],
  },
};

/**
 * LLM链模板
 */
export const llmChainTemplate: WorkflowTemplate = {
  name: 'llm-chain',
  description: '多个LLM步骤串联，实现复杂对话流程',
  category: '进阶',
  workflow: {
    name: 'llm-chain-workflow',
    version: '1.0.0',
    description: 'LLM链式调用示例',
    variables: {
      topic: {
        type: 'string',
        required: true,
        description: '讨论主题',
      },
    },
    entryPoint: 'research',
    steps: [
      {
        id: 'research',
        name: '研究主题',
        type: 'llm',
        config: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          systemPrompt: '你是一个研究助手，请提供关于主题的3个关键要点。',
          prompt: '主题: {{vars.topic}}',
        },
        next: 'summarize',
      },
      {
        id: 'summarize',
        name: '总结要点',
        type: 'llm',
        config: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          systemPrompt: '你是一个总结专家。',
          prompt: '请总结以下内容: {{steps.research.output.content}}',
        },
        next: 'save',
      },
      {
        id: 'save',
        name: '保存结果',
        type: 'tool',
        config: {
          tool: 'file_write',
          parameters: {
            path: 'outputs/result.txt',
            content: '{{steps.summarize.output.content}}',
          },
        },
      },
    ],
  },
};

/**
 * 数据处理管道模板
 */
export const dataPipelineTemplate: WorkflowTemplate = {
  name: 'data-pipeline',
  description: '数据处理管道，包含读取、处理、保存步骤',
  category: '数据处理',
  workflow: {
    name: 'data-pipeline-workflow',
    version: '1.0.0',
    description: '数据处理管道示例',
    variables: {
      inputFile: {
        type: 'string',
        required: true,
        description: '输入文件路径',
      },
    },
    entryPoint: 'read',
    steps: [
      {
        id: 'read',
        name: '读取文件',
        type: 'tool',
        config: {
          tool: 'file_read',
          parameters: {
            path: '{{vars.inputFile}}',
          },
        },
        next: 'process',
      },
      {
        id: 'process',
        name: '处理数据',
        type: 'llm',
        config: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          prompt: '请分析以下数据:\n{{steps.read.output.content}}',
        },
        next: 'save',
      },
      {
        id: 'save',
        name: '保存结果',
        type: 'tool',
        config: {
          tool: 'file_write',
          parameters: {
            path: 'outputs/processed.json',
            content: '{{steps.process.output.content}}',
          },
        },
      },
    ],
  },
};

/**
 * 条件分支模板
 */
export const conditionalTemplate: WorkflowTemplate = {
  name: 'conditional',
  description: '根据条件执行不同分支',
  category: '控制流',
  workflow: {
    name: 'conditional-workflow',
    version: '1.0.0',
    description: '条件分支示例',
    variables: {
      score: {
        type: 'number',
        required: true,
        description: '分数',
      },
    },
    entryPoint: 'evaluate',
    steps: [
      {
        id: 'evaluate',
        name: '评估条件',
        type: 'condition',
        config: {
          expression: '{{vars.score}}',
          branches: [
            { condition: '{{vars.score}} >= 90', target: 'excellent' },
            { condition: '{{vars.score}} >= 60', target: 'pass' },
          ],
          defaultBranch: 'fail',
        },
      },
      {
        id: 'excellent',
        name: '优秀',
        type: 'tool',
        config: {
          tool: 'log_info',
          parameters: {
            message: '成绩优秀！',
          },
        },
        next: 'end',
      },
      {
        id: 'pass',
        name: '及格',
        type: 'tool',
        config: {
          tool: 'log_info',
          parameters: {
            message: '成绩及格',
          },
        },
        next: 'end',
      },
      {
        id: 'fail',
        name: '不及格',
        type: 'tool',
        config: {
          tool: 'log_error',
          parameters: {
            message: '成绩不及格',
          },
        },
        next: 'end',
      },
      {
        id: 'end',
        name: '结束',
        type: 'tool',
        config: {
          tool: 'log_info',
          parameters: {
            message: '评估完成',
          },
        },
      },
    ],
  },
};

/**
 * 循环处理模板
 */
export const loopTemplate: WorkflowTemplate = {
  name: 'loop',
  description: '循环处理数组数据',
  category: '控制流',
  workflow: {
    name: 'loop-workflow',
    version: '1.0.0',
    description: '循环处理示例',
    variables: {
      items: {
        type: 'array',
        required: true,
        description: '要处理的数组',
      },
    },
    entryPoint: 'process',
    steps: [
      {
        id: 'process',
        name: '循环处理',
        type: 'loop',
        config: {
          items: '{{vars.items}}',
          itemName: 'item',
          loopBody: 'handleItem',
          maxIterations: 100,
        },
        next: 'end',
      },
      {
        id: 'handleItem',
        name: '处理单项',
        type: 'llm',
        config: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          prompt: '处理: {{vars.item}}',
        },
      },
      {
        id: 'end',
        name: '结束',
        type: 'tool',
        config: {
          tool: 'log_info',
          parameters: {
            message: '循环处理完成',
          },
        },
      },
    ],
  },
};

/**
 * 所有模板
 */
export const templates: WorkflowTemplate[] = [
  basicTemplate,
  llmChainTemplate,
  dataPipelineTemplate,
  conditionalTemplate,
  loopTemplate,
];

/**
 * 获取模板
 */
export function getTemplate(name: string): WorkflowTemplate | undefined {
  return templates.find((t) => t.name === name);
}

/**
 * 列出所有模板
 */
export function listTemplates(): WorkflowTemplate[] {
  return templates;
}
