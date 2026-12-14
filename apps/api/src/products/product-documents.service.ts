import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ProductDocumentLocale,
  ProductDocumentType,
  Prisma,
} from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { FilesService } from '../files/files.service';
import { FILE_STORAGE } from '../files/file-storage';
import type { FileStorage } from '../files/file-storage';
import { PrismaService } from '../prisma/prisma.service';
import {
  AttachProductDocumentDto,
  ProductDocumentLocaleDto,
  UpdateProductDocumentDto,
} from './dto/product-document.dto';

@Injectable()
export class ProductDocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
    private readonly audit: AuditService,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {}

  async listForStaff(user: AuthenticatedUser, productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    const documents = await this.prisma.productDocument.findMany({
      where: { productId },
      select: {
        id: true,
        documentType: true,
        title: true,
        titleNe: true,
        locale: true,
        isPublic: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        file: {
          select: {
            id: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const visibleDocuments: typeof documents = [];
    for (const document of documents) {
      try {
        await this.files.assertReadable(user, document.file.id);
        visibleDocuments.push(document);
      } catch (error) {
        if (error instanceof NotFoundException) continue;
        throw error;
      }
    }
    return visibleDocuments;
  }

  async attach(
    user: AuthenticatedUser,
    productId: string,
    input: AttachProductDocumentDto,
    ipAddress?: string,
  ) {
    await this.files.assertReadable(user, input.fileId);
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    try {
      const document = await this.prisma.productDocument.create({
        data: {
          productId,
          fileId: input.fileId,
          documentType: input.documentType as ProductDocumentType,
          title: input.title.trim(),
          titleNe: input.titleNe?.trim() || null,
          locale: (input.locale ?? ProductDocumentLocaleDto.EN) as ProductDocumentLocale,
          sortOrder: input.sortOrder ?? 0,
          isPublic: false,
        },
        select: {
          id: true,
          documentType: true,
          title: true,
          titleNe: true,
          locale: true,
          isPublic: true,
          sortOrder: true,
          file: {
            select: {
              id: true,
              originalName: true,
              mimeType: true,
              sizeBytes: true,
            },
          },
        },
      });
      await this.audit.record({
        action: 'product.document_attached',
        entityType: 'ProductDocument',
        entityId: document.id,
        userId: user.id,
        ipAddress,
        metadata: {
          productId,
          documentType: document.documentType,
          fileId: input.fileId,
        },
      });
      return document;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This file is already attached to a product',
        );
      }
      throw error;
    }
  }

  async update(
    user: AuthenticatedUser,
    productId: string,
    documentId: string,
    input: UpdateProductDocumentDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.productDocument.findFirst({
      where: { id: documentId, productId },
      select: { id: true, isPublic: true, fileId: true },
    });
    if (!existing) throw new NotFoundException('Product document not found');
    await this.files.assertReadable(user, existing.fileId);

    const document = await this.prisma.productDocument.update({
      where: { id: documentId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.titleNe !== undefined
          ? { titleNe: input.titleNe.trim() || null }
          : {}),
        ...(input.locale !== undefined
          ? { locale: input.locale as ProductDocumentLocale }
          : {}),
        ...(input.sortOrder !== undefined
          ? { sortOrder: input.sortOrder }
          : {}),
        ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
      },
      select: {
        id: true,
        documentType: true,
        title: true,
        titleNe: true,
        locale: true,
        isPublic: true,
        sortOrder: true,
        file: {
          select: {
            id: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
          },
        },
      },
    });
    await this.audit.record({
      action:
        input.isPublic === undefined
          ? 'product.document_updated'
          : input.isPublic
            ? 'product.document_published'
            : 'product.document_unpublished',
      entityType: 'ProductDocument',
      entityId: documentId,
      userId: user.id,
      ipAddress,
      metadata: {
        productId,
        fields: Object.keys(input),
        wasPublic: existing.isPublic,
        isPublic: document.isPublic,
      },
    });
    return document;
  }

  async publicList(slug: string, lang: 'en' | 'ne') {
    const documents = await this.prisma.productDocument.findMany({
      where: {
        isPublic: true,
        product: { slug, isActive: true, isPublished: true },
      },
      select: {
        id: true,
        documentType: true,
        title: true,
        titleNe: true,
        locale: true,
        sortOrder: true,
        file: { select: { mimeType: true, sizeBytes: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return documents.map(({ title, titleNe, file, ...document }) => ({
      ...document,
      title: lang === 'ne' ? titleNe || title : title,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      downloadUrl: `/api/v1/catalogue/products/${encodeURIComponent(slug)}/documents/${document.id}/download?lang=${lang}`,
    }));
  }

  async publicDownload(slug: string, documentId: string) {
    const document = await this.prisma.productDocument.findFirst({
      where: {
        id: documentId,
        isPublic: true,
        product: { slug, isActive: true, isPublished: true },
      },
      select: {
        file: {
          select: {
            originalName: true,
            storageKey: true,
            mimeType: true,
            sizeBytes: true,
          },
        },
      },
    });
    if (!document) throw new NotFoundException('Product document not found');

    return {
      filename: document.file.originalName,
      mimeType: document.file.mimeType,
      sizeBytes: document.file.sizeBytes,
      path: await this.storage.pathFor(document.file.storageKey),
    };
  }
}
