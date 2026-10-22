import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth-user';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { CreateKnowledgeDocumentDto } from './dto/create-document.dto';
import { IngestKnowledgeFileDto } from './dto/ingest-knowledge-file.dto';
import { SearchKnowledgeDto } from './dto/search-knowledge.dto';
import { KnowledgeService } from './knowledge.service';
import { RetrievalService } from './rag/retrieval.service';

@Controller('knowledge')
export class KnowledgeController {
  constructor(
    private readonly knowledge: KnowledgeService,
    private readonly retrieval: RetrievalService,
  ) {}

  @RequirePermissions(PERMISSION_KEYS.knowledgeManage)
  @Post('documents')
  async createDocument(
    @Body() dto: CreateKnowledgeDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.knowledge.createDocument(dto, user);
  }

  @RequirePermissions(PERMISSION_KEYS.knowledgeManage)
  @Post('documents/from-file/:fileId')
  async createDocumentFromFile(
    @Param('fileId') fileId: string,
    @Body() dto: IngestKnowledgeFileDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.knowledge.createDocumentFromFile(fileId, dto, user);
  }

  @RequirePermissions(PERMISSION_KEYS.knowledgeRead)
  @Get('documents')
  async listDocuments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language') language?: SearchKnowledgeDto['language'],
    @Query('publicOnly') publicOnly?: string,
  ) {
    return this.knowledge.listDocuments(user, {
      language,
      publicOnly: publicOnly === 'true',
    });
  }

  @RequirePermissions(PERMISSION_KEYS.knowledgeRead)
  @Get('documents/:id')
  async getDocument(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.knowledge.getDocument(id, user);
  }

  @RequirePermissions(PERMISSION_KEYS.knowledgeManage)
  @Delete('documents/:id')
  async deleteDocument(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.knowledge.deleteDocument(id, user);
  }

  @RequirePermissions(PERMISSION_KEYS.knowledgeRead)
  @Post('search')
  async search(
    @Body() dto: SearchKnowledgeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.retrieval.search({
      query: dto.query,
      language: dto.language,
      limit: dto.limit,
      publicOnly: dto.publicOnly,
      canReadAll: user.permissions.includes(PERMISSION_KEYS.knowledgeManage),
      branchId: user.branch?.id,
      departmentId: user.department?.id,
    });
  }
}
