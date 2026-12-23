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

  it('validates common semiconductor, connector, relay and motor-driver categories', () => {
    expect(() =>
      validateProductSpecifications('Transistor', {
        transistorType: 'BJT',
        polarity: 'NPN',
        collectorEmitterVoltage: '40 V',
        collectorCurrent: '600 mA',
        package: 'TO-92',
      }),
    ).not.toThrow();

    expect(() =>
      validateProductSpecifications('Integrated Circuit', {
        function: 'Dual op amp',
        supplyVoltage: '3–36 V',
        package: 'SOIC-8',
      }),
    ).not.toThrow();

    expect(() =>
      validateProductSpecifications('Connector', {
        connectorType: 'JST-XH',
        pinCount: 4,
        pitch: '2.5 mm',
        ratedCurrent: '3 A',
      }),
    ).not.toThrow();

    expect(() =>
      validateProductSpecifications('Relay', {
        relayType: 'Electromechanical',
        coilVoltage: '5 V',
        contactCurrent: '10 A',
      }),
    ).not.toThrow();

    expect(() =>
      validateProductSpecifications('Motor Driver', {
        driverType: 'H-bridge',
        motorChannels: 2,
        continuousCurrentPerChannel: '1.2 A',
        interface: ['PWM', 'DIR'],
      }),
    ).not.toThrow();
  });

  it('rejects invalid category-specific ratings without requiring every draft field', () => {
    expect(() =>
      validateProductSpecifications('LED', {
        forwardCurrent: 0,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateProductSpecifications('Development Board', {
        interfaces: ['UART', 3],
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateProductSpecifications('Connector', {
        pinCount: -2,
      }),
    ).toThrow(BadRequestException);
  });
});
