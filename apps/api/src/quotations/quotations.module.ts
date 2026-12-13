import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { BadRequestException, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, Body, Req } from '@nestjs/common';
import { Prisma, QuotationStatus } from '@prisma/client';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AuditModule } from '../audit/audit.module';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSION_KEYS } from '../rbac/permissions';

class QuotationItemDto {
  @IsOptional() @IsString() @MaxLength(64) productId?: string;
  @IsOptional() @IsString() @MaxLength(80) sku?: string;
  @IsString() @MinLength(2) @MaxLength(500) description!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(1000000) quantity!: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) unitPrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100) discountPercent?: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100) taxPercent?: number;
}
class CreateQuotationDto {
  @IsString() @MinLength(1) @MaxLength(64) customerId!: string;
  @IsOptional() @IsString() @MaxLength(64) enquiryId?: string;
  @IsOptional() @IsIn(['NPR','USD','EUR','INR']) currency = 'NPR';
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsString() @MaxLength(5000) terms?: string;
  @IsOptional() @IsString() @MaxLength(3000) notes?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => QuotationItemDto) items!: QuotationItemDto[];
}
class UpdateQuotationDto {
  @IsOptional() @IsDateString() validUntil?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) terms?: string | null;
  @IsOptional() @IsString() @MaxLength(3000) notes?: string | null;
  @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => QuotationItemDto) items?: QuotationItemDto[];
}
class QuotationListQueryDto {
  @IsOptional() @IsEnum(QuotationStatus) status?: QuotationStatus;
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
}
function calculateLine(i:{quantity:number;unitPrice:Prisma.Decimal;discountPercent:Prisma.Decimal;taxPercent:Prisma.Decimal}) {
  const lineSubtotal=i.unitPrice.mul(i.quantity).toDecimalPlaces(2);
  const discountAmount=lineSubtotal.mul(i.discountPercent).div(100).toDecimalPlaces(2);
  const taxable=lineSubtotal.sub(discountAmount);
  const taxAmount=taxable.mul(i.taxPercent).div(100).toDecimalPlaces(2);
  return {lineSubtotal,discountAmount,taxAmount,lineTotal:taxable.add(taxAmount).toDecimalPlaces(2)};
}
const include = {
  customer:{select:{id:true,name:true,email:true,phone:true,city:true,country:true}},
  enquiry:{select:{id:true,name:true,email:true,company:true,need:true}},
  createdBy:{select:{id:true,fullName:true,email:true}},
  approvedBy:{select:{id:true,fullName:true,email:true}},
  items:true,
} satisfies Prisma.QuotationInclude;
type Tx = Prisma.TransactionClient;

