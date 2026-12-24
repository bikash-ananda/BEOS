# 11files.zip source inventory

The archive contains candidate identity metadata, including KiCad-derived
footprints. It does not establish that the entries are currently orderable,
technically verified, published, or in MITRA inventory.

## Files

| File | Type | Records | Treatment |
| --- | --- | ---: | --- |
| candidates.csv | CSV | 1,073 | Candidate identities |
| mitra-catalogue-batch.zip | ZIP | — | Contains the identical CSV, attribution, SQL and five batches |
| 00_allow_quote_without_image.sql | SQL | 0 | Schema alteration, not candidate data |
| ATTRIBUTION.md | Markdown | 0 | Licence and source attribution |
| batches/batch_01.sql | SQL | 250 | Duplicate representation of CSV |
| batches/batch_02.sql | SQL | 250 | Duplicate representation of CSV |
| batches/batch_03.sql | SQL | 250 | Duplicate representation of CSV |
| batches/batch_04.sql | SQL | 250 | Duplicate representation of CSV |
| batches/batch_05.sql | SQL | 73 | Duplicate representation of CSV |

The nested CSV is byte-identical to the outer CSV. The CSV SHA-256 is
`2D8DCBCB637610259A7D188CCDAEA2B6B3611B6488A9E5FFDBAA946AC29E9E6B`.
No separate KiCad symbol or footprint files were present.

## Live Supabase import, 2026-12-24

The existing `mitra-public-catalogue` project (Mumbai, Postgres 17) received
all five supplied SQL batches. The live candidate table now contains 1,073
records and 1,073 distinct manufacturer/MPN identities. Every candidate row
remains `PENDING`. The public products table contains 1,073 browse-only
directory records, all unverified, unlinked, unpriced and out of stock. The
public image bucket contains 0 objects, and database size is 12 MB. The
candidate table occupies about 904 kB. The user requested this unverified
directory state; these rows are not verified or purchasable products.

RLS is enabled on both catalogue tables. Anonymous and authenticated users
have no table privileges on candidates. The public products table grants only
SELECT and its sole policy permits published rows. The service role retains
candidate write access. Candidate review decisions are preserved on re-import
because the source batches use `ON CONFLICT DO NOTHING`.

The live project reports no warning-level security, performance or health
issues. Its information checks report the expected RLS-without-policy finding
on the private candidate table and two currently unused product indexes. The
indexes are retained for catalogue search and manufacturer/MPN mapping.

## CSV measurements

- 1,073 distinct normalized manufacturer/MPN pairs across 131 manufacturer names.
- 0 duplicate pairs or missing required identity/source fields.
- 535 populated datasheet references, 0 image references and 0 prices.
- 1,073 source rows marked PENDING. No independent verification was performed.
- All specifications parse as JSON objects. They contain library metadata such
  as family, footprint, distributor number and the 2022-02-02 snapshot date.
  Electrical ratings require separate documentation review.
- The source labels its licence status APPROVED. The attribution applies to
  the extracted identity dataset, not linked datasheets, descriptions or images
  on third-party sites. Review each intended use before publication.

| Source category | Rows |
| --- | ---: |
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

## Attribution

Component identity data is extracted from the
[Digi-Key KiCad Library](https://github.com/Digi-Key/digikey-kicad-library)
at commit `d4bd68f42e6ccc474526811a853a03692e170b58`, under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The source fields were extracted, deduplicated and regrouped into categories.
Redistribution of the derived dataset must retain this notice and the same
licence. Linked datasheets and product pages are outside that licence.

## Repeating the inventory

Run `pnpm --filter api catalogue:audit <path-to-csv-or-xlsx>` from the
repository root. The command reports each sheet and identifies the first sheet
used by the importer. It reports field presence and structural issues, and
does not verify manufacturer identity, URL contents, licensing or publication
readiness. The importer performs its own preflight before writing candidates.
