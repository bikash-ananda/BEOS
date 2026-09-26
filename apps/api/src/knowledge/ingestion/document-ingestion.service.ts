import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { readFile } from "node:fs/promises";
import { PrismaService } from "../../prisma/prisma.service";
import { FILE_STORAGE } from "../../files/file-storage";
import type { FileStorage } from "../../files/file-storage";
import {
  DocumentParserService,
  ParsedDocument,
} from "./document-parser.service";

@Injectable()
export class DocumentIngestionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parser: DocumentParserService,
    @Inject(FILE_STORAGE)
    private readonly storage: FileStorage,
  ) {}

  async ingestFile(fileId: string): Promise<ParsedDocument> {
    const file = await this.prisma.fileRecord.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        storageKey: true,
      },
    });

    if (!file) {
      throw new NotFoundException("File not found");
    }

    if (!file.storageKey) {
      throw new BadRequestException(
        "The file does not have a storage location",
      );
    }

    const path = await this.storage.pathFor(file.storageKey);
    const buffer = await readFile(path);

    return this.parser.parse(
      buffer,
      file.mimeType,
      file.originalName,
    );
  }
}

