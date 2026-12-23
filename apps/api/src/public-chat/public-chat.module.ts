import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PublicChatController } from './public-chat.controller';
import { PublicChatMcpBridge } from './public-chat-mcp-bridge';
import { OllamaService } from './ollama.service';
import { DeepSeekService } from './deepseek.service';
import { PublicChatModelService } from './public-chat-model.service';
import { PublicChatService } from './public-chat.service';
import { PublicKnowledgeService } from './public-knowledge.service';

@Module({
  imports: [PrismaModule],
  controllers: [PublicChatController],
  exports: [PublicChatModelService],
  providers: [
    OllamaService,
    DeepSeekService,
    PublicChatModelService,
    PublicKnowledgeService,
    PublicChatMcpBridge,
    PublicChatService,
  ],
})
export class PublicChatModule {}
