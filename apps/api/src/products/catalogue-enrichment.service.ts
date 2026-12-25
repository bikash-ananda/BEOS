import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PDFParse } from 'pdf-parse';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

type PdfParser = {
  getText(): Promise<unknown>;
  destroy(): Promise<void>;
};

type PdfParserConstructor = new (options: { data: Uint8Array }) => PdfParser;

const MAX_PDF_BYTES = 12 * 1024 * 1024;
const TRUSTED_DATASHEET_HOSTS = [
  'ti.com',
  'analog.com',
  'nxp.com',
  'onsemi.com',
  'st.com',
  'microchip.com',
  'infineon.com',
  'renesas.com',
  'rohm.com',
  'vishay.com',
  'littelfuse.com',
  'murata.com',
  'tdk.com',
  'yageo.com',
  'amphenol.com',
  'molex.com',
  'te.com',
  'bourns.com',
  'diodes.com',
  'skyworksinc.com',
  'qorvo.com',
  'broadcom.com',
  'intel.com',
  'amd.com',
  'samsung.com',
  'panasonic.com',
  'nichicon.com',
  'kemet.com',
  'taiyo-yuden.com',
  'digikey.com',
  'mouser.com',
  'lcsc.com',
  'maximintegrated.com',
  'mccsemi.com',
  'centralsemi.com',
  'digi.com',
  'osram.info',
  'allegromicro.com',
  'cui.com',
  'omron.com',
  'silabs.com',
  'semtech.com',
  'nexperia.com',
  'harwin.com',
  'amphenol-icc.com',
  'bosch.com',
  'sparkfun.com',
  'linxtechnologies.com',
  'jae.com',
  'ams.com',
  'ftdichip.com',
  'flir.com',
  'nordicsemi.com',
  'ckswitches.com',
  'idt.com',
  'lumex.com',
  'toshiba.com',
  'murata-ps.com',
  'hirose.com',
  'wiznet.io',
  'pulseeng.com',
  'belfuse.com',
  'melexis.com',
  'we-online.de',
  'ametherm.com',
  'decawave.com',
  'ttelectronics.com',
  'nimbelink.com',
  'schurter.com',
  'power.com',
  'invensense.com',
  'johansontechnology.com',
  'abracon.com',
  'lairdtech.com',
  'particle.io',
  'psemi.com',
  'parallax.com',
  'amphenolcanada.com',
  'qualcomm.com',
  'tdk-lambda.com',
  'u-blox.com',
  'simblee.com',
  'monolithicpower.com',
  'recom-power.com',
  'honeywell.com',
  'mill-max.com',
  'maxlinear.com',
  'everspin.com',
  'espressif.com',
  'trinamic.com',
  'nidec-copal-electronics.com',
  'nurdspace.nl',
  'cotorelay.com',
  'sitime.com',
  'adafruit.com',
];

export function isTrustedDatasheetUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      TRUSTED_DATASHEET_HOSTS.some(
        (host) =>
          url.hostname === host || url.hostname.endsWith('.' + host),
      )
    );
  } catch {
    return false;
  }
}

export function extractDatasheetSpecifications(
  text: string,
): Record<string, string> {
  const labels: Array<[string, RegExp]> = [
    [
      'Operating temperature',
      /(?:operating\s+temperature(?:\s+range)?|ambient\s+temperature)\s*[:：-]?\s*([^\n]{2,100})/i,
    ],
    [
      'Junction temperature',
      /junction\s+temperature\s*[:：-]?\s*([^\n]{2,100})/i,
    ],
    [
      'Supply voltage',
      /(?:supply\s+voltage|operating\s+voltage)\s*[:：-]?\s*([^\n]{2,100})/i,
    ],
    ['Input voltage', /input\s+voltage\s*[:：-]?\s*([^\n]{2,100})/i],
    ['Output voltage', /output\s+voltage\s*[:：-]?\s*([^\n]{2,100})/i],
    ['Output current', /output\s+current\s*[:：-]?\s*([^\n]{2,100})/i],
    [
      'Package',
      /(?:package\s+(?:type|outline)|package)\s*[:：-]?\s*([^\n]{2,80})/i,
    ],
    [
      'Mounting type',
      /(?:mounting\s+type|mounting)\s*[:：-]?\s*([^\n]{2,80})/i,
    ],
  ];
  const result: Record<string, string> = {};
  for (const [label, pattern] of labels) {
    const match = text.match(pattern);
    const value = match?.[1]?.replace(/\s+/g, ' ').trim();
    if (value && !/^(?:see\s+)?(?:table|figure|page)\b/i.test(value)) {
      result[label] = value.slice(0, 120);
    }
  }
  return result;
}

function parsedText(value: unknown): string {
  if (
    typeof value === 'object' &&
    value !== null &&
    'text' in value &&
    typeof value.text === 'string'
  ) {
    return value.text;
  }
  return '';
}

