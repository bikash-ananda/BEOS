import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { ProductsController } from './products.controller';
import { PublicProductsController } from './public-products.controller';
import { ProductDocumentsService } from './product-documents.service';
import { ProductsService } from './products.service';
import { CatalogueSyncController } from './catalogue-sync.controller';
import { CatalogueSyncService } from './catalogue-sync.service';
import { SupplierCatalogueController } from './supplier-catalogue.controller';
import { SupplierCatalogueService } from './supplier-catalogue.service';
import { SupabaseCandidateImportService } from './supabase-candidate-import.service';

@Module({
  imports: [AuditModule, FilesModule],
  controllers: [
    CatalogueSyncController,
    SupplierCatalogueController,
    ProductsController,
    PublicProductsController,
  ],
  providers: [
    ProductsService,
    ProductDocumentsService,
    CatalogueSyncService,
    SupplierCatalogueService,
    SupabaseCandidateImportService,
  ],
  exports: [ProductsService, ProductDocumentsService],
})
export class ProductsModule {}
