import { Module } from "@nestjs/common";
import { FilesModule } from "../files/files.module";
import { KnowledgeController } from "./knowledge.controller";
import { KnowledgeService } from "./knowledge.service";
import { ChunkingService } from "./rag/chunking.service";
import { RetrievalService } from "./rag/retrieval.service";
import { RagService } from "./rag/rag.service";
import { DocumentParserService } from "./ingestion/document-parser.service";
import { DocumentIngestionService } from "./ingestion/document-ingestion.service";

@Module({
  imports: [FilesModule],

  controllers: [
    KnowledgeController,
  ],

  providers: [
    KnowledgeService,
    ChunkingService,
    RetrievalService,
    RagService,
    DocumentParserService,
    DocumentIngestionService,
  ],

  exports: [
    KnowledgeService,
    ChunkingService,
    RetrievalService,
    RagService,
    DocumentParserService,
    DocumentIngestionService,
  ],
})
export class KnowledgeModule {}
