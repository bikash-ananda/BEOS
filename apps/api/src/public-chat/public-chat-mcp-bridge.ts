import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PublicKnowledgeService } from './public-knowledge.service';
import type { PublicKnowledgeSource } from './public-knowledge.service';
import { createPublicChatMcpServer } from './public-chat-mcp';

@Injectable()
export class PublicChatMcpBridge implements OnModuleInit, OnModuleDestroy {
  private readonly client = new Client({
    name: 'mitra-public-chat-agent',
    version: '1.0.0',
  });
  private connected = false;

  constructor(private readonly knowledge: PublicKnowledgeService) {}

  async onModuleInit() {
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    const server = createPublicChatMcpServer((query, language) =>
      this.knowledge.search(query, language),
    );
    await Promise.all([
      this.client.connect(clientTransport),
      server.connect(serverTransport),
    ]);
    this.connected = true;
  }

  async onModuleDestroy() {
    if (this.connected) await this.client.close();
  }

  async searchPublicKnowledge(
    query: string,
    language: string,
  ): Promise<PublicKnowledgeSource[]> {
    if (!this.connected) {
      throw new ServiceUnavailableException('The assistant is starting up.');
    }
    const result = await this.client.callTool({
      name: 'search_public_company_knowledge',
      arguments: { query, language },
    });
    if (result.isError) {
      throw new ServiceUnavailableException('Public company search failed.');
    }
    const content = result.content;
    const textBlock = Array.isArray(content)
      ? content.find(
          (block): block is { type: 'text'; text: string } =>
            typeof block === 'object' &&
            block !== null &&
            (block as { type?: unknown }).type === 'text' &&
            typeof (block as { text?: unknown }).text === 'string',
        )
      : undefined;
    const text = textBlock?.text;
    if (!text) return [];
    try {
      return JSON.parse(text) as PublicKnowledgeSource[];
    } catch {
      throw new ServiceUnavailableException('Public company search failed.');
    }
  }
}
