# BEOS / MITRA Data Hosting and Storage Policy

**Status:** Architecture policy  
**Applies to:** BEOS, MITRA Electronics storefront, administration, APIs, integrations and future connected services.

## 1. Core rule

Keep the production VPS lean. Store only the minimum data required for secure operation, business transactions and reliable service. Prefer reputable free-tier or low-cost external hosting for public, non-sensitive and replaceable data, provided the provider's terms, privacy, availability, export and licensing conditions are acceptable.

"Free" is not an assurance of security, durability or permanent availability. No provider is approved merely because it offers a free tier.

## 2. Data classification and placement

| Data class | Examples | Default placement |
|---|---|---|
| Public static content | Public catalogue descriptions, public help pages, public images, public manuals, public datasets | External CDN/static hosting or official source; retain only URLs and minimal metadata in BEOS |
| Public large files | Public research datasets, downloadable firmware, public reference files | Official upstream repository or reviewed external object/file hosting; do not copy to VPS by default |
| Business operational data | Orders, stock ledger, reservations, purchasing, invoices, customer service records | Protected BEOS database; minimize fields and apply retention/access controls |
| Personal/customer data | Names, phone numbers, addresses, account and communication records | Protected BEOS database only when necessary; never place in public/free public buckets |
| Security-critical data | Credentials, API keys, signing keys, session secrets, private certificates | Secret manager or protected server secret store; never commit to Git or publish to public storage |
| Backups and recovery material | Database backups and essential configuration recovery copies | Encrypted, access-restricted backup destination with retention and restore verification; not a public free file host |

## 3. VPS storage restrictions

- Do not use the VPS as a general-purpose image, document, media or public dataset repository.
- Do not download and retain manufacturer images, datasheets or manuals when a legitimate official external URL is available.
- Do not introduce duplicate copies, local caches, thumbnail stores or proxy downloads without a documented operational requirement and approval.
- Keep only essential application runtime files, database records, logs within retention limits, and exceptional business-owned files that cannot safely live elsewhere.
- Before adding any storage-heavy feature, estimate its storage growth, retention, transfer costs and deletion/export path.
- Never delete existing production volumes, uploads or database data as a storage optimization without an inventory, verified recovery plan and explicit approval.

## 4. External-hosting approval checks

Before using a free-tier or low-cost provider, verify:
1. It permits the intended commercial use and content.
2. Public access is intentional; private data cannot be exposed by bucket or link misconfiguration.
3. The provider's privacy, licensing, bandwidth, quota, rate-limit and retention terms are suitable.
4. Data can be exported or moved without proprietary lock-in.
5. Availability limits and provider shutdown/quota exhaustion have a fallback.
6. URLs are served over HTTPS and content has a trusted origin/provenance.
7. No secret, customer record, order, payment, private business document or security material is uploaded.

Use official manufacturer/brand sources for product images and technical documents where permitted. Do not scrape search thumbnails or bypass hotlink restrictions. Keep source name, canonical source page and verification metadata where applicable.

## 5. Application design requirements

- Store external asset URLs and provenance metadata, not binary copies, for public product media.
- Load public remote media directly from the browser with lazy loading, bounded lists and safe fallbacks; do not proxy or cache it through BEOS by default.
- Keep public catalogue APIs separate from private operational records. Never expose cost, supplier, warehouse internals, reservations or private stock movements.
- Public datasets must be read-only to the storefront and must not become an authority for orders, stock or accounting.
- Apply least privilege, encryption in transit, access logging and retention limits to operational data.
- Keep secrets out of source control, public repositories and public asset hosts.

## 6. Changes requiring a review gate

A design review is required before:
- moving the production database or customer/business data to an external free-tier service;
- adding local file uploads or media processing;
- introducing a new storage provider, bucket or public sharing mechanism;
- changing backup destinations or retention;
- enabling external public access to any previously private data.

Production data migration or deletion additionally requires a verified restore path and explicit owner approval.

## 7. Initial MITRA implementation direction

- Product images: official manufacturer/company-hosted HTTPS URLs; store URL and source metadata only.
- Datasheets/manuals/pinouts: official external links by default.
- Public reference datasets: upstream source or reviewed external hosting; cache only if explicitly justified.
- Orders, customer identities, payments, stock ledger, reservations, supplier and purchasing records: protected BEOS database.
- Credentials and signing secrets: protected server/secret store, never in public hosting.
- VPS: application runtime and minimum essential operational database/storage only.

This policy is a placement standard, not a claim that the current deployment has already been migrated or that any particular external provider has been approved.
