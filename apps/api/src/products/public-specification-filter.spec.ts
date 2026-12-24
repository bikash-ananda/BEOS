import {
  matchesSpecification,
  specificationFilterValues,
} from './public-specification-filter';

describe('public specification filtering', () => {
  it('matches scalar values and ignores structured values', () => {
    expect(matchesSpecification({ voltage: 3.3 }, 'voltage', '3.3')).toBe(true);
    expect(matchesSpecification({ enabled: false }, 'enabled', 'false')).toBe(
      true,
    );
    expect(
      matchesSpecification({ interface: ['I2C'] }, 'interface', 'I2C'),
    ).toBe(false);
    expect(matchesSpecification({}, 'voltage', '3.3')).toBe(false);
  });

  it('preserves text while including equivalent scalar values', () => {
    expect(specificationFilterValues('3.3')).toEqual(['3.3', 3.3]);
    expect(specificationFilterValues('false')).toEqual(['false', false]);
    expect(specificationFilterValues('001')).toEqual(['001']);
  });
});