@Injectable()
class QuotationsService {
  constructor(private readonly prisma:PrismaService, private readonly audit:AuditService) {}
  async list(q:QuotationListQueryDto) {
    const s=q.search?.trim();
    const where:Prisma.QuotationWhereInput={...(q.status?{status:q.status}:{}),...(s?{OR:[{quoteNo:{contains:s,mode:'insensitive'}},{customer:{name:{contains:s,mode:'insensitive'}}},{customer:{email:{contains:s,mode:'insensitive'}}}]}:{})};
    const [items,total]=await this.prisma.$transaction([
      this.prisma.quotation.findMany({where,include,orderBy:{createdAt:'desc'},skip:(q.page-1)*q.limit,take:q.limit}),
      this.prisma.quotation.count({where}),
    ]);
    return {items,total,page:q.page,limit:q.limit};
  }
  async get(id:string) { const q=await this.prisma.quotation.findUnique({where:{id},include}); if(!q) throw new NotFoundException('Quotation not found'); return q; }
  async create(u:AuthenticatedUser,d:CreateQuotationDto,ip?:string) {
    const currency=d.currency??'NPR';
    try {
      return await this.prisma.$transaction(async tx=>{
        const c=await tx.customer.findUnique({where:{id:d.customerId},select:{id:true,status:true}});
        if(!c||c.status!=='Active') throw new BadRequestException('Select an active customer');
        if(d.enquiryId&&!await tx.publicEnquiry.findUnique({where:{id:d.enquiryId},select:{id:true}})) throw new BadRequestException('Enquiry not found');
        const rows=await this.prepare(tx,d.items,currency);
        const totals=rows.reduce((t,x)=>({subtotal:t.subtotal.add(x.line.lineSubtotal),discountTotal:t.discountTotal.add(x.line.discountAmount),taxTotal:t.taxTotal.add(x.line.taxAmount),total:t.total.add(x.line.lineTotal)}),{subtotal:new Prisma.Decimal(0),discountTotal:new Prisma.Decimal(0),taxTotal:new Prisma.Decimal(0),total:new Prisma.Decimal(0)});
        const seq=await tx.$queryRaw<Array<{sequence:bigint}>>`SELECT nextval('quotation_number_seq') AS sequence`;
        const quoteNo=`BEOS-Q-${new Date().getFullYear()}-${String(seq[0].sequence).padStart(6,'0')}`;
        const q=await tx.quotation.create({data:{quoteNo,customerId:d.customerId,enquiryId:d.enquiryId,createdById:u.id,currency,validUntil:d.validUntil?new Date(d.validUntil):null,terms:d.terms?.trim()||null,notes:d.notes?.trim()||null,...totals,items:{create:rows.map(x=>x.data)}},include});
        await this.audit.record({action:'quotation.created',entityType:'Quotation',entityId:q.id,userId:u.id,ipAddress:ip,metadata:{quoteNo,customerId:d.customerId,itemCount:rows.length,currency,total:totals.total.toString()}},tx);
        return q;
      });
    } catch(e) { if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002') throw new ConflictException('Quotation number collision; retry'); throw e; }
  }
  async update(u:AuthenticatedUser,id:string,d:UpdateQuotationDto,ip?:string) {
    return this.prisma.$transaction(async tx=>{
      const old=await tx.quotation.findUnique({where:{id},select:{id:true,status:true,currency:true}});
      if(!old) throw new NotFoundException('Quotation not found');
      if(old.status!=='DRAFT') throw new ConflictException('Only draft quotations can be edited');
      let totals:Record<string,Prisma.Decimal>|undefined;
      if(d.items) {
        const rows=await this.prepare(tx,d.items,old.currency);
        totals=rows.reduce((t,x)=>({subtotal:t.subtotal.add(x.line.lineSubtotal),discountTotal:t.discountTotal.add(x.line.discountAmount),taxTotal:t.taxTotal.add(x.line.taxAmount),total:t.total.add(x.line.lineTotal)}),{subtotal:new Prisma.Decimal(0),discountTotal:new Prisma.Decimal(0),taxTotal:new Prisma.Decimal(0),total:new Prisma.Decimal(0)});
        await tx.quotationItem.deleteMany({where:{quotationId:id}});
        await tx.quotationItem.createMany({data:rows.map(x=>({...x.data,quotationId:id}))});
      }
      const q=await tx.quotation.update({where:{id},data:{...(d.validUntil!==undefined?{validUntil:d.validUntil?new Date(d.validUntil):null}:{}),...(d.terms!==undefined?{terms:d.terms?.trim()||null}:{}),...(d.notes!==undefined?{notes:d.notes?.trim()||null}:{}),...(totals??{})},include});
      await this.audit.record({action:'quotation.updated',entityType:'Quotation',entityId:id,userId:u.id,ipAddress:ip,metadata:{fields:Object.keys(d)}},tx);
      return q;
    });
  }
  submit(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'DRAFT','PENDING_APPROVAL',{submittedAt:new Date()},'quotation.submitted',ip);}
  approve(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'PENDING_APPROVAL','APPROVED',{approvedAt:new Date(),approvedBy:{connect:{id:u.id}}},'quotation.approved',ip);}
  reject(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'PENDING_APPROVAL','REJECTED',{},'quotation.rejected',ip);}
  markSent(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'APPROVED','SENT',{sentAt:new Date()},'quotation.marked_sent',ip);}
  accept(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'SENT','ACCEPTED',{acceptedAt:new Date()},'quotation.accepted',ip);}
  decline(u:AuthenticatedUser,id:string,ip?:string){return this.move(u,id,'SENT','REJECTED',{},'quotation.declined',ip);}
  private async move(u:AuthenticatedUser,id:string,from:QuotationStatus,to:QuotationStatus,extra:Prisma.QuotationUpdateInput,action:string,ip?:string) {
    return this.prisma.$transaction(async tx=>{
      const old=await tx.quotation.findUnique({where:{id},select:{id:true,quoteNo:true,status:true}});
      if(!old) throw new NotFoundException('Quotation not found');
      if(old.status!==from) throw new ConflictException(`Quotation must be ${from.toLowerCase()} before it can be ${to.toLowerCase()}`);
      const q=await tx.quotation.update({where:{id},data:{status:to,...extra},include});
      await this.audit.record({action,entityType:'Quotation',entityId:id,userId:u.id,ipAddress:ip,metadata:{quoteNo:old.quoteNo,from,to}},tx);
      return q;
    });
  }
  private async prepare(tx:Tx,items:QuotationItemDto[],currency:string) {
    const ids=[...new Set(items.flatMap(i=>i.productId?[i.productId]:[]))];
    const ps=ids.length?await tx.product.findMany({where:{id:{in:ids},isActive:true}}):[];
    const map=new Map(ps.map(p=>[p.id,p]));
    return items.map(i=>{
      const p=i.productId?map.get(i.productId):undefined;
      if(i.productId&&!p) throw new BadRequestException('One or more selected products are unavailable');
      if(p&&p.currency!==currency) throw new BadRequestException(`Product ${p.sku} is priced in ${p.currency}; quotation currency must match`);
      if(!p&&i.unitPrice===undefined) throw new BadRequestException('A unit price is required for custom lines');
      const unitPrice=new Prisma.Decimal(p?p.unitPrice:i.unitPrice!);
      const discountPercent=new Prisma.Decimal(i.discountPercent??0),taxPercent=new Prisma.Decimal(i.taxPercent??0);
      const line=calculateLine({quantity:i.quantity,unitPrice,discountPercent,taxPercent});
      return {line,data:{productId:p?.id,sku:p?.sku??i.sku?.trim()??null,description:p?.name??i.description.trim(),quantity:i.quantity,unitPrice,discountPercent,taxPercent,...line}};
    });
  }
}
@Controller('quotations')
@RequirePermissions(PERMISSION_KEYS.quotationsRead)
class QuotationsController {
  constructor(private readonly q:QuotationsService){}
  @Get() list(@Query() q:QuotationListQueryDto){return this.q.list(q);}
  @Get(':id') get(@Param('id') id:string){return this.q.get(id);}
  @Post() @RequirePermissions(PERMISSION_KEYS.quotationsWrite) create(@CurrentUser()u:AuthenticatedUser,@Body()d:CreateQuotationDto,@Req()r:Request){return this.q.create(u,d,r.ip);}
  @Patch(':id') @RequirePermissions(PERMISSION_KEYS.quotationsWrite) update(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:UpdateQuotationDto,@Req()r:Request){return this.q.update(u,id,d,r.ip);}
  @Post(':id/submit') @RequirePermissions(PERMISSION_KEYS.quotationsWrite) submit(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.submit(u,id,r.ip);}
  @Post(':id/approve') @RequirePermissions(PERMISSION_KEYS.quotationsApprove) approve(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.approve(u,id,r.ip);}
  @Post(':id/reject') @RequirePermissions(PERMISSION_KEYS.quotationsApprove) reject(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.reject(u,id,r.ip);}
  @Post(':id/mark-sent') @RequirePermissions(PERMISSION_KEYS.quotationsWrite) markSent(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.markSent(u,id,r.ip);}
  @Post(':id/accept') @RequirePermissions(PERMISSION_KEYS.quotationsManage) accept(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.accept(u,id,r.ip);}
  @Post(':id/decline') @RequirePermissions(PERMISSION_KEYS.quotationsManage) decline(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Req()r:Request){return this.q.decline(u,id,r.ip);}
}
@Module({imports:[AuditModule],controllers:[QuotationsController],providers:[QuotationsService],exports:[QuotationsService]})
export class QuotationsModule {}
