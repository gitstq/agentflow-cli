/**
 * AgentFlow CLI - 工作流解析器
 * 解析YAML/JSON格式的工作流定义
 */

import * as yaml from 'yaml';
import * as fs from 'fs-extra';
import { Workflow, WorkflowStep } from '../types';
import { Logger } from './logger';

/**
 * 工作流解析器类
 */
export class WorkflowParser {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('WorkflowParser');
  }

  /**
   * 从文件解析工作流
   */
  async parseFromFile(filePath: string): Promise<Workflow> {
    this.logger.debug(`解析工作流文件: ${filePath}`);

    const content = await fs.readFile(filePath, 'utf-8');
    const ext = filePath.split('.').pop()?.toLowerCase();

    if (ext === 'yaml' || ext === 'yml') {
      return this.parseYAML(content);
    } else if (ext === 'json') {
      return this.parseJSON(content);
    } else {
      // 尝试自动检测
      try {
        return this.parseJSON(content);
      } catch {
        return this.parseYAML(content);
      }
    }
  }

  /**
   * 从YAML解析
   */
  parseYAML(content: string): Workflow {
    try {
      const parsed = yaml.parse(content);
      return this.validateAndTransform(parsed);
    } catch (error) {
      throw new Error(`YAML解析失败: ${(error as Error).message}`);
    }
  }

  /**
   * 从JSON解析
   */
  parseJSON(content: string): Workflow {
    try {
      const parsed = JSON.parse(content);
      return this.validateAndTransform(parsed);
    } catch (error) {
      throw new Error(`JSON解析失败: ${(error as Error).message}`);
    }
  }

  /**
   * 验证并转换工作流定义
   */
  private validateAndTransform(data: unknown): Workflow {
    if (!data || typeof data !== 'object') {
      throw new Error('工作流定义必须是对象');
    }

    const workflow = data as Record<string, unknown>;

    // 验证必需字段
    if (!workflow.name || typeof workflow.name !== 'string') {
      throw new Error('工作流必须包含name字段');
    }

    if (!workflow.version || typeof workflow.version !== 'string') {
      throw new Error('工作流必须包含version字段');
    }

    if (!Array.isArray(workflow.steps)) {
      throw new Error('工作流必须包含steps数组');
    }

    if (!workflow.entryPoint || typeof workflow.entryPoint !== 'string') {
      throw new Error('工作流必须包含entryPoint字段');
    }

    // 验证步骤
    const steps = workflow.steps as WorkflowStep[];
    const stepIds = new Set<string>();

    for (const step of steps) {
      if (!step.id || typeof step.id !== 'string') {
        throw new Error('每个步骤必须包含id字段');
      }

      if (stepIds.has(step.id)) {
        throw new Error(`步骤ID重复: ${step.id}`);
      }
      stepIds.add(step.id);

      if (!step.type || typeof step.type !== 'string') {
        throw new Error(`步骤 ${step.id} 必须包含type字段`);
      }

      const validTypes = ['llm', 'tool', 'condition', 'loop', 'parallel', 'human'];
      if (!validTypes.includes(step.type)) {
        throw new Error(`步骤 ${step.id} 的type无效: ${step.type}`);
      }

      if (!step.config || typeof step.config !== 'object') {
        throw new Error(`步骤 ${step.id} 必须包含config对象`);
      }
    }

    // 验证entryPoint存在
    if (!stepIds.has(workflow.entryPoint as string)) {
      throw new Error(`entryPoint指定的步骤不存在: ${workflow.entryPoint}`);
    }

    return {
      name: workflow.name,
      version: workflow.version,
      description: workflow.description as string | undefined,
      author: workflow.author as string | undefined,
      variables: workflow.variables as Record<string, import('../types').VariableDefinition> | undefined,
      steps,
      entryPoint: workflow.entryPoint,
    };
  }

  /**
   * 将工作流序列化为YAML
   */
  serializeToYAML(workflow: Workflow): string {
    return yaml.stringify(workflow, {
      indent: 2,
      lineWidth: 0,
    });
  }

  /**
   * 将工作流序列化为JSON
   */
  serializeToJSON(workflow: Workflow, pretty = true): string {
    return JSON.stringify(workflow, null, pretty ? 2 : undefined);
  }

  /**
   * 验证工作流定义
   */
  validate(workflow: Workflow): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 基本字段验证
    if (!workflow.name) {
      errors.push('缺少name字段');
    }

    if (!workflow.version) {
      errors.push('缺少version字段');
    }

    if (!Array.isArray(workflow.steps) || workflow.steps.length === 0) {
      errors.push('steps必须是包含至少一个步骤的数组');
    }

    if (!workflow.entryPoint) {
      errors.push('缺少entryPoint字段');
    }

    // 步骤验证
    const stepIds = new Set<string>();
    const stepRefs = new Set<string>();

    for (const step of workflow.steps || []) {
      // ID唯一性
      if (stepIds.has(step.id)) {
        errors.push(`步骤ID重复: ${step.id}`);
      }
      stepIds.add(step.id);

      // 收集步骤引用
      if (step.next) {
        if (typeof step.next === 'string') {
          stepRefs.add(step.next);
        } else if (Array.isArray(step.next)) {
          for (const ref of step.next) {
            if (typeof ref === 'string') {
              stepRefs.add(ref);
            } else if (ref && typeof ref === 'object' && 'target' in ref) {
              stepRefs.add(ref.target);
            }
          }
        }
      }
    }

    // 验证entryPoint
    if (workflow.entryPoint && !stepIds.has(workflow.entryPoint)) {
      errors.push(`entryPoint引用的步骤不存在: ${workflow.entryPoint}`);
    }

    // 验证所有引用
    for (const ref of stepRefs) {
      if (!stepIds.has(ref)) {
        errors.push(`步骤引用不存在: ${ref}`);
      }
    }

    // 检查死步骤（没有被引用的步骤）
    const referencedSteps = new Set<string>();
    referencedSteps.add(workflow.entryPoint);
    for (const step of workflow.steps || []) {
      if (step.next) {
        if (typeof step.next === 'string') {
          referencedSteps.add(step.next);
        } else if (Array.isArray(step.next)) {
          for (const ref of step.next) {
            if (typeof ref === 'string') {
              referencedSteps.add(ref);
            } else if (ref && typeof ref === 'object' && 'target' in ref) {
              referencedSteps.add(ref.target);
            }
          }
        }
      }
    }

    for (const stepId of stepIds) {
      if (!referencedSteps.has(stepId) && stepId !== workflow.entryPoint) {
        errors.push(`步骤 ${stepId} 可能无法到达（死步骤）`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
