# Simple MITRA catalogue import

The catalogue importer accepts CSV and XLSX files. Only four columns are required:

- `manufacturer`
- `mpn`
- `name`
- `category`

Optional enrichment/provenance columns are `brand`, `model`, `description`, `productType`, `imageUrl`, `datasheetUrl`, `specifications` (JSON object), `sourceProvider`, `sourceRecordId`, `sourceUrl`, and `licenceStatus`.

Missing provider is recorded as `MANUAL_IMPORT`; missing source URL remains NULL. The importer never fabricates a source URL, image, datasheet, specification, price, or stock value. Every imported row remains PENDING and is not automatically published or purchasable.

## Validate first

```bash
pnpm --filter api catalogue:audit -- path/to/catalogue.csv
pnpm --filter api catalogue:import -- path/to/catalogue.csv
```

The import command defaults to dry-run. Apply only after reviewing the validation summary:

```bash
pnpm --filter api catalogue:import -- path/to/catalogue.csv --apply
```

Applying requires server-side `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. By default it also mirrors pending candidates into the private BEOS review queue using `DATABASE_URL`. Use `--supabase-only` to skip that mirror. Existing reviewed/linked records are preserved.
