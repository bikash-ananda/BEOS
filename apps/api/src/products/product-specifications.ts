import { BadRequestException } from '@nestjs/common';

type SpecificationRule = 'text' | 'value' | 'list' | 'text-or-list';

type SpecificationSchema = Record<string, SpecificationRule>;

export const PRODUCT_SPECIFICATION_SCHEMAS: ReadonlyArray<{
  category: string;
  aliases: readonly string[];
  fields: SpecificationSchema;
}> = [
  {
    category: 'Resistor',
    aliases: ['resistor'],
    fields: {
      resistance: 'value',
      tolerance: 'value',
      powerRating: 'value',
      package: 'text',
    },
  },
  {
    category: 'Capacitor',
    aliases: ['capacitor'],
    fields: {
      capacitance: 'value',
      voltageRating: 'value',
      tolerance: 'value',
      dielectric: 'text',
      package: 'text',
    },
  },
  {
    category: 'Diode',
    aliases: ['diode', 'rectifier'],
    fields: {
      forwardVoltage: 'value',
      reverseVoltage: 'value',
      currentRating: 'value',
      package: 'text',
    },
  },
  {
    category: 'MOSFET',
    aliases: ['mosfet'],
    fields: {
      channelType: 'text',
      drainSourceVoltage: 'value',
      continuousCurrent: 'value',
      rdsOn: 'value',
      package: 'text',
    },
  },
  {
    category: 'Sensor',
    aliases: ['sensor'],
    fields: {
      measurementRange: 'value',
      accuracy: 'value',
      supplyVoltage: 'value',
      interface: 'text-or-list',
    },
  },
  {
    category: 'Microcontroller',
    aliases: ['microcontroller', 'esp32', 'arduino'],
    fields: {
      chip: 'text',
      boardRevision: 'text',
      flashMemory: 'value',
      ram: 'value',
      operatingVoltage: 'value',
      interfaces: 'list',
    },
  },
  {
    category: 'Motor',
    aliases: ['motor'],
    fields: {
      motorType: 'text',
      ratedVoltage: 'value',
      ratedCurrent: 'value',
      ratedSpeed: 'value',
      torque: 'value',
    },
  },
  {
    category: 'Power Supply',
    aliases: ['power supply', 'dc-dc', 'converter'],
    fields: {
      inputVoltage: 'value',
      outputVoltage: 'value',
      outputCurrent: 'value',
      powerRating: 'value',
      efficiency: 'value',
    },
  },
  {
    category: 'Battery',
    aliases: ['battery', 'cell'],
    fields: {
      chemistry: 'text',
      nominalVoltage: 'value',
      capacity: 'value',
      dischargeRate: 'value',
      formFactor: 'text',
    },
  },

  {
    category: 'Transistor',
    aliases: ['transistor', 'bjt'],
    fields: {
      transistorType: 'text',
      polarity: 'text',
      collectorEmitterVoltage: 'value',
      collectorCurrent: 'value',
      dcCurrentGain: 'value',
      package: 'text',
    },
  },
  {
    category: 'Integrated Circuit',
    aliases: ['integrated circuit', 'logic ic', 'op amp'],
    fields: {
      function: 'text',
      supplyVoltage: 'value',
      operatingTemperature: 'value',
      channelCount: 'value',
      package: 'text',
      interface: 'text-or-list',
    },
  },
  {
    category: 'Connector',
    aliases: ['connector', 'terminal block'],
    fields: {
      connectorType: 'text',
      pinCount: 'value',
      pitch: 'value',
      ratedVoltage: 'value',
      ratedCurrent: 'value',
      mountingType: 'text',
    },
  },
  {
    category: 'Relay',
    aliases: ['relay'],
    fields: {
      relayType: 'text',
      coilVoltage: 'value',
      contactConfiguration: 'text',
      contactVoltage: 'value',
      contactCurrent: 'value',
    },
  },
  {
    category: 'LED',
    aliases: ['led', 'light emitting diode'],
    fields: {
      color: 'text',
      forwardVoltage: 'value',
      forwardCurrent: 'value',
      luminousIntensity: 'value',
      wavelength: 'value',
      package: 'text',
    },
  },
  {
    category: 'Switch',
    aliases: ['switch', 'push button'],
    fields: {
      switchType: 'text',
      contactConfiguration: 'text',
      ratedVoltage: 'value',
      ratedCurrent: 'value',
      actuationForce: 'value',
    },
  },
  {
    category: 'Motor Driver',
    aliases: ['motor driver', 'h-bridge', 'stepper driver'],
    fields: {
      driverType: 'text',
      motorChannels: 'value',
      motorVoltage: 'value',
      continuousCurrentPerChannel: 'value',
      peakCurrentPerChannel: 'value',
      logicVoltage: 'value',
      interface: 'text-or-list',
    },
  },
  {
    category: 'Development Board',
    aliases: ['development board', 'controller board'],
    fields: {
      mainController: 'text',
      operatingVoltage: 'value',
      inputVoltage: 'value',
      flashMemory: 'value',
      ram: 'value',
      wirelessConnectivity: 'text-or-list',
      interfaces: 'list',
    },
  },
];

function matchesRule(value: unknown, rule: SpecificationRule): boolean {
  if (rule === 'text') {
    return typeof value === 'string' && value.trim().length > 0;
  }
  if (rule === 'list') {
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value.every((item) => typeof item === 'string' && item.trim().length > 0)
    );
  }
  if (rule === 'text-or-list') {
    return (
      (typeof value === 'string' && value.trim().length > 0) ||
      (Array.isArray(value) &&
        value.length > 0 &&
        value.every(
          (item) => typeof item === 'string' && item.trim().length > 0,
        ))
    );
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0;
  }
  if (typeof value !== 'string' || value.trim().length === 0) return false;
  const numericPrefix = Number.parseFloat(value.trim());
  if (Number.isNaN(numericPrefix)) return true;
  return Number.isFinite(numericPrefix) && numericPrefix > 0;
}

/**
 * Validates known, category-specific specification fields without rejecting
 * manufacturer-specific extension keys. Missing fields are allowed during
 * draft entry; engineering review remains responsible for completeness.
 */
export function validateProductSpecifications(
  category: string,
  specifications: Record<string, unknown>,
): void {
  const normalizedCategory = category.trim().toLowerCase();
  const schema = PRODUCT_SPECIFICATION_SCHEMAS.find((candidate) =>
    candidate.aliases.some((alias) => normalizedCategory.includes(alias)),
  );
  if (!schema) return;

  for (const [field, rule] of Object.entries(schema.fields)) {
    const value = specifications[field];
    if (value === undefined || value === null) continue;
    if (!matchesRule(value, rule)) {
      throw new BadRequestException(
        `Invalid specification "${field}" for ${schema.category}`,
      );
    }
  }
}
