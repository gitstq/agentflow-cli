/**
 * AgentFlow CLI - 工作流解析器测试
 */

import { WorkflowParser } from '../utils/workflow-parser';
import { Workflow } from '../types';

describe('WorkflowParser', () => {
  let parser: WorkflowParser;

  beforeEach(() => {
    parser = new WorkflowParser();
  });

  describe('parseYAML', () => {
    it('应该正确解析有效的YAML', () => {
      const yaml = `
name: test-workflow
version: "1.0.0"
description: Test workflow
entryPoint: step1
steps:
  - id: step1
    name: Step 1
    type: llm
    config:
      prompt: Hello
      provider: openai
      model: gpt-4
`;
      const workflow = parser.parseYAML(yaml);
      expect(workflow.name).toBe('test-workflow');
      expect(workflow.version).toBe('1.0.0');
      expect(workflow.steps).toHaveLength(1);
    });

    it('应该抛出无效YAML的错误', () => {
      const invalidYaml = 'invalid: yaml: [';
      expect(() => parser.parseYAML(invalidYaml)).toThrow();
    });
  });

  describe('parseJSON', () => {
    it('应该正确解析有效的JSON', () => {
      const json = JSON.stringify({
        name: 'test-workflow',
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
        ],
      });
      const workflow = parser.parseJSON(json);
      expect(workflow.name).toBe('test-workflow');
    });

    it('应该抛出无效JSON的错误', () => {
      const invalidJson = '{ invalid json';
      expect(() => parser.parseJSON(invalidJson)).toThrow();
    });
  });

  describe('validate', () => {
    it('应该验证有效的工作流', () => {
      const workflow: Workflow = {
        name: 'test',
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
        ],
      };
      const result = parser.validate(workflow);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('应该检测缺少name', () => {
      const workflow = {
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [],
      } as unknown as Workflow;
      const result = parser.validate(workflow);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('缺少name字段');
    });

    it('应该检测缺少version', () => {
      const workflow = {
        name: 'test',
        entryPoint: 'step1',
        steps: [],
      } as unknown as Workflow;
      const result = parser.validate(workflow);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('缺少version字段');
    });

    it('应该检测重复的步骤ID', () => {
      const workflow: Workflow = {
        name: 'test',
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
          {
            id: 'step1',
            name: 'Step 2',
            type: 'tool',
            config: { tool: 'test', parameters: {} },
          },
        ],
      };
      const result = parser.validate(workflow);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('重复'))).toBe(true);
    });

    it('应该检测不存在的entryPoint', () => {
      const workflow: Workflow = {
        name: 'test',
        version: '1.0.0',
        entryPoint: 'nonexistent',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
        ],
      };
      const result = parser.validate(workflow);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('entryPoint'))).toBe(true);
    });
  });

  describe('serializeToYAML', () => {
    it('应该正确序列化为YAML', () => {
      const workflow: Workflow = {
        name: 'test',
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
        ],
      };
      const yaml = parser.serializeToYAML(workflow);
      expect(yaml).toContain('name: test');
      expect(yaml).toContain('version: 1.0.0');
    });
  });

  describe('serializeToJSON', () => {
    it('应该正确序列化为JSON', () => {
      const workflow: Workflow = {
        name: 'test',
        version: '1.0.0',
        entryPoint: 'step1',
        steps: [
          {
            id: 'step1',
            name: 'Step 1',
            type: 'llm',
            config: { prompt: 'Hello' },
          },
        ],
      };
      const json = parser.serializeToJSON(workflow);
      const parsed = JSON.parse(json);
      expect(parsed.name).toBe('test');
      expect(parsed.version).toBe('1.0.0');
    });
  });
});
