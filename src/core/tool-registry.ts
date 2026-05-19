/**
 * AgentFlow CLI - 工具注册表
 * 管理和执行各种工具调用
 */

import { Tool, ToolParameter } from '../types';
import { Logger } from '../utils/logger';
import axios from 'axios';
import * as fs from 'fs-extra';
import * as path from 'path';

/**
 * 工具注册表类
 * 管理所有可用工具的注册和执行
 */
export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();
  private logger: Logger;

  constructor() {
    this.logger = new Logger('ToolRegistry');
    this.registerBuiltInTools();
  }

  /**
   * 注册内置工具
   */
  private registerBuiltInTools(): void {
    // HTTP请求工具
    this.register({
      name: 'http_get',
      description: '发送HTTP GET请求',
      parameters: [
        { name: 'url', type: 'string', required: true, description: '请求URL' },
        { name: 'headers', type: 'object', required: false, description: '请求头' },
      ],
      handler: async (args) => {
        const response = await axios.get(args.url as string, {
          headers: (args.headers as Record<string, string>) || {},
        });
        return {
          status: response.status,
          data: response.data,
          headers: response.headers,
        };
      },
    });

    this.register({
      name: 'http_post',
      description: '发送HTTP POST请求',
      parameters: [
        { name: 'url', type: 'string', required: true, description: '请求URL' },
        { name: 'body', type: 'object', required: false, description: '请求体' },
        { name: 'headers', type: 'object', required: false, description: '请求头' },
      ],
      handler: async (args) => {
        const response = await axios.post(
          args.url as string,
          args.body || {},
          {
            headers: (args.headers as Record<string, string>) || {},
          }
        );
        return {
          status: response.status,
          data: response.data,
          headers: response.headers,
        };
      },
    });

    // 文件操作工具
    this.register({
      name: 'file_read',
      description: '读取文件内容',
      parameters: [
        { name: 'path', type: 'string', required: true, description: '文件路径' },
        { name: 'encoding', type: 'string', required: false, description: '编码格式', default: 'utf-8' },
      ],
      handler: async (args) => {
        const content = await fs.readFile(args.path as string, 'utf-8');
        return { content, path: args.path };
      },
    });

    this.register({
      name: 'file_write',
      description: '写入文件内容',
      parameters: [
        { name: 'path', type: 'string', required: true, description: '文件路径' },
        { name: 'content', type: 'string', required: true, description: '文件内容' },
        { name: 'encoding', type: 'string', required: false, description: '编码格式', default: 'utf-8' },
      ],
      handler: async (args) => {
        await fs.ensureDir(path.dirname(args.path as string));
        await fs.writeFile(args.path as string, args.content as string, 'utf-8');
        return { success: true, path: args.path };
      },
    });

    this.register({
      name: 'file_exists',
      description: '检查文件是否存在',
      parameters: [
        { name: 'path', type: 'string', required: true, description: '文件路径' },
      ],
      handler: async (args) => {
        const exists = await fs.pathExists(args.path as string);
        return { exists, path: args.path };
      },
    });

    // 数据处理工具
    this.register({
      name: 'json_parse',
      description: '解析JSON字符串',
      parameters: [
        { name: 'text', type: 'string', required: true, description: 'JSON字符串' },
      ],
      handler: async (args) => {
        return JSON.parse(args.text as string);
      },
    });

    this.register({
      name: 'json_stringify',
      description: '将对象转换为JSON字符串',
      parameters: [
        { name: 'data', type: 'object', required: true, description: '要转换的对象' },
        { name: 'pretty', type: 'boolean', required: false, description: '是否格式化', default: false },
      ],
      handler: async (args) => {
        return JSON.stringify(args.data, null, args.pretty ? 2 : undefined);
      },
    });

    // 文本处理工具
    this.register({
      name: 'text_split',
      description: '分割文本',
      parameters: [
        { name: 'text', type: 'string', required: true, description: '要分割的文本' },
        { name: 'separator', type: 'string', required: false, description: '分隔符', default: '\n' },
      ],
      handler: async (args) => {
        return (args.text as string).split(args.separator as string);
      },
    });

    this.register({
      name: 'text_join',
      description: '连接文本数组',
      parameters: [
        { name: 'items', type: 'array', required: true, description: '文本数组' },
        { name: 'separator', type: 'string', required: false, description: '分隔符', default: '\n' },
      ],
      handler: async (args) => {
        return (args.items as string[]).join(args.separator as string);
      },
    });

    // 系统工具
    this.register({
      name: 'env_get',
      description: '获取环境变量',
      parameters: [
        { name: 'name', type: 'string', required: true, description: '变量名' },
        { name: 'default', type: 'string', required: false, description: '默认值' },
      ],
      handler: async (args) => {
        return process.env[args.name as string] || args.default;
      },
    });

    this.register({
      name: 'datetime_now',
      description: '获取当前日期时间',
      parameters: [
        { name: 'format', type: 'string', required: false, description: '格式', default: 'ISO' },
      ],
      handler: async (args) => {
        const now = new Date();
        switch (args.format) {
          case 'ISO':
            return now.toISOString();
          case 'timestamp':
            return now.getTime();
          case 'date':
            return now.toDateString();
          case 'time':
            return now.toTimeString();
          default:
            return now.toISOString();
        }
      },
    });

    // 日志工具
    this.register({
      name: 'log_info',
      description: '输出信息日志',
      parameters: [
        { name: 'message', type: 'string', required: true, description: '日志消息' },
      ],
      handler: async (args) => {
        this.logger.info(args.message as string);
        return { logged: true };
      },
    });

    this.register({
      name: 'log_error',
      description: '输出错误日志',
      parameters: [
        { name: 'message', type: 'string', required: true, description: '错误消息' },
      ],
      handler: async (args) => {
        this.logger.error(args.message as string);
        return { logged: true };
      },
    });

    this.logger.debug(`已注册 ${this.tools.size} 个内置工具`);
  }

  /**
   * 注册工具
   */
  register(tool: Tool): void {
    this.tools.set(tool.name, tool);
    this.logger.debug(`注册工具: ${tool.name}`);
  }

  /**
   * 获取工具
   */
  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  /**
   * 检查工具是否存在
   */
  has(name: string): boolean {
    return this.tools.has(name);
  }

  /**
   * 列出所有工具
   */
  list(): Tool[] {
    return Array.from(this.tools.values());
  }

  /**
   * 获取工具描述（用于LLM工具调用）
   */
  getToolDescriptions(): Array<{
    name: string;
    description: string;
    parameters: {
      type: string;
      properties: Record<string, unknown>;
      required: string[];
    };
  }> {
    return this.list().map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: {
        type: 'object',
        properties: tool.parameters.reduce((acc, param) => {
          acc[param.name] = {
            type: param.type,
            description: param.description,
            default: param.default,
          };
          return acc;
        }, {} as Record<string, unknown>),
        required: tool.parameters.filter((p) => p.required).map((p) => p.name),
      },
    }));
  }

  /**
   * 执行工具
   */
  async execute(name: string, args: Record<string, unknown>): Promise<unknown> {
    const tool = this.get(name);
    if (!tool) {
      throw new Error(`工具不存在: ${name}`);
    }

    // 验证必需参数
    for (const param of tool.parameters) {
      if (param.required && !(param.name in args)) {
        throw new Error(`缺少必需参数: ${param.name}`);
      }
    }

    this.logger.debug(`执行工具: ${name}`, args);
    return await tool.handler(args);
  }

  /**
   * 注销工具
   */
  unregister(name: string): boolean {
    return this.tools.delete(name);
  }

  /**
   * 清空所有工具
   */
  clear(): void {
    this.tools.clear();
  }
}
