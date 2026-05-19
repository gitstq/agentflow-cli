/**
 * AgentFlow CLI - 模板引擎
 * 处理工作流中的变量替换和模板渲染
 */

import { ExecutionContext } from '../types';

/**
 * 模板引擎类
 * 支持简单的变量替换和表达式求值
 */
export class TemplateEngine {
  /**
   * 渲染模板字符串
   * 支持 {{variable}} 和 {{{variable}}} 语法
   */
  render(template: string, context: ExecutionContext): string {
    if (!template) return '';

    // 处理三括号语法（不转义）
    let result = template.replace(/\{\{\{([^}]+)\}\}\}/g, (match, path) => {
      const value = this.getValueByPath(path.trim(), context);
      return value !== undefined ? String(value) : match;
    });

    // 处理双括号语法（HTML转义）
    result = result.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
      const value = this.getValueByPath(path.trim(), context);
      if (value === undefined) return match;
      return this.escapeHtml(String(value));
    });

    return result;
  }

  /**
   * 根据路径获取值
   * 支持嵌套路径如: steps.step1.output.name
   */
  private getValueByPath(path: string, context: ExecutionContext): unknown {
    // 处理特殊变量
    if (path === 'vars' || path.startsWith('vars.')) {
      const varPath = path === 'vars' ? '' : path.slice(5);
      return this.getNestedValue(context.variables, varPath);
    }

    if (path === 'steps' || path.startsWith('steps.')) {
      const stepPath = path === 'steps' ? '' : path.slice(6);
      const [stepId, ...rest] = stepPath.split('.');
      const stepResult = context.stepResults.get(stepId);
      if (!stepResult) return undefined;
      return this.getNestedValue(stepResult.output as Record<string, unknown>, rest.join('.'));
    }

    if (path === 'context' || path.startsWith('context.')) {
      const ctxPath = path === 'context' ? '' : path.slice(8);
      const contextData: Record<string, unknown> = {
        workflowId: context.workflowId,
        runId: context.runId,
        startTime: context.startTime,
        currentStep: context.currentStep,
      };
      return this.getNestedValue(contextData, ctxPath);
    }

    // 默认从变量中查找
    return this.getNestedValue(context.variables, path);
  }

  /**
   * 获取嵌套对象的值
   */
  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    if (!path) return obj;

    const parts = path.split('.');
    let value: unknown = obj;

    for (const part of parts) {
      if (value === null || value === undefined) {
        return undefined;
      }

      if (Array.isArray(value)) {
        const index = parseInt(part, 10);
        if (isNaN(index) || index < 0 || index >= value.length) {
          return undefined;
        }
        value = value[index];
      } else if (typeof value === 'object') {
        value = (value as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }

    return value;
  }

  /**
   * HTML转义
   */
  private escapeHtml(text: string): string {
    const htmlEscapes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;',
    };

    return text.replace(/[&<>"'\/]/g, (char) => htmlEscapes[char]);
  }

  /**
   * 渲染对象中的所有字符串值
   */
  renderObject<T>(obj: T, context: ExecutionContext): T {
    if (typeof obj === 'string') {
      return this.render(obj, context) as unknown as T;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.renderObject(item, context)) as unknown as T;
    }

    if (obj !== null && typeof obj === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.renderObject(value, context);
      }
      return result as T;
    }

    return obj;
  }

  /**
   * 提取模板中的所有变量路径
   */
  extractVariables(template: string): string[] {
    const variables: string[] = [];
    const regex = /\{\{\{?([^}]+)\}?\}\}/g;
    let match;

    while ((match = regex.exec(template)) !== null) {
      variables.push(match[1].trim());
    }

    return [...new Set(variables)];
  }

  /**
   * 检查模板是否包含变量
   */
  hasVariables(template: string): boolean {
    return /\{\{[^}]+\}\}/.test(template);
  }

  /**
   * 编译模板（预解析）
   */
  compile(template: string): (context: ExecutionContext) => string {
    const variables = this.extractVariables(template);

    return (context: ExecutionContext) => {
      let result = template;

      for (const variable of variables) {
        const value = this.getValueByPath(variable, context);
        if (value !== undefined) {
          const escaped = this.escapeHtml(String(value));
          result = result.replace(new RegExp(`\\{\\{\\{?${variable}\\}?\\}\\}`, 'g'), escaped);
        }
      }

      return result;
    };
  }
}
