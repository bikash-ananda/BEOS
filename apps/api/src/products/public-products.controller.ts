import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { Public } from '../auth/decorators/public.decorator';
import { ProductDocumentsService } from './product-documents.service';
import { ProductListQueryDto } from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('catalogue/products')
@Public()
export class PublicProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly documents: ProductDocumentsService,
  ) {}

  @Get()
  list(@Query() query: ProductListQueryDto) {
    return this.products.publicList(query);
  }

  @Get(':slug/documents')
  listDocuments(
    @Param('slug') slug: string,
    @Query() query: ProductListQueryDto,
  ) {
    return this.documents.publicList(slug, query.lang ?? 'en');
  }

  @Get(':slug/documents/:documentId/download')
  async downloadDocument(
    @Param('slug') slug: string,
    @Param('documentId') documentId: string,
    @Query() query: ProductListQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.documents.publicDownload(
      slug,
      documentId,
      query.lang ?? 'en',
    );
    const fallback = file.filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    response.set({
      'Content-Type': file.mimeType,
      'Content-Length': String(file.sizeBytes),
      'Content-Disposition': `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(createReadStream(file.path));
  }

  @Get(':slug')
  get(@Param('slug') slug: string, @Query() query: ProductListQueryDto) {
    return this.products.publicGet(slug, query.lang ?? 'en');
  }
}
