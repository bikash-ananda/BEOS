# MITRA Electronics Catalogue — CSV collection guide

This CSV is the canonical interchange template for the public electronics catalogue. It can be opened and edited in Excel or LibreOffice; save as UTF-8 CSV for the simplest, most reliable import. The admin uploader also accepts XLSX workbooks.

## One row = one exact manufacturer part number (MPN)

Required columns:
- `manufacturer`: exact manufacturer name.
- `mpn`: exact manufacturer part number, including package, suffix and revision.
- `name`: product/part name supported by the source.
- `category`: use one of the suggested category paths below.
- `sourceUrl`: HTTPS page that supports the product identity and collected facts.

Optional columns (leave blank when unknown):
- `brand`, `model`, `description`, `productType`.
- `specifications`: one valid JSON object; keep original units and exact values. Example shape only: `{"package":"SOT-23","interface":"I2C"}`.
- `datasheetUrl`: direct HTTPS datasheet link for the exact MPN/variant.
- `sourceProvider`, `sourceRecordId`: identify the publisher/catalogue and its record identifier; provider defaults to the source hostname if blank.
- `imageUrl`: HTTPS image URL only when the image belongs to the exact product.
- `imageSourceName`, `imageSourceUrl`: the image rights-holder/publisher and the page that identifies the image. These are distinct from the general product source.
- `licenceStatus`: `UNKNOWN` (default), `REVIEW_REQUIRED`, `LINK_ONLY`, `APPROVED`, or `RESTRICTED`. Bulk import never grants `APPROVED`; new image URLs are forced to `REVIEW_REQUIRED` (or remain `LINK_ONLY`/`RESTRICTED`) until a reviewer approves documented rights.

## Suggested category paths

Use consistent names; do not invent a new spelling for an existing category:
- Semiconductors / Integrated Circuits
- Semiconductors / Microcontrollers
- Semiconductors / Microprocessors
- Semiconductors / Transistors
- Semiconductors / Diodes
- Semiconductors / LEDs and Optoelectronics
- Passive Components / Resistors
- Passive Components / Capacitors
- Passive Components / Inductors and Ferrites
- Electromechanical / Relays and Switches
- Electromechanical / Connectors
- Sensors and Measurement
- Power / Regulators and Converters
- Power / Batteries and Protection
- Modules and Development Boards
- RF and Wireless
- Cables and Accessories

These are initial working values. Extend only when a product does not fit an existing category, and keep each new path consistent.

## Source and rights rules

1. Prefer the manufacturer's official product page and official datasheet. Use distributor public pages only to fill missing facts or cross-check identity.
2. Confirm exact manufacturer + MPN before copying specifications or associating a photo. Similar-looking parts are not interchangeable.
3. Keep product facts source (`sourceUrl`) separate from image source (`imageSourceName` and `imageSourceUrl`).
4. Public availability of an image does not automatically grant permission to republish it. Check the applicable licence/terms. If unclear, use `UNKNOWN` or `REVIEW_REQUIRED`; use `LINK_ONLY` when only a source link is appropriate; use `APPROVED` only with documented permission.
5. An image URL without both image-source fields is rejected by the importer. Bulk upload cannot approve an image; an image with any status other than `APPROVED` remains unavailable on the public Shop. Only the separate review action may approve documented image rights.
6. Never use generated, generic, thumbnail-only, watermarked or visually similar images as real product photos.
7. Never guess electrical values, package details, image URLs, datasheets, prices or stock. Unknown values stay blank.
8. Supplier list prices and stock are not MITRA selling prices or inventory. Price and stock remain in the private BEOS system.

## Import behavior

- Required fields are checked row by row.
- Manufacturer + normalized exact MPN is the duplicate identity.
- HTTPS is required for image, image-source, datasheet and product-source URLs.
- Specifications must be a JSON object.
- New rows enter the pending review queue. Upload does not verify, publish, price or stock products.
- Re-uploading an existing manufacturer + MPN enriches only a `PENDING` candidate: it adds missing fields/specification keys, upgrades only a generic name or shorter description, and replaces the old Digi-Key source with the supplied manufacturer source. Existing specification values and category are preserved; category differences are reported for review.
- Candidates already marked VERIFIED, REJECTED or LINKED are preserved without update. If a reviewer changes a candidate during upload, the conditional update protects the reviewed row.
- Upload batches are limited to 5,000 rows and 10 MB.
