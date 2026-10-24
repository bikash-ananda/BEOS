import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/environment';

export type OllamaTurn = {
  role: 'user' | 'assistant';
  content: string;
  images?: { base64: string; mimeType: string }[];
};

@Injectable()
export class OllamaService {
  private readonly baseUrl: string;
  private readonly chatModel: string;
  private readonly embedModel: string;

  constructor(config: ConfigService<Environment, true>) {
    this.baseUrl = config
      .get('OLLAMA_BASE_URL', { infer: true })
      .replace(/\/$/, '');
    this.chatModel = config.get('OLLAMA_CHAT_MODEL', { infer: true });
    this.embedModel = config.get('OLLAMA_EMBED_MODEL', { infer: true });
  }

  async embed(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (let offset = 0; offset < texts.length; offset += 48) {
      const response = await this.post<{
        embeddings?: unknown;
      }>(
        '/api/embed',
        { model: this.embedModel, input: texts.slice(offset, offset + 48) },
        90_000,
      );
      if (!Array.isArray(response.embeddings)) this.unavailable();
      for (const vector of response.embeddings) {
        if (
          !Array.isArray(vector) ||
          vector.length === 0 ||
          vector.some(
            (value) => typeof value !== 'number' || !Number.isFinite(value),
          )
        ) {
          this.unavailable();
        }
        vectors.push(vector as number[]);
      }
    }
    if (vectors.length !== texts.length) this.unavailable();
    return vectors;
  }

  async chat(system: string, turns: OllamaTurn[]): Promise<string> {
    const response = await this.post<{
      message?: { content?: unknown };
    }>(
      '/api/chat',
      {
        model: this.chatModel,
        stream: false,
        messages: [
          { role: 'system', content: system },
          ...turns.map(({ images, ...turn }) => ({
            ...turn,
            ...(images?.length
              ? { images: images.map((image) => image.base64) }
              : {}),
          })),
        ],
        options: { temperature: 0.2, num_predict: 700 },
      },
      120_000,
    );
    const answer = response.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) this.unavailable();
    return answer.trim();
  }

  private async post<T>(
    path: string,
    body: unknown,
    timeoutMs: number,
  ): Promise<T> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) this.unavailable();
      return (await response.json()) as T;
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
