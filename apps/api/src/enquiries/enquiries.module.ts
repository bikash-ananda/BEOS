import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import {
  EnquiriesController,
  PublicEnquiriesController,
} from './enquiries.controller';
import { EnquiriesService } from './enquiries.service';

@Module({
  imports: [AuditModule],
  controllers: [PublicEnquiriesController, EnquiriesController],
  providers: [EnquiriesService],
})
export class EnquiriesModule {}
