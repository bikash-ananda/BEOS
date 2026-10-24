import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/environment';
import type { OllamaTurn } from './ollama.service';

type DeepSeekChatResponse = {
  choices?: { message?: { content?: unknown } }[];
};

@Injectable()
export class DeepSeekService {
  private readonly baseUrl = 'https://api.deepseek.com';
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(config: ConfigService<Environment, true>) {
    this.apiKey = config.get('DEEPSEEK_API_KEY', { infer: true });
    this.model = config.get('DEEPSEEK_CHAT_MODEL', { infer: true });
  }

  async chat(system: string, turns: OllamaTurn[]): Promise<string> {
    if (!this.apiKey) this.unavailable();

    const messages = [
      { role: 'system', content: system },
      ...turns.map(({ images, ...turn }) => ({
        ...turn,
        content: images?.length
          ? [
              { type: 'text', text: turn.content },
              ...images.map((image) => ({
                type: 'image_url',
                image_url: {
                  url: `data:${image.mimeType};base64,${image.base64}`,
                },
              })),
            ]
          : turn.content,
      })),
    ];

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${this.apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          stream: false,
          temperature: 0.2,
          max_tokens: 700,
          thinking: { type: 'disabled' },
        }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) this.unavailable();
      const result = (await response.json()) as DeepSeekChatResponse;
      const answer = result.choices?.[0]?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) this.unavailable();
      return answer.trim();
    } catch {
      this.unavailable();
    }
  }

  private unavailable(): never {
    throw new ServiceUnavailableException(
      'The assistant is temporarily unavailable. Please email or message our team instead.',
    );
  }
}
