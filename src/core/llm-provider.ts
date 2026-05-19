/**
 * AgentFlow CLI - LLM提供商
 * 统一封装多种LLM服务调用
 */

import axios from 'axios';
import {
  LLMProvider as LLMProviderType,
  LLMResponse,
  ConfigOptions,
} from '../types';
import { Logger } from '../utils/logger';

/**
 * LLM请求配置
 */
interface LLMRequestConfig {
  provider?: LLMProviderType;
  model?: string;
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  tools?: string[];
  responseFormat?: 'text' | 'json';
}

/**
 * LLM提供商类
 * 支持OpenAI、Anthropic、Ollama等多种提供商
 */
export class LLMProvider {
  private logger: Logger;
  private config: ConfigOptions;

  constructor(config?: Partial<ConfigOptions>) {
    this.logger = new Logger('LLMProvider');
    this.config = {
      defaultProvider: 'openai',
      defaultModel: 'gpt-4o-mini',
      timeout: 30000,
      maxRetries: 3,
      logLevel: 'info',
      ...config,
    };
  }

  /**
   * 执行LLM补全请求
   */
  async complete(config: LLMRequestConfig): Promise<LLMResponse> {
    const provider = config.provider || this.config.defaultProvider;
    const model = config.model || this.config.defaultModel;

    this.logger.debug(`使用提供商 ${provider}，模型 ${model}`);

    switch (provider) {
      case 'openai':
        return this.callOpenAI(config);
      case 'anthropic':
        return this.callAnthropic(config);
      case 'ollama':
        return this.callOllama(config);
      case 'custom':
        return this.callCustom(config);
      default:
        throw new Error(`不支持的LLM提供商: ${provider}`);
    }
  }

  /**
   * 调用OpenAI API
   */
  private async callOpenAI(config: LLMRequestConfig): Promise<LLMResponse> {
    const apiKey = this.config.openaiApiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('未配置OpenAI API密钥');
    }

    const messages: Array<{ role: string; content: string }> = [];
    if (config.systemPrompt) {
      messages.push({ role: 'system', content: config.systemPrompt });
    }
    messages.push({ role: 'user', content: config.prompt });

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: config.model || 'gpt-4o-mini',
        messages,
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens,
        response_format:
          config.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: this.config.timeout,
      }
    );

    const data = response.data;
    const choice = data.choices[0];

    return {
      content: choice.message.content,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  /**
   * 调用Anthropic API
   */
  private async callAnthropic(config: LLMRequestConfig): Promise<LLMResponse> {
    const apiKey = this.config.anthropicApiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('未配置Anthropic API密钥');
    }

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: config.model || 'claude-3-haiku-20240307',
        max_tokens: config.maxTokens || 1024,
        temperature: config.temperature ?? 0.7,
        system: config.systemPrompt,
        messages: [{ role: 'user', content: config.prompt }],
      },
      {
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        timeout: this.config.timeout,
      }
    );

    const data = response.data;
    const content = data.content[0];

    return {
      content: content.type === 'text' ? content.text : '',
      usage: {
        promptTokens: data.usage?.input_tokens || 0,
        completionTokens: data.usage?.output_tokens || 0,
        totalTokens:
          (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    };
  }

  /**
   * 调用Ollama本地模型
   */
  private async callOllama(config: LLMRequestConfig): Promise<LLMResponse> {
    const baseUrl = this.config.ollamaBaseUrl || 'http://localhost:11434';

    const prompt = config.systemPrompt
      ? `${config.systemPrompt}\n\n${config.prompt}`
      : config.prompt;

    const response = await axios.post(
      `${baseUrl}/api/generate`,
      {
        model: config.model || 'llama2',
        prompt,
        stream: false,
        options: {
          temperature: config.temperature ?? 0.7,
          num_predict: config.maxTokens,
        },
      },
      {
        timeout: this.config.timeout,
      }
    );

    const data = response.data;

    return {
      content: data.response,
      usage: {
        promptTokens: data.prompt_eval_count || 0,
        completionTokens: data.eval_count || 0,
        totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
      },
    };
  }

  /**
   * 调用自定义API端点
   */
  private async callCustom(config: LLMRequestConfig): Promise<LLMResponse> {
    const baseUrl = this.config.customBaseUrl;
    if (!baseUrl) {
      throw new Error('未配置自定义API基础URL');
    }

    const response = await axios.post(
      `${baseUrl}/v1/chat/completions`,
      {
        model: config.model,
        messages: [
          ...(config.systemPrompt
            ? [{ role: 'system', content: config.systemPrompt }]
            : []),
          { role: 'user', content: config.prompt },
        ],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens,
      },
      {
        timeout: this.config.timeout,
      }
    );

    const data = response.data;
    const choice = data.choices[0];

    return {
      content: choice.message.content,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  /**
   * 列出可用的Ollama模型
   */
  async listOllamaModels(): Promise<string[]> {
    const baseUrl = this.config.ollamaBaseUrl || 'http://localhost:11434';

    try {
      const response = await axios.get(`${baseUrl}/api/tags`, {
        timeout: 5000,
      });
      return response.data.models.map((m: { name: string }) => m.name);
    } catch {
      return [];
    }
  }

  /**
   * 检查提供商可用性
   */
  async checkAvailability(provider: LLMProviderType): Promise<boolean> {
    try {
      switch (provider) {
        case 'openai':
          return !!(this.config.openaiApiKey || process.env.OPENAI_API_KEY);
        case 'anthropic':
          return !!(this.config.anthropicApiKey || process.env.ANTHROPIC_API_KEY);
        case 'ollama': {
          const models = await this.listOllamaModels();
          return models.length > 0;
        }
        case 'custom':
          return !!this.config.customBaseUrl;
        default:
          return false;
      }
    } catch {
      return false;
    }
  }
}
