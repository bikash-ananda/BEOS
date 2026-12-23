import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { IdentitySeedService } from './identity-seed.service';
import { PERMISSION_KEYS, SYSTEM_ROLES } from './permissions';

describe('IdentitySeedService bootstrapAdmin', () => {
  it('reserves the Super Admin role for the designated administrator email', async () => {
    const service = new IdentitySeedService({} as PrismaService);

    await expect(
      service.bootstrapAdmin({
        email: 'other-admin@example.test',
        fullName: 'Other Admin',
        password: 'Test-Password-2026!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('Mitra commerce role permissions', () => {
  const role = (name: string) =>
    SYSTEM_ROLES.find((item) => item.name === name);

  it('limits Storekeeper to operational inventory access without purchase approval', () => {
    const permissions = role('Storekeeper')?.permissions ?? [];
    expect(permissions).toContain(PERMISSION_KEYS.productsRead);
    expect(permissions).toContain(PERMISSION_KEYS.productsWrite);
    expect(permissions).toContain(PERMISSION_KEYS.productsCatalogueManage);
    expect(permissions).toContain(PERMISSION_KEYS.inventoryRead);
    expect(permissions).toContain(PERMISSION_KEYS.inventoryWrite);
    expect(permissions).toContain(PERMISSION_KEYS.procurementRead);
    expect(permissions).not.toContain(PERMISSION_KEYS.procurementApprove);
    expect(permissions).not.toContain(PERMISSION_KEYS.inventoryManage);
  });

  it('gives Inventory Manager catalogue correction and visibility controls', () => {
    const permissions = role('Inventory Manager')?.permissions ?? [];
    expect(permissions).toContain(PERMISSION_KEYS.productsRead);
    expect(permissions).toContain(PERMISSION_KEYS.productsWrite);
    expect(permissions).toContain(PERMISSION_KEYS.productsCatalogueManage);
    expect(permissions).not.toContain(PERMISSION_KEYS.productsManage);
  });

  it('separates procurement approval from routine inventory receiving', () => {
    const permissions = role('Procurement Manager')?.permissions ?? [];
    expect(permissions).toContain(PERMISSION_KEYS.procurementWrite);
    expect(permissions).toContain(PERMISSION_KEYS.procurementApprove);
    expect(permissions).toContain(PERMISSION_KEYS.inventoryRead);
    expect(permissions).not.toContain(PERMISSION_KEYS.inventoryManage);
  });

  it('allows Sales to read orders without changing fulfilment status', () => {
    const permissions = role('Sales')?.permissions ?? [];
    expect(permissions).toContain(PERMISSION_KEYS.ordersRead);
    expect(permissions).not.toContain(PERMISSION_KEYS.ordersManage);
  });

  it('keeps payment confirmation under accounting approval', () => {
    const permissions = role('Accountant')?.permissions ?? [];
    expect(permissions).toContain(PERMISSION_KEYS.accountingApprove);
    expect(permissions).toContain(PERMISSION_KEYS.ordersRead);
    expect(permissions).not.toContain(PERMISSION_KEYS.ordersManage);
  });
});


describe('AI agent workspace permissions', () => {
  it('registers agents.use as a system permission', () => {
    const { SYSTEM_PERMISSIONS } = require('./permissions') as typeof import('./permissions');
    expect(SYSTEM_PERMISSIONS.map(({ key }) => key)).toContain(PERMISSION_KEYS.agentsUse);
  });

  it('grants AI workspace entry to all standard employee and operations roles', () => {
    for (const role of SYSTEM_ROLES) {
      expect(role.permissions).toContain(PERMISSION_KEYS.agentsUse);
    }
  });
});
