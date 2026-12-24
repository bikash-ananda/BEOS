import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { SupplierCatalogueQueryDto } from './dto/supplier-catalogue.dto';
import { SupplierCatalogueService } from './supplier-catalogue.service';

@Controller('products/supplier-offers')
@RequirePermissions(PERMISSION_KEYS.productsCatalogueManage)
export class SupplierCatalogueController {
  constructor(private readonly suppliers: SupplierCatalogueService) {}

  @Get()
  lookup(@Query() query: SupplierCatalogueQueryDto) {
    return this.suppliers.lookup(query);
  }
}
