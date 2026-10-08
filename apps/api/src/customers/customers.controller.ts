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
import { CustomersService } from './customers.service';
import {
  CreateCustomerDto,
  CustomerListQueryDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Controller('customers')
@RequirePermissions(PERMISSION_KEYS.customersRead)
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  list(@Query() query: CustomerListQueryDto) {
    return this.customers.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.customers.get(id);
  }

  @Post()
  @RequirePermissions(PERMISSION_KEYS.customersWrite)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateCustomerDto,
    @Req() request: Request,
  ) {
    return this.customers.create(user, input, request.ip);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSION_KEYS.customersWrite)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateCustomerDto,
    @Req() request: Request,
  ) {
    return this.customers.update(user, id, input, request.ip);
  }

  @Post(':id/deactivate')
  @RequirePermissions(PERMISSION_KEYS.customersManage)
  deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.customers.setStatus(user, id, 'Inactive', request.ip);
  }

  @Post(':id/block')
  @RequirePermissions(PERMISSION_KEYS.customersManage)
  block(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.customers.setStatus(user, id, 'Blocked', request.ip);
  }

  @Post(':id/activate')
  @RequirePermissions(PERMISSION_KEYS.customersManage)
  activate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.customers.setStatus(user, id, 'Active', request.ip);
  }
}
