import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/environment';
import { DeepSeekService } from './deepseek.service';
import { OllamaService, type OllamaTurn } from './ollama.service';

@Injectable()
export class PublicChatModelService {
  private readonly provider: Environment['PUBLIC_CHAT_PROVIDER'];

  constructor(
    config: ConfigService<Environment, true>,
    private readonly ollama: OllamaService,
    private readonly deepseek: DeepSeekService,
  ) {
    this.provider = config.get('PUBLIC_CHAT_PROVIDER', { infer: true });
  }

  chat(system: string, turns: OllamaTurn[]): Promise<string> {
    return this.provider === 'deepseek'
      ? this.deepseek.chat(system, turns)
      : this.ollama.chat(system, turns);
  }
}
