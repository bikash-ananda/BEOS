import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../auth/auth-user";
import { CreateKnowledgeDocumentDto } from "./dto/create-document.dto";
import { IngestKnowledgeFileDto } from "./dto/ingest-knowledge-file.dto";
import { SearchKnowledgeDto } from "./dto/search-knowledge.dto";
import { KnowledgeService } from "./knowledge.service";
import { RetrievalService } from "./rag/retrieval.service";

@Controller("knowledge")
export class KnowledgeController {
  constructor(
    private readonly knowledge: KnowledgeService,
    private readonly retrieval: RetrievalService,
  ) {}

  @Post("documents")
  async createDocument(
    @Body() dto: CreateKnowledgeDocumentDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.knowledge.createDocument(dto, user?.id);
  }

  @Post("documents/from-file/:fileId")
  async createDocumentFromFile(
    @Param("fileId") fileId: string,
    @Body() dto: IngestKnowledgeFileDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.knowledge.createDocumentFromFile(
      fileId,
      dto,
      user?.id,
    );
  }

  @Get("documents")
  async listDocuments(
    @Query("language") language?: SearchKnowledgeDto["language"],
    @Query("publicOnly") publicOnly?: string,
  ) {
    return this.knowledge.listDocuments({
      language,
      publicOnly: publicOnly === "true",
    });
  }

  @Get("documents/:id")
  async getDocument(@Param("id") id: string) {
    return this.knowledge.getDocument(id);
  }

  @Delete("documents/:id")
  async deleteDocument(@Param("id") id: string) {
    return this.knowledge.deleteDocument(id);
  }

  @Post("search")
  async search(@Body() dto: SearchKnowledgeDto) {
    return this.retrieval.search({
      query: dto.query,
      language: dto.language,
      limit: dto.limit,
      publicOnly: dto.publicOnly,
    });
  }
}
