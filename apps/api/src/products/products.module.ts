import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { ProductsController } from './products.controller';
import { PublicProductsController } from './public-products.controller';
import { ProductDocumentsService } from './product-documents.service';
import { ProductsService } from './products.service';

@Module({
  imports: [AuditModule, FilesModule],
  controllers: [ProductsController, PublicProductsController],
  providers: [ProductsService, ProductDocumentsService],
  exports: [ProductsService, ProductDocumentsService],
})
export class ProductsModule {}
