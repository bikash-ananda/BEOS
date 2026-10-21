import { BadRequestException, Injectable } from '@nestjs/common';
import AdmZip from 'adm-zip';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import * as XLSX from 'xlsx';

export interface ParsedDocument {
  text: string;
  mimeType: string;
  originalName: string;
  metadata?: Record<string, unknown>;
}

type PdfParser = {
  getText(): Promise<unknown>;
  destroy(): Promise<void>;
};

type PdfParserConstructor = new (options: { data: Uint8Array }) => PdfParser;

function cellText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return String(value);
  }
  return value instanceof Date ? value.toISOString() : '';
}

function extractedPdfText(result: unknown): string {
  if (
    typeof result !== 'object' ||
    result === null ||
    !('text' in result) ||
    typeof result.text !== 'string'
  ) {
    throw new BadRequestException(
      'Unable to extract text from the PDF document',
    );
  }

  return result.text;
}

@Injectable()
export class DocumentParserService {
  async parse(
    buffer: Buffer,
    mimeType: string,
    originalName: string,
  ): Promise<ParsedDocument> {
    if (!buffer.length) {
      throw new BadRequestException('The uploaded file is empty');
    }

    const normalizedMime = mimeType.toLowerCase().trim();
    const extension = originalName.toLowerCase().split('.').pop() ?? '';

    let text: string;

    switch (normalizedMime) {
      case 'application/pdf':
        text = await this.parsePdf(buffer);
        break;

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        text = await this.parseDocx(buffer);
        break;

      case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      case 'application/vnd.ms-excel':
        text = this.parseSpreadsheet(buffer);
        break;

      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
        text = this.parsePowerPoint(buffer);
        break;

      case 'application/json':
        text = this.parseJson(buffer);
        break;

      case 'application/xml':
      case 'text/xml':
        text = this.parseText(buffer);
        break;

      default:
        if (
          normalizedMime.startsWith('text/') ||
          ['txt', 'csv', 'md'].includes(extension)
        ) {
          text = this.parseText(buffer);
        } else {
          throw new BadRequestException(
            `Unsupported knowledge document type: ${normalizedMime}`,
          );
        }
    }

    const cleaned = this.cleanText(text);

    if (!cleaned) {
      throw new BadRequestException(
        'The document does not contain readable text',
      );
    }

    return {
      text: cleaned,
      mimeType: normalizedMime,
      originalName,
      metadata: {
        extension,
        characterCount: cleaned.length,
      },
    };
  }

  private parseText(buffer: Buffer): string {
    try {
      return new TextDecoder('utf-8', {
        fatal: true,
      }).decode(buffer);
    } catch {
      throw new BadRequestException('Text document is not valid UTF-8');
    }
  }

  private parseJson(buffer: Buffer): string {
    const text = this.parseText(buffer);

    try {
      const value = JSON.parse(text) as unknown;
      const formatted = JSON.stringify(value, null, 2);
      if (typeof formatted !== 'string') {
        throw new BadRequestException('The JSON document is invalid');
      }

      return formatted;
    } catch {
      throw new BadRequestException('The JSON document is invalid');
    }
  }

  private async parsePdf(buffer: Buffer): Promise<string> {
    const parser = new (PDFParse as PdfParserConstructor)({
      data: new Uint8Array(buffer),
    });

    try {
      return extractedPdfText(await parser.getText());
    } catch {
      throw new BadRequestException(
        'Unable to extract text from the PDF document',
      );
    } finally {
      await parser.destroy();
    }
  }

  private async parseDocx(buffer: Buffer): Promise<string> {
    try {
      const result = await mammoth.extractRawText({
        buffer,
      });

      return result.value;
    } catch {
      throw new BadRequestException(
        'Unable to extract text from the DOCX document',
      );
    }
  }

  private parseSpreadsheet(buffer: Buffer): string {
    try {
      const workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellDates: true,
      });

      const sections: string[] = [];

      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
          raw: false,
        });

        sections.push(`SHEET: ${sheetName}`);

        for (const row of rows) {
          const values = row
            .map((value) => cellText(value).trim())
            .filter(Boolean);

          if (values.length) {
            sections.push(values.join(' | '));
          }
        }

        sections.push('');
      }

      return sections.join('\n');
    } catch {
      throw new BadRequestException(
        'Unable to extract text from the spreadsheet',
      );
    }
  }

  private parsePowerPoint(buffer: Buffer): string {
    try {
      const zip = new AdmZip(buffer);
      const entries = zip
        .getEntries()
        .filter(
          (entry) =>
            !entry.isDirectory &&
            /^ppt\/slides\/slide\d+\.xml$/i.test(entry.entryName),
        )
        .sort((a, b) =>
          a.entryName.localeCompare(b.entryName, undefined, { numeric: true }),
        );

      const slides: string[] = [];

      for (const [index, entry] of entries.entries()) {
        const xml = entry.getData().toString('utf8');

        const text = Array.from(xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g))
          .map((match) => this.decodeXml(match[1]))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (text) {
          slides.push(`SLIDE ${index + 1}\n${text}`);
        }
      }

      return slides.join('\n\n');
    } catch {
      throw new BadRequestException(
        'Unable to extract text from the PowerPoint document',
      );
    }
  }

  private decodeXml(value: string): string {
    return value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, code: string) =>
        String.fromCodePoint(Number(code)),
      )
      .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
        String.fromCodePoint(parseInt(code, 16)),
      );
  }

  private cleanText(value: string): string {
    return value
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
