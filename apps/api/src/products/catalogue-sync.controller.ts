import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { CatalogueSyncService } from './catalogue-sync.service';

class PublishCatalogueApprovalDto {
  @IsBoolean()
  technicalReviewed!: boolean;

  @IsBoolean()
  publicationApproved!: boolean;
}

@Controller('products/catalogue-sync')
@RequirePermissions(PERMISSION_KEYS.productsCatalogueManage)
export class CatalogueSyncController {
  constructor(private readonly sync: CatalogueSyncService) {}

  @Get('jobs')
  list() {
    return this.sync.list();
  }

  @Post('publish/:candidateId')
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('candidateId') candidateId: string,
    @Body() approval: PublishCatalogueApprovalDto,
    @Req() request: Request,
  ) {
    return this.sync.publish(
      user,
      candidateId,
      approval.technicalReviewed === true &&
        approval.publicationApproved === true,
      request.ip,
    );
  }

  @Post(':productId/retry')
  retry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId') productId: string,
    @Req() request: Request,
  ) {
    return this.sync.retry(user, productId, request.ip);
  }
}
