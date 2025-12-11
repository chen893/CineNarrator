import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { LLMConfig } from '@/types/settings';

export function createChatModel(config: LLMConfig): BaseChatModel {
  const { provider, model, apiKey, baseUrl, temperature, maxTokens } = config;

  switch (provider) {
    case 'openai':
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });
    case 'anthropic':
      return new ChatAnthropic({
        modelName: model,
        anthropicApiKey: apiKey,
        temperature,
        maxTokens,
      });
    case 'deepseek':
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: { baseURL: baseUrl || 'https://api.deepseek.com/v1' },
      });
    case 'qwen':
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: {
          baseURL: baseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        },
      });
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

export async function testConnection(config: LLMConfig): Promise<{
  success: boolean;
  error?: string;
  latency?: number;
}> {
  try {
    const start = Date.now();
    const model = createChatModel(config);
    await model.invoke([{ role: 'user', content: 'Hello' }]);
    return { success: true, latency: Date.now() - start };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

