import { Controller, Get, Param, Query } from '@nestjs/common';
import { ProductListQueryDto } from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('catalogue/products')
export class PublicProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query() query: ProductListQueryDto) {
    return this.products.publicList(query);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.products.publicGet(slug);
  }
}
