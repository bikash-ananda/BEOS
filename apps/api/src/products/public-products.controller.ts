import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { ProductListQueryDto } from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('catalogue/products')
@Public()
export class PublicProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query() query: ProductListQueryDto) {
    return this.products.publicList(query);
  }

  @Get(':slug')
  get(@Param('slug') slug: string, @Query() query: ProductListQueryDto) {
    return this.products.publicGet(slug, query.lang ?? 'en');
  }
}
