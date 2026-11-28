import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  CreateProductDto,
  ProductListQueryDto,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('products')
@RequirePermissions(PERMISSION_KEYS.productsRead)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@Query() query: ProductListQueryDto) {
    return this.products.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.products.get(id);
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

  @Post(':id/publish')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.products.setPublished(user, id, true, request.ip);
  }

  @Post(':id/unpublish')
  @RequirePermissions(PERMISSION_KEYS.productsManage)
  unpublish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.products.setPublished(user, id, false, request.ip);
  }
}
