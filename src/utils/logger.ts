/**
 * AgentFlow CLI - 日志工具
 * 统一的日志输出管理
 */

import chalk from 'chalk';

/**
 * 日志级别
 */
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * 日志配置
 */
interface LoggerConfig {
  level: LogLevel;
  prefix?: string;
  timestamps?: boolean;
  colors?: boolean;
}

/**
 * 日志级别优先级
 */
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * 日志工具类
 */
export class Logger {
  private config: LoggerConfig;
  private static globalLevel: LogLevel = 'info';

  constructor(prefix?: string, config?: Partial<LoggerConfig>) {
    this.config = {
      level: config?.level || Logger.globalLevel,
      prefix,
      timestamps: config?.timestamps ?? true,
      colors: config?.colors ?? true,
      ...config,
    };
  }

  /**
   * 设置全局日志级别
   */
  static setGlobalLevel(level: LogLevel): void {
    Logger.globalLevel = level;
  }

  /**
   * 获取全局日志级别
   */
  static getGlobalLevel(): LogLevel {
    return Logger.globalLevel;
  }

  /**
   * 检查是否应该记录该级别
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.config.level];
  }

  /**
   * 格式化日志消息
   */
  private format(level: LogLevel, message: string, ...args: unknown[]): string {
    const parts: string[] = [];

    // 时间戳
    if (this.config.timestamps) {
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      parts.push(this.config.colors ? chalk.gray(`[${timestamp}]`) : `[${timestamp}]`);
    }

    // 日志级别
    const levelColors: Record<LogLevel, (text: string) => string> = {
      debug: chalk.blue,
      info: chalk.green,
      warn: chalk.yellow,
      error: chalk.red,
    };

    const levelStr = level.toUpperCase().padStart(5);
    parts.push(this.config.colors ? levelColors[level](`[${levelStr}]`) : `[${levelStr}]`);

    // 前缀
    if (this.config.prefix) {
      parts.push(this.config.colors ? chalk.cyan(`[${this.config.prefix}]`) : `[${this.config.prefix}]`);
    }

    // 消息
    parts.push(message);

    // 额外参数
    if (args.length > 0) {
      const argsStr = args
        .map((arg) => {
          if (typeof arg === 'object') {
            return JSON.stringify(arg, null, 2);
          }
          return String(arg);
        })
        .join(' ');
      parts.push(this.config.colors ? chalk.gray(argsStr) : argsStr);
    }

    return parts.join(' ');
  }

  /**
   * 输出日志
   */
  private log(level: LogLevel, message: string, ...args: unknown[]): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const formatted = this.format(level, message, ...args);

    switch (level) {
      case 'debug':
        console.debug(formatted);
        break;
      case 'info':
        console.info(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      case 'error':
        console.error(formatted);
        break;
    }
  }

  /**
   * 调试日志
   */
  debug(message: string, ...args: unknown[]): void {
    this.log('debug', message, ...args);
  }

  /**
   * 信息日志
   */
  info(message: string, ...args: unknown[]): void {
    this.log('info', message, ...args);
  }

  /**
   * 警告日志
   */
  warn(message: string, ...args: unknown[]): void {
    this.log('warn', message, ...args);
  }

  /**
   * 错误日志
   */
  error(message: string, ...args: unknown[]): void {
    this.log('error', message, ...args);
  }

  /**
   * 成功日志（绿色）
   */
  success(message: string, ...args: unknown[]): void {
    if (!this.shouldLog('info')) {
      return;
    }
    const formatted = this.format('info', this.config.colors ? chalk.green(message) : message, ...args);
    console.info(formatted);
  }

  /**
   * 创建子日志器
   */
  child(prefix: string): Logger {
    return new Logger(prefix, this.config);
  }
}

/**
 * 创建默认日志器
 */
export const logger = new Logger('AgentFlow');
