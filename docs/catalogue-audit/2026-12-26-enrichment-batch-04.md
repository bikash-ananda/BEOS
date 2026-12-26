# Manufacturer-source enrichment batch 04

**Date:** 2026-12-26  
**Status:** Research/import draft only — not uploaded, reviewed, or published  
**Matched existing records:** 3 exact manufacturer + MPN candidates, all previously identified as PENDING.

## Records

| Manufacturer | Exact MPN | Category | Key verified details | Lifecycle caution |
|---|---|---|---|---|
| Analog Devices | AD8302ARUZ | Communication & RF | RF/IF gain and phase detector; 2.7 GHz upper frequency; -60 to 0 dBm input range; 2.7–5.5 V; exact RU-14 14-lead TSSOP variant | ADI marks the family recommended for new designs. |
| Semtech | SX1276IMLTRT | Communication & RF | Exact QFN-28 order code; LoRa and FSK-family modes; 137–1020 MHz family range; up to +20 dBm and 300 kbps, configuration/regulation dependent | Current lifecycle not asserted. The candidate's existing datasheet URL appears to point to an errata note; replace only after exact official PDF URL is confirmed. |
| Microchip | ATWINC1500-MR210PB | Communication & RF | 2.4 GHz 802.11 b/g/n; 4 Mb flash; PCB antenna; 28 pins; 21.7 × 14.7 × 2.1 mm; 3.0–4.2 V | Product page says "Legacy Device Limited Support" and also "In Production". Do not label it NRND/discontinued; verify current orderability and firmware support before sale. |

## Manufacturer evidence

1. **Analog Devices AD8302**
   - Product page: https://www.analog.com/en/products/ad8302.html
   - Datasheet: https://www.analog.com/media/en/technical-documentation/data-sheets/ad8302.pdf
   - Exact AD8302ARUZ package/order variant: 14-lead TSSOP RU-14, -40 °C to +85 °C.
   - Product family page states recommended for new designs. No price or stock was imported.

2. **Semtech SX1276**
   - Product page: https://www.semtech.com/products/wireless-rf/lora-connect/sx1276
   - Manufacturer page explicitly lists SX1276IMLTRT as the QFN-28 order code and links the SX1276/77/78/79 datasheet.
   - This CSV intentionally leaves datasheetUrl blank pending confirmation of the exact official PDF URL. The existing candidate URL points to an errata document and should not be represented as the full datasheet.
   - RF band, output power and sensitivity are family/device capabilities, not a promise that every frequency or power is legal in Nepal. Confirm the selected RF band and applicable Nepal frequency/power rules before any deployment.

3. **Microchip ATWINC1500**
   - Product page: https://www.microchip.com/en-us/product/atwinc1500
   - Datasheet: https://ww1.microchip.com/downloads/en/DeviceDoc/ATWINC15x0-MR210xB-IEEE-802.11-b-g-n-SmartConnect-IoT-Module-DS70005304E.pdf
   - Exact module variant and dimensions/flash/antenna are listed in the manufacturer ordering table.
   - Manufacturer page displays both "Legacy Device Limited Support" and "Status: In Production"; retain both facts and do not infer current distributor stock.

## Import and rights rules

- Exact manufacturer + MPN matching only.
- Blank image URL and blank image-source fields are intentional. Product datasheet/fact sources do not grant image-reuse rights.
- Image rights remain UNKNOWN. No image may be rendered publicly until a reviewer establishes permission and records exact image provenance.
- No supplier pricing, Mitra selling price, stock, verified status, publication approval, or new-design recommendation beyond the manufacturer's explicit lifecycle statement is inferred.
- Do not upload this batch until the ordered candidate image-provenance migrations are applied and the uploader/schema are verified.
