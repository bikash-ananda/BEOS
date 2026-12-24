import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { ProductsController } from './products.controller';
import { PublicProductsController } from './public-products.controller';
import { ProductDocumentsService } from './product-documents.service';
import { ProductsService } from './products.service';
import { CatalogueSyncController } from './catalogue-sync.controller';
import { CatalogueSyncService } from './catalogue-sync.service';

@Module({
  imports: [AuditModule, FilesModule],
  controllers: [
    CatalogueSyncController,
    ProductsController,
    PublicProductsController,
  ],
  providers: [ProductsService, ProductDocumentsService, CatalogueSyncService],
  exports: [ProductsService, ProductDocumentsService],
})
export class ProductsModule {}
