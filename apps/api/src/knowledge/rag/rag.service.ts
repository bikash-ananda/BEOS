import { Injectable } from "@nestjs/common";
import { RetrievalService } from "./retrieval.service";
import type {
  KnowledgeLanguage,
  RagAnswerContext,
  RagSearchRequest,
} from "../knowledge.types";

@Injectable()
export class RagService {
  constructor(
    private readonly retrieval: RetrievalService,
  ) {}

  async buildContext(
    request: RagSearchRequest,
  ): Promise<RagAnswerContext> {
    const language: KnowledgeLanguage =
      request.language ?? "en";

    const results = await this.retrieval.search({
      ...request,
      language,
    });

    return {
      query: request.query,
      language,
      results,
    };
  }

  formatContext(context: RagAnswerContext): string {
    if (!context.results.length) {
      return "";
    }

    return context.results
      .map(
        (result, index) =>
          `[Source ${index + 1}]
Title: ${result.title ?? "Knowledge document"}
Type: ${result.sourceType ?? "knowledge"}
Content:
${result.content}`,
      )
      .join("\n\n");
  }
}
