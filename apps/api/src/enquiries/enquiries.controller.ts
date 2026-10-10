import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { EnquiriesService } from './enquiries.service';
import {
  CreateEnquiryDto,
  EnquiryListQueryDto,
  UpdateEnquiryStatusDto,
} from './enquiry.dto';

@Controller('public/enquiries')
export class PublicEnquiriesController {
  constructor(private readonly enquiries: EnquiriesService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  @Post()
  @HttpCode(202)
  receive(@Body() input: CreateEnquiryDto, @Req() request: Request) {
    return this.enquiries.receive(
      input,
      request.ip,
      request.headers['user-agent'],
    );
  }
}

@Controller('enquiries')
@RequirePermissions(PERMISSION_KEYS.enquiriesManage)
export class EnquiriesController {
  constructor(private readonly enquiries: EnquiriesService) {}

  @Get()
  list(@Query() query: EnquiryListQueryDto) {
    return this.enquiries.list(query);
  }

  @Patch(':id/status')
  setStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateEnquiryStatusDto,
    @Req() request: Request,
  ) {
    return this.enquiries.setStatus(user, id, input.status, request.ip);
  }
}
