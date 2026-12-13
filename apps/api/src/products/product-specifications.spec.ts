import { BadRequestException } from '@nestjs/common';
import { validateProductSpecifications } from './product-specifications';

describe('validateProductSpecifications', () => {
  it('accepts known scalar electrical values and manufacturer extension fields', () => {
    expect(() =>
      validateProductSpecifications('MOSFET', {
        channelType: 'N-channel',
        drainSourceVoltage: '60 V',
        continuousCurrent: 30,
        rdsOn: '22 mΩ',
        package: 'TO-220',
        manufacturerAttributes: { series: 'IRLZ' },
      }),
    ).not.toThrow();
  });

  it('rejects invalid numeric values for known electrical ratings', () => {
    expect(() =>
      validateProductSpecifications('MOSFETs', {
        drainSourceVoltage: -60,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects non-positive numeric values supplied as unit-bearing strings', () => {
    expect(() =>
      validateProductSpecifications('Resistor', {
        resistance: '-10 Ω',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects non-finite numeric strings', () => {
    expect(() =>
      validateProductSpecifications('Resistor', {
        resistance: 'Infinity Ω',
      }),
    ).toThrow(BadRequestException);
  });

  it('validates interface lists without blocking unknown categories', () => {
    expect(() =>
      validateProductSpecifications('Sensors', {
        interface: ['I2C', 'UART'],
      }),
    ).not.toThrow();

    expect(() =>
      validateProductSpecifications('Sensors', {
        interface: ['I2C', 42],
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateProductSpecifications('Custom Assembly', {
        vendorPayload: { custom: true },
      }),
    ).not.toThrow();
  });

  it('allows incomplete draft specifications', () => {
    expect(() =>
      validateProductSpecifications('Resistor', {
        resistance: '10 kΩ',
      }),
    ).not.toThrow();
  });
});
