# Existing 1,073-record electronics catalogue audit

**Audit date:** 2026-12-25  
**Source database:** Supabase project `mitra-public-catalogue`  
**Source table:** `public.mitra_catalogue_products`  
**Audit method:** read-only SQL aggregation and a row-level CSV snapshot. No rows were inserted, updated, deleted, verified or unpublished.

## Overall classification

| Check | Result | Interpretation |
|---|---:|---|
| Total catalogue records | 1,073 | All existing records retained |
| Missing manufacturer | 0 | Identity field populated |
| Missing MPN | 0 | Identity field populated |
| Missing name | 0 | Name populated, but generally only manufacturer + MPN |
| Missing category | 0 | Category populated |
| Blank/missing description | 0 | Descriptions exist, but are very short |
| Description length | 11–32 chars; median 29 | Short distributor-style descriptions, not full product detail |
| Non-empty specifications | 1,073 | All have JSON, but content is not full technical specifications |
| Specification keys | exactly 5 per record | `family`, `footprint`, `source_snapshot`, `source_part_status`, `digikey_part_number` |
| Duplicate normalized manufacturer + MPN | 0 | No duplicate identity groups found by case/whitespace normalization |
| Datasheet URL | 535 | URL present; exact MPN/revision reachability not yet verified |
| Image URL | 0 | No real product images currently available in this dataset |
| Image licence status | NULL on all 1,073 | No image has documented approval |
| `verified_at` | NULL on all 1,073 | None is engineering/source verified |
| Published flag | 1,073 | Directory flag only; not evidence of verification or sale readiness |
| Unit price | 0 | No catalogue prices; Mitra selling price remains in private BEOS |
| Candidate review state | 1,073 PENDING | All require review before verification/linking |

## Category distribution

| Category | Records |
|---|---:|
| Power electronics | 356 |
| Semiconductors | 174 |
| Connectors | 109 |
| Communication & RF | 103 |
| Optoelectronics | 95 |
| Sensors | 92 |
| Displays & HMI | 33 |
| Passives | 29 |
| Protection | 29 |
| Test & measurement | 22 |
| Robotics & automation | 13 |
| PCB & prototyping | 12 |
| Development boards | 3 |
| Batteries & energy | 2 |
| Materials & accessories | 1 |
| **Total** | **1,073** |

## Source and freshness findings

- All 1,073 records identify the source provider as `Digi-Key KiCad Library (CC BY-SA 4.0)`.
- Product source URLs point to Digi-Key public product-detail pages.
- The `source_snapshot` value in the five-key specification object is `2022-02-02`; this is a historical snapshot and must not be represented as current availability or current manufacturer status.
- Datasheets are spread across manufacturer and distributor hosts. The presence of a URL does not prove that the PDF is reachable, current, or for the exact package/revision.
- A sample of existing records shows connector footprints and family names rather than engineering specifications such as voltage/current ratings, tolerance, pinout, interface or operating limits.

## Audit disposition

All 1,073 records are classified as:

**Directory-only / pending review / not sale-ready.**

No record currently qualifies for automatic verified publication because all lack image rights approval and verification timestamps. The dataset is useful as a searchable starting index, not as a complete technical catalogue.

### Required enrichment priorities

1. Preserve exact manufacturer + MPN and category; do not rewrite or delete original identity.
2. Confirm each record against the official manufacturer product page/datasheet; record exact revision/package and source URL.
3. Replace short one-line descriptions with useful manufacturer-supported product descriptions.
4. Add category-appropriate technical specifications. Keep values and units exactly as published; leave unavailable values blank.
5. Verify datasheet links and confirm the exact MPN/variant is covered by the document.
6. Add a product image only after exact-part matching and image reuse permission are documented. Otherwise retain a source link and show a neutral placeholder.
7. Review lifecycle status, especially obsolete/not-recommended-for-new-design parts, before recommending them to customers.
8. Keep all candidates pending until a reviewer approves the evidence. Never copy distributor price or stock into Mitra inventory.

## Row-level audit manifest

See [2026-12-25-existing-1073-manifest.csv](./2026-12-25-existing-1073-manifest.csv). It records catalogue UUID, manufacturer, exact MPN, category, source and datasheet URLs, image/rights/verification flags, lifecycle snapshot, Digi-Key part number and the five specification keys.

## Data and rights note

The existing provider metadata labels the source dataset as **Digi-Key KiCad Library (CC BY-SA 4.0)**. This audit snapshot is provided under the same CC BY-SA 4.0 terms for the derived catalogue fields included here. Manufacturer images are not included in this manifest. Public availability of a product page or datasheet does not by itself authorize image copying or republication.
