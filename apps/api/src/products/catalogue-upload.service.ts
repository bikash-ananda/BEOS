import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { SupabaseCandidateImportService } from './supabase-candidate-import.service';
type Row = Record<string, unknown>;
const clean = (v: unknown) => v === undefined || v === null ? '' : String(v).trim();
const norm = (v: string) => v.normalize('NFKC').trim().toUpperCase().replace(/[\\s\\u200B-\\u200D]+/g, '');
const key = (v: string) => v.trim().replace(/[\\s_-]+/g, '').toLowerCase();
@Injectable()
export class CatalogueUploadService {
  constructor(private readonly importer: SupabaseCandidateImportService, private readonly audit: AuditService) {}
  async upload(user: AuthenticatedUser, file: { originalname: string; buffer: Buffer }, ip?: string) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose a CSV or XLSX file');
    const ext = file.originalname.toLowerCase().split('.').pop();
    if (!['csv', 'xlsx'].includes(ext || '')) throw new BadRequestException('Only CSV and XLSX files are supported');
    if (file.buffer.length > 10 * 1024 * 1024) throw new BadRequestException('File must be 10 MB or smaller');
    let rows: Row[];
    try { const book = XLSX.read(file.buffer, { type: 'buffer', raw: false }); const sheet = book.Sheets[book.SheetNames[0]]; if (!sheet) throw new Error('No worksheet'); rows = XLSX.utils.sheet_to_json<Row>(sheet, { defval: '' }); }
    catch (e) { throw new BadRequestException(e instanceof Error ? e.message : 'Invalid workbook'); }
    if (!rows.length) throw new BadRequestException('The file has no product rows');
    if (rows.length > 5000) throw new BadRequestException('Upload up to 5,000 products at a time');
    const data: Row[] = []; const seen = new Set<string>(); const issues: string[] = [];
    rows.forEach((raw, i) => {
      const r = Object.fromEntries(Object.entries(raw).map(([k,v]) => [key(k),v])); const line = i + 2;
      const manufacturer = clean(r.manufacturer), mpn = clean(r.mpn || r.manufacturerpartnumber || r.partnumber), name = clean(r.name || r.productname || r.title), category = clean(r.category || r.productcategory);
      if (!manufacturer || !mpn || !name || !category) { issues.push('Row ' + line + ': manufacturer, mpn, name and category are required'); return; }
      const mn = norm(manufacturer), pn = norm(mpn), identity = mn + ':' + pn;
      if (seen.has(identity)) { issues.push('Row ' + line + ': duplicate manufacturer + MPN'); return; } seen.add(identity);
      const url = (v: unknown, label: string) => { const s = clean(v); if (!s) return null; try { if (new URL(s).protocol !== 'https:') throw new Error(); return s; } catch { issues.push('Row ' + line + ': ' + label + ' must be HTTPS'); return null; } };
      let specifications: Record<string, unknown> = {}; const spec = r.specifications || r.specificationsjson;
      if (spec) { try { const parsed = typeof spec === 'string' ? JSON.parse(spec) : spec; if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(); specifications = parsed; } catch { issues.push('Row ' + line + ': specifications must be a JSON object'); } }
      const licence = (clean(r.licencestatus) || 'UNKNOWN').toUpperCase(); if (!['UNKNOWN','LINK_ONLY','APPROVED','RESTRICTED'].includes(licence)) issues.push('Row ' + line + ': invalid licenceStatus');
      data.push({ manufacturer, manufacturer_normalized: mn, brand: clean(r.brand) || null, mpn, mpn_normalized: pn, model: clean(r.model) || null, name, description: clean(r.description) || null, category, product_type: clean(r.producttype) || 'Component', image_url: url(r.imageurl,'imageUrl'), datasheet_url: url(r.datasheeturl,'datasheetUrl'), specifications, source_provider: clean(r.sourceprovider) || 'MANUAL_IMPORT', source_record_id: clean(r.sourcerecordid) || null, source_url: url(r.sourceurl,'sourceUrl'), licence_status: licence, review_status: 'PENDING', review_notes: 'Bulk imported as pending; verify exact MPN, technical details, source and image rights before publication.' });
    });
    if (issues.length) throw new BadRequestException({ message: 'Correct the file rows and upload again', issueCount: issues.length, issues: issues.slice(0,30) });
    const base = process.env.SUPABASE_URL?.replace(/\\/$/, ''), secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !secret) throw new ServiceUnavailableException('Public catalogue import is not configured');
    let inserted = 0;
    for (let i=0; i<data.length; i+=100) { const response = await fetch(base + '/rest/v1/mitra_catalogue_candidates?on_conflict=manufacturer_normalized,mpn_normalized', { method:'POST', headers:{ apikey:secret, authorization:'Bearer '+secret, 'content-type':'application/json', prefer:'resolution=ignore-duplicates,return=representation' }, body:JSON.stringify(data.slice(i,i+100)), signal:AbortSignal.timeout(20000) }); if (!response.ok) throw new ServiceUnavailableException('Catalogue import stopped at row ' + (i+1) + '; Supabase returned ' + response.status); inserted += ((await response.json()) as unknown[]).length; }
    const reviewQueue = await this.importer.importPending(user, ip); const result = { rows:data.length, inserted, duplicatesSkipped:data.length-inserted, reviewQueue };
    await this.audit.record({ action:'product.master_part_bulk_uploaded', entityType:'MasterPartCandidateBatch', userId:user.id, ipAddress:ip, metadata:{ rows:result.rows, inserted, duplicatesSkipped:result.duplicatesSkipped } }); return result;
  }
}