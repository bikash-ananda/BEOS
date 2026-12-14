/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-unsafe-assignment, prettier/prettier */
import { NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { FilesService } from '../files/files.service';
import type { FileStorage } from '../files/file-storage';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductDocumentTypeDto } from './dto/product-document.dto';
import { ProductDocumentsService } from './product-documents.service';

const user: AuthenticatedUser = {
  id: 'staff-1',
  email: 'engineer@example.com',
  fullName: 'Engineer',
  branch: null,
  department: null,
  roles: ['Engineer'],
  permissions: [
    'products.read',
    'products.write',
    'products.manage',
    'files.read',
  ],
  sessionFamilyId: 'session-1',
};

describe('ProductDocumentsService', () => {
  it('attaches a readable file as private by default and audits the action', async () => {
    const create = jest.fn(() =>
      Promise.resolve({
        id: 'document-1',
        documentType: 'DATASHEET',
        title: 'ESP32 Datasheet',
        titleNe: null,
        locale: 'EN',
        isPublic: false,
        sortOrder: 0,
        file: {
          id: 'file-1',
          originalName: 'esp32.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
        },
      }),
    );
    const prisma = {
      product: {
        findUnique: jest.fn(() => Promise.resolve({ id: 'product-1' })),
      },
      productDocument: { create },
    } as unknown as PrismaService;
    const files = {
      assertReadable: jest.fn(() => Promise.resolve()),
    } as unknown as FilesService;
    const audit = {
      record: jest.fn(() => Promise.resolve()),
    } as unknown as AuditService;
    const service = new ProductDocumentsService(
      prisma,
      files,
      audit,
      {} as FileStorage,
    );

    const result = await service.attach(
      user,
      'product-1',
      {
        fileId: 'file-1',
        documentType: ProductDocumentTypeDto.DATASHEET,
        title: ' ESP32 Datasheet ',
      },
      '127.0.0.1',
    );

    expect(files.assertReadable).toHaveBeenCalledWith(user, 'file-1');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productId: 'product-1',
          fileId: 'file-1',
          title: 'ESP32 Datasheet',
          isPublic: false,
        }),
      }),
    );
    expect(result.isPublic).toBe(false);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'product.document_attached' }),
    );
  });

  it('lists only public documents for active and published products without exposing storage keys', async () => {
    const findMany = jest.fn(() =>
      Promise.resolve([
        {
          id: 'document-1',
          documentType: 'DATASHEET',
          title: 'ESP32 Datasheet',
          titleNe: 'ESP32 विवरण',
          locale: 'BILINGUAL',
          sortOrder: 0,
          file: { mimeType: 'application/pdf', sizeBytes: 1024 },
        },
      ]),
    );
    const prisma = {
      productDocument: { findMany },
    } as unknown as PrismaService;
    const service = new ProductDocumentsService(
      prisma,
      {} as FilesService,
      {} as AuditService,
      {} as FileStorage,
    );

    const result = await service.publicList('esp32-devkit', 'ne');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          isPublic: true,
          product: {
            slug: 'esp32-devkit',
            isActive: true,
            isPublished: true,
          },
        },
      }),
    );
    expect(result[0]).toMatchObject({
      title: 'ESP32 विवरण',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    });
    expect(JSON.stringify(result)).not.toContain('storageKey');
  });

  it('downloads only explicitly public documents attached to active published products', async () => {
    const findFirst = jest.fn(() =>
      Promise.resolve({
        title: 'Datasheet',
        titleNe: null,
        file: {
          originalName: 'device.pdf',
          storageKey: 'opaque-private-storage-key',
          mimeType: 'application/pdf',
          sizeBytes: 512,
        },
      }),
    );
    const pathFor = jest.fn(() => Promise.resolve('/private/storage/device'));
    const prisma = {
      productDocument: { findFirst },
    } as unknown as PrismaService;
    const storage = { pathFor } as unknown as FileStorage;
    const service = new ProductDocumentsService(
      prisma,
      {} as FilesService,
      {} as AuditService,
      storage,
    );

    const result = await service.publicDownload('device', 'document-1');

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'document-1',
          isPublic: true,
          product: {
            slug: 'device',
            isActive: true,
            isPublished: true,
          },
        },
      }),
    );
    expect(result).toEqual({
      filename: 'device.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 512,
      path: '/private/storage/device',
    });
    expect(result).not.toHaveProperty('storageKey');
  });

  it('does not download private or unpublished product documents', async () => {
    const findFirst = jest.fn(() => Promise.resolve(null));
    const prisma = {
      productDocument: { findFirst },
    } as unknown as PrismaService;
    const service = new ProductDocumentsService(
      prisma,
      {} as FilesService,
      {} as AuditService,
      { pathFor: jest.fn() } as unknown as FileStorage,
    );

    await expect(
      service.publicDownload('device', 'private-document'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
  it('hides staff documents when the attached file is outside the user file scope', async () => {
    const findMany = jest.fn(() =>
      Promise.resolve([
        {
          id: 'document-private',
          file: { id: 'file-out-of-scope' },
        },
      ]),
    );
    const prisma = {
      product: {
        findUnique: jest.fn(() => Promise.resolve({ id: 'product-1' })),
      },
      productDocument: { findMany },
    } as unknown as PrismaService;
    const files = {
      assertReadable: jest.fn(() =>
        Promise.reject(new NotFoundException('File not found')),
      ),
    } as unknown as FilesService;
    const service = new ProductDocumentsService(
      prisma,
      files,
      {} as AuditService,
      {} as FileStorage,
    );

    const result = await service.listForStaff(user, 'product-1');

    expect(files.assertReadable).toHaveBeenCalledWith(user, 'file-out-of-scope');
    expect(result).toEqual([]);
  });

});
