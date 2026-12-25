import {
  extractDatasheetSpecifications,
  isTrustedDatasheetUrl,
} from './catalogue-enrichment.service';

describe('catalogue datasheet enrichment', () => {
  it('allows HTTPS datasheets from known manufacturer and distributor domains', () => {
    expect(
      isTrustedDatasheetUrl('https://www.ti.com/lit/ds/symlink/lm358.pdf'),
    ).toBe(true);
    expect(
      isTrustedDatasheetUrl('https://www.mouser.com/datasheet/123.pdf'),
    ).toBe(true);
  });

  it('rejects unknown hosts, HTTP and credential-bearing URLs', () => {
    expect(isTrustedDatasheetUrl('https://example.com/part.pdf')).toBe(false);
    expect(isTrustedDatasheetUrl('http://www.ti.com/part.pdf')).toBe(false);
    expect(
      isTrustedDatasheetUrl('https://user:pass@ti.com/part.pdf'),
    ).toBe(false);
  });

  it('extracts only supported technical fields from readable datasheet text', () => {
    const result = extractDatasheetSpecifications(
      'Operating Temperature: -40°C to +125°C\nSupply Voltage: 3.3 V\nPackage: SOT-23',
    );
    expect(result).toEqual({
      'Operating temperature': '-40°C to +125°C',
      'Supply voltage': '3.3 V',
      Package: 'SOT-23',
    });
  });
});
