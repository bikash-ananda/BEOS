import { selectAgentDelegates } from './agents.module';
import { PERMISSION_KEYS } from '../rbac/permissions';

describe('Mitra agent delegation', () => {
  it('routes a BOM and stock sourcing request to permitted specialist agents', () => {
    const permissions = [
      PERMISSION_KEYS.productsRead,
      PERMISSION_KEYS.inventoryRead,
      PERMISSION_KEYS.procurementRead,
    ];

    expect(
      selectAgentDelegates(
        'Prepare a BOM for ESP32 parts, check stock and supplier options',
        permissions,
      ),
    ).toEqual([
      'product-discovery',
      'bom',
      'procurement',
      'inventory',
    ]);
  });

  it('does not delegate to specialists whose data permissions are missing', () => {
    expect(
      selectAgentDelegates('Check stock availability and supplier options', []),
    ).toEqual([]);
  });

  it('limits the number of delegated agents for predictable cost and latency', () => {
    const permissions = Object.values(PERMISSION_KEYS);
    const delegates = selectAgentDelegates(
      'Product BOM, engineering design, stock, supplier purchase and pricing',
      permissions,
    );

    expect(delegates).toHaveLength(4);
  });
});