async function parsePdf(buffer: Buffer): Promise<string> {
  const parser = new (PDFParse as PdfParserConstructor)({
    data: new Uint8Array(buffer),
  });
  try {
    return parsedText(await parser.getText());
  } finally {
    await parser.destroy();
  }
}

@Injectable()
export class CatalogueEnrichmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async enrichPending(
    user: AuthenticatedUser,
    ip?: string,
    requestedLimit = 20,
    requestedOffset = 0,
  ) {
    const limit = Math.min(
      20,
      Math.max(1, Number.isFinite(requestedLimit) ? requestedLimit : 20),
    );
    const offset = Math.max(
      0,
      Math.min(5000, Number.isFinite(requestedOffset) ? requestedOffset : 0),
    );
    const where = {
      verificationStatus: 'PENDING' as const,
      datasheetUrl: { not: null },
    };
    const total = await this.prisma.masterPartCandidate.count({ where });
    const candidates = await this.prisma.masterPartCandidate.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      skip: offset,
      take: limit,
      select: {
        id: true,
        manufacturer: true,
        mpn: true,
        datasheetUrl: true,
        specifications: true,
      },
    });

    let processed = 0;
    let enriched = 0;
    let skipped = 0;
    const outcomes: Array<{
      mpn: string;
      status: string;
      fieldsAdded?: string[];
    }> = [];

    for (const candidate of candidates) {
      processed += 1;
      const datasheetUrl = candidate.datasheetUrl;
      if (!datasheetUrl || !isTrustedDatasheetUrl(datasheetUrl)) {
        skipped += 1;
        outcomes.push({
          mpn: candidate.mpn,
          status: 'untrusted_datasheet_host',
        });
        continue;
      }

      try {
        const response = await fetch(datasheetUrl, {
          redirect: 'error',
          headers: { Accept: 'application/pdf' },
          signal: AbortSignal.timeout(15000),
        });
        const contentType =
          response.headers.get('content-type')?.toLowerCase() ?? '';
        const contentLength = Number(
          response.headers.get('content-length') ?? 0,
        );
        if (
          !response.ok ||
          !contentType.includes('pdf') ||
          (contentLength > 0 && contentLength > MAX_PDF_BYTES)
        ) {
          skipped += 1;
          outcomes.push({
            mpn: candidate.mpn,
            status: 'pdf_unavailable_or_too_large',
          });
          continue;
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        if (
          !buffer.length ||
          buffer.length > MAX_PDF_BYTES ||
          buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
        ) {
          skipped += 1;
          outcomes.push({ mpn: candidate.mpn, status: 'invalid_pdf' });
          continue;
        }

        const text = await parsePdf(buffer);
        const normalizedText = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
        const normalizedMpn = candidate.mpn
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        if (!normalizedMpn || !normalizedText.includes(normalizedMpn)) {
          skipped += 1;
          outcomes.push({
            mpn: candidate.mpn,
            status: 'mpn_not_found_in_datasheet',
          });
          continue;
        }

        const extracted = extractDatasheetSpecifications(text);
        const current =
          candidate.specifications &&
          typeof candidate.specifications === 'object' &&
          !Array.isArray(candidate.specifications)
            ? (candidate.specifications as Record<string, unknown>)
            : {};
        const additions = Object.fromEntries(
          Object.entries(extracted).filter(([key]) => {
            const existing = current[key];
            return (
              existing === undefined || existing === null || existing === ''
            );
          }),
        );

        if (Object.keys(additions).length) {
          const updated = await this.prisma.masterPartCandidate.updateMany({
            where: {
              id: candidate.id,
              verificationStatus: 'PENDING',
            },
            data: {
              specifications: {
                ...current,
                ...additions,
              } as Prisma.InputJsonObject,
            },
          });
          if (updated.count > 0) {
            enriched += 1;
            outcomes.push({
              mpn: candidate.mpn,
              status: 'enriched_pending_review',
              fieldsAdded: Object.keys(additions),
            });
          } else {
            skipped += 1;
            outcomes.push({
              mpn: candidate.mpn,
              status: 'review_status_changed',
            });
          }
        } else {
          skipped += 1;
          outcomes.push({
            mpn: candidate.mpn,
            status: 'no_new_supported_fields',
          });
        }
      } catch {
        skipped += 1;
        outcomes.push({
          mpn: candidate.mpn,
          status: 'fetch_or_parse_failed',
        });
      }
    }

    const result = {
      processed,
      enriched,
      skipped,
      total,
      offset,
      nextOffset: offset + processed,
      remaining: Math.max(0, total - offset - processed),
      remainingBatchSize: limit,
      outcomes,
    };
    await this.audit.record({
      action: 'product.master_part_datasheet_enriched',
      entityType: 'MasterPartCandidateBatch',
      userId: user.id,
      ipAddress: ip,
      metadata: { processed, enriched, skipped },
    });
    return result;
  }
}
