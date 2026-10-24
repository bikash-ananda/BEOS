import { Module } from '@nestjs/common';
import { AccountingWorkspaceController } from './accounting-workspace.controller';
import { AccountingWorkspaceService } from './accounting-workspace.service';

@Module({
  controllers: [AccountingWorkspaceController],
  providers: [AccountingWorkspaceService],
})
export class AccountingModule {}
