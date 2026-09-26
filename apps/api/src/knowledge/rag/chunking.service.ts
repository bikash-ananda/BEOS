import { Injectable } from "@nestjs/common";

export interface TextChunk {
  content: string;
  index: number;
}

@Injectable()
export class ChunkingService {
  private readonly maxCharacters = 1800;
  private readonly overlapCharacters = 250;

  split(text: string): TextChunk[] {
    const normalized = text
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (!normalized) {
      return [];
    }

    if (normalized.length <= this.maxCharacters) {
      return [{ content: normalized, index: 0 }];
    }

    const chunks: TextChunk[] = [];
    let start = 0;
    let index = 0;

    while (start < normalized.length) {
      let end = Math.min(
        start + this.maxCharacters,
        normalized.length,
      );

      if (end < normalized.length) {
        const paragraphBreak = normalized.lastIndexOf(
          "\n\n",
          end,
        );

        const sentenceBreak = normalized.lastIndexOf(
          ". ",
          end,
        );

        const spaceBreak = normalized.lastIndexOf(
          " ",
          end,
        );

        if (paragraphBreak > start + 700) {
          end = paragraphBreak;
        } else if (sentenceBreak > start + 700) {
          end = sentenceBreak + 1;
        } else if (spaceBreak > start + 700) {
          end = spaceBreak;
        }
      }

      const content = normalized
        .slice(start, end)
        .trim();

      if (content) {
        chunks.push({
          content,
          index,
        });

        index += 1;
      }

      if (end >= normalized.length) {
        break;
      }

      start = Math.max(
        end - this.overlapCharacters,
        start + 1,
      );
    }

    return chunks;
  }
}
