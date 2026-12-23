import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from './products.service';

const reviewer: AuthenticatedUser = {
  id: 'manager-1',
  email: 'manager@example.com',
  fullName: 'Catalogue Manager',
  branch: null,
  department: null,
  roles: ['Manager'],
  permissions: ['products.read', 'products.write', 'products.manage'],
  sessionFamilyId: 'session-1',
};

describe('Master part candidate workflow', () => {
  it('refuses to link an unverified manufacturer candidate', async () => {
    const candidate = {
      id: 'candidate-1',
      verificationStatus: 'PENDING',
      linkedProductId: null,
    };
    const findUnique = jest.fn().mockResolvedValue(candidate);
    const transaction = jest.fn();
    const prisma = {
      masterPartCandidate: { findUnique },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    await expect(
      service.linkMasterPartCandidate(reviewer, 'candidate-1', 'product-1'),
    ).rejects.toThrow('Only verified master part candidates can be linked');
    expect(transaction).not.toHaveBeenCalled();
  });

  it('links verified technical data without changing price or stock records', async () => {
    const candidate = {
      id: 'candidate-2',
      manufacturer: 'Espressif Systems',
      mpn: 'ESP32-WROOM-32E',
      brand: 'Espressif',
      model: 'ESP32-WROOM-32E',
      name: 'ESP32-WROOM-32E',
      description: 'Wi-Fi and Bluetooth module',
      imageUrl: 'https://assets.example.test/esp32.jpg',
      sourceUrl: 'https://www.espressif.com/products/modules/esp32',
      licenceStatus: 'UNKNOWN',
      specifications: { wifi: '802.11 b/g/n' },
      verificationStatus: 'VERIFIED',
      linkedProductId: null,
    };
    const product = {
      id: 'product-1',
      manufacturer: null,
      brand: null,
      mpn: null,
      model: null,
      description: null,
      imageUrl: null,
      specifications: null,
      unitPrice: '500',
      costPrice: '350',
    };
    const productUpdate = jest.fn().mockResolvedValue(product);
    const candidateUpdate = jest.fn().mockResolvedValue({});
    const findCandidate = jest.fn().mockResolvedValue(candidate);
    const findProduct = jest.fn().mockResolvedValue(product);
    const tx = {
      product: { update: productUpdate },
      masterPartCandidate: { update: candidateUpdate },
    };
    const transaction = jest.fn(
      (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );
    const record = jest.fn().mockResolvedValue(undefined);
    const prisma = {
      masterPartCandidate: { findUnique: findCandidate },
      product: { findUnique: findProduct },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(
      prisma,
      { record } as unknown as AuditService,
    );

    const result = await service.linkMasterPartCandidate(
      reviewer,
      'candidate-2',
      'product-1',
    );

    expect(result).toEqual({
      candidateId: 'candidate-2',
      productId: 'product-1',
      imageApplied: false,
    });
    const updateData = (
      productUpdate.mock.calls as unknown as Array<
        [{ data: Record<string, unknown> }]
      >
    )[0][0].data;
    expect(updateData).toMatchObject({
      manufacturer: 'Espressif Systems',
      brand: 'Espressif',
      mpn: 'ESP32-WROOM-32E',
      model: 'ESP32-WROOM-32E',
    });
    expect(updateData).not.toHaveProperty('unitPrice');
    expect(updateData).not.toHaveProperty('costPrice');
    expect(updateData).not.toHaveProperty('stocks');
    expect(candidateUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { linkedProductId: 'product-1', verificationStatus: 'LINKED' },
      }),
    );
  });
});
