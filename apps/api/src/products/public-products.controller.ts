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

  @Get('sitemap.xml')
  async sitemap(@Res({ passthrough: true }) response: Response) {
    const products = await this.products.publicSitemap();
    const escapeXml = (value: string) =>
      value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const entries = products.flatMap((product) =>
      (['en', 'ne'] as const).map((lang) => {
        const url = `https://shop.mitrasolution.com.np/${lang}/store/product?slug=${encodeURIComponent(product.slug)}`;
        const alternate = (other: 'en' | 'ne') =>
          `    <xhtml:link rel="alternate" hreflang="${other}" href="${escapeXml(`https://shop.mitrasolution.com.np/${other}/store/product?slug=${encodeURIComponent(product.slug)}`)}" />`;
        return `  <url>\\n    <loc>${escapeXml(url)}</loc>\\n${alternate('en')}\\n${alternate('ne')}\\n    <lastmod>${product.updatedAt.toISOString()}</lastmod>\\n  </url>`;
      }),
    );
    response.set({
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, s-maxage=900',
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\\n${entries.join('\\n')}\\n</urlset>\\n`;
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
    const file = await this.documents.publicDownload(slug, documentId);
    const fallback = file.filename
      .replace(/[^\x20-\x7e]/g, '_')
      .replace(/["\\]/g, '_');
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
