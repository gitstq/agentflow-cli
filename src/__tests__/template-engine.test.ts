/**
 * AgentFlow CLI - 模板引擎测试
 */

import { TemplateEngine } from '../utils/template-engine';
import { ExecutionContext } from '../types';

describe('TemplateEngine', () => {
  let engine: TemplateEngine;
  let context: ExecutionContext;

  beforeEach(() => {
    engine = new TemplateEngine();
    context = {
      workflowId: 'test-workflow',
      runId: 'test-run',
      variables: {
        name: 'World',
        count: 42,
        nested: {
          value: 'deep',
        },
        items: ['a', 'b', 'c'],
      },
      stepResults: new Map(),
      startTime: new Date(),
      metadata: {},
    };
  });

  describe('render', () => {
    it('应该正确渲染简单变量', () => {
      const result = engine.render('Hello {{vars.name}}!', context);
      expect(result).toBe('Hello World!');
    });

    it('应该正确渲染嵌套变量', () => {
      const result = engine.render('Value: {{vars.nested.value}}', context);
      expect(result).toBe('Value: deep');
    });

    it('应该保留未定义的变量', () => {
      const result = engine.render('Hello {{vars.undefined}}!', context);
      expect(result).toBe('Hello {{vars.undefined}}!');
    });

    it('应该正确渲染数字变量', () => {
      const result = engine.render('Count: {{vars.count}}', context);
      expect(result).toBe('Count: 42');
    });

    it('应该正确进行HTML转义', () => {
      context.variables.html = '<script>alert("xss")</script>';
      const result = engine.render('{{vars.html}}', context);
      expect(result).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;');
    });

    it('三括号语法不应转义', () => {
      context.variables.html = '<b>Bold</b>';
      const result = engine.render('{{{vars.html}}}', context);
      expect(result).toBe('<b>Bold</b>');
    });
  });

  describe('extractVariables', () => {
    it('应该提取所有变量', () => {
      const template = '{{vars.a}} {{vars.b}} {{vars.c}}';
      const variables = engine.extractVariables(template);
      expect(variables).toEqual(['vars.a', 'vars.b', 'vars.c']);
    });

    it('应该去重变量', () => {
      const template = '{{vars.a}} {{vars.a}} {{vars.b}}';
      const variables = engine.extractVariables(template);
      expect(variables).toEqual(['vars.a', 'vars.b']);
    });

    it('应该处理三括号语法', () => {
      const template = '{{{vars.a}}} {{vars.b}}';
      const variables = engine.extractVariables(template);
      expect(variables).toEqual(['vars.a', 'vars.b']);
    });
  });

  describe('hasVariables', () => {
    it('应该检测包含变量', () => {
      expect(engine.hasVariables('{{vars.test}}')).toBe(true);
    });

    it('应该检测不包含变量', () => {
      expect(engine.hasVariables('plain text')).toBe(false);
    });
  });

  describe('renderObject', () => {
    it('应该渲染对象中的字符串', () => {
      const obj = {
        message: 'Hello {{vars.name}}',
        count: 42,
      };
      const result = engine.renderObject(obj, context);
      expect(result.message).toBe('Hello World');
      expect(result.count).toBe(42);
    });

    it('应该渲染数组', () => {
      const arr = ['{{vars.name}}', '{{vars.count}}'];
      const result = engine.renderObject(arr, context);
      expect(result).toEqual(['World', '42']);
    });
  });
});
