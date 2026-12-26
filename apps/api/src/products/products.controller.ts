import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { CatalogueUploadService } from './catalogue-upload.service';
import { CatalogueEnrichmentService } from './catalogue-enrichment.service';
import { ProductImageUploadService } from './product-image-upload.service';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  CreateProductDto,
  ProductListQueryDto,
  UpdateProductDto,
  SetProductActiveDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';
import { CatalogueSyncService } from './catalogue-sync.service';
import {
  AttachProductDocumentDto,
  UpdateProductDocumentDto,
} from './dto/product-document.dto';
import { ProductDocumentsService } from './product-documents.service';
import { SupabaseCandidateImportService } from './supabase-candidate-import.service';
import {
  LinkMasterPartCandidateDto,
  MasterPartCandidateListQueryDto,
  ReviewMasterPartCandidateDto,
  UpsertMasterPartCandidateDto,
} from './dto/master-part-candidate.dto';

@Controller('products')
@RequirePermissions(PERMISSION_KEYS.productsRead)
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly documents: ProductDocumentsService,
    private readonly catalogueSync?: CatalogueSyncService,
    private readonly candidateImport?: SupabaseCandidateImportService,
    private readonly catalogueUpload?: CatalogueUploadService,
    private readonly catalogueEnrichment?: CatalogueEnrichmentService,
    private readonly productImages?: ProductImageUploadService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ProductListQueryDto,
  ) {
    return this.products.list(user, query);
  }

  @Post('master-library')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  upsertMasterPartCandidate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: UpsertMasterPartCandidateDto,
    @Req() request: Request,
  ) {
    return this.products.upsertMasterPartCandidate(user, input, request.ip);
  }

  @Patch('master-library/:candidateId/review')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  reviewMasterPartCandidate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('candidateId') candidateId: string,
    @Body() input: ReviewMasterPartCandidateDto,
    @Req() request: Request,
  ) {
    return this.products.reviewMasterPartCandidate(
      user,
      candidateId,
      input,
      request.ip,
    );
  }

  @Get('master-library')
  listMasterPartCandidates(@Query() query: MasterPartCandidateListQueryDto) {
    return this.products.listMasterPartCandidates(query);
  }

  @Post('master-library/bulk-upload')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  bulkUpload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: { originalname: string; buffer: Buffer },
    @Req() request: Request,
  ) {
    return this.catalogueUpload?.upload(user, file, request.ip);
  }

  @Post('master-library/:candidateId/image')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }),
  )
  uploadMasterPartImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('candidateId') candidateId: string,
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number } | undefined,
    @Body('sourceName') sourceName: string,
    @Body('sourceUrl') sourceUrl: string,
    @Req() request: Request,
  ) {
    return this.productImages?.upload(
      user, candidateId, file, sourceName, sourceUrl, request.ip,
    );
  }

  @Post('master-library/enrich-datasheets')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  enrichDatasheets(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit: string | undefined,
    @Query('offset') offset: string | undefined,
    @Req() request: Request,
  ) {
    return this.catalogueEnrichment?.enrichPending(
      user,
      request.ip,
      Number(limit ?? 20),
      Number(offset ?? 0),
    );
  }

  @Post('master-library/import-supabase')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  importSupabaseCandidates(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.candidateImport?.importPending(user, request.ip);
  }

  @Post('master-library/:candidateId/link')
  @RequirePermissions(PERMISSION_KEYS.productsWrite)
  linkMasterPartCandidate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('candidateId') candidateId: string,
    @Body() input: LinkMasterPartCandidateDto,
    @Req() request: Request,
  ) {
    return this.products.linkMasterPartCandidate(
      user,
      candidateId,
      input.productId,
      request.ip,
    );
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.products.get(id, user);
  }

  @Post()
  @RequirePermissions(PERMISSION_KEYS.productsWrite)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateProductDto,
    @Req() request: Request,
  ) {
    return this.products.create(user, input, request.ip);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSION_KEYS.productsWrite)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateProductDto,
    @Req() request: Request,
  ) {
    return this.products.update(user, id, input, request.ip);
  }

  @Patch(':id/active')
  @RequirePermissions(PERMISSION_KEYS.productsCatalogueManage)
  async setActive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: SetProductActiveDto,
    @Req() request: Request,
  ) {
    const result = await this.products.setActive(
      user,
      id,
      input.isActive,
      request.ip,
    );
    if (!input.isActive)
      await this.catalogueSync?.unpublishIfTracked(user, id, request.ip);
    return result;
  }

  @Post(':id/publish')
  @RequirePermissions(PERMISSION_KEYS.productsCatalogueManage)
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.products.setPublished(user, id, true, request.ip);
  }

  @Post(':id/unpublish')
  @RequirePermissions(PERMISSION_KEYS.productsCatalogueManage)
  async unpublish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    const result = await this.products.setPublished(
      user,
      id,
      false,
      request.ip,
    );
    await this.catalogueSync?.unpublishIfTracked(user, id, request.ip);
    return result;
  }

  @Get(':id/documents')
  @RequirePermissions(PERMISSION_KEYS.productsRead)
  listDocuments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.documents.listForStaff(user, id);
  }

  @Post(':id/documents')
  @RequirePermissions(PERMISSION_KEYS.productsWrite)
  attachDocument(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: AttachProductDocumentDto,
    @Req() request: Request,
  ) {
    return this.documents.attach(user, id, input, request.ip);
  }

  @Patch(':id/documents/:documentId')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  updateDocument(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Body() input: UpdateProductDocumentDto,
    @Req() request: Request,
  ) {
    return this.documents.update(user, id, documentId, input, request.ip);
  }
}
