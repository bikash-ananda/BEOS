# Manufacturer-source enrichment batch 05

**Prepared:** 2026-12-26  
**Records:** 3 exact MPNs matched to existing PENDING candidates  
**Status:** Research/import draft only — not uploaded, reviewed, or published.

## Exact manufacturer records

| Manufacturer | Exact MPN | Product | Verified information | Caution |
|---|---|---|---|---|
| MPD (Memory Protection Devices) | BC9VPC | 9 V PCB battery holder | MPD catalogue identifies the exact BC9VPC variant in its 9 V holder family; distributor listing confirms one-cell 9 V, PCB through-hole, PC-pin, open holder. This batch limits imported specs to the product identity and mounting/termination facts. | No exact official standalone datasheet found in this research pass; datasheet URL remains blank. |
| MPD (Memory Protection Devices) | BS-7 | CR2032/BR2032 PCB coin-cell holder | Official MPD drawing confirms 3 V CR2032/BR2032 application, PBT 30% glass-filled UL94V-0 body, phosphor-bronze nickel-plated contacts, -55 °C to +105 °C, 50-cycle minimum durability and 30 mΩ maximum contact resistance. | Do not confuse BS-7 with BS-7-BLUE or other variants. |
| Adafruit Industries LLC | 2491 | ESP8266 SMT Wi-Fi module | Adafruit product ID 2491; current page identifies ESP-12F. Manufacturer states ESP8266 at 80 MHz, 4 MB flash, onboard antenna, 24 × 16 × 3 mm and NodeMCU Lua pre-programmed. | Module only, not the HUZZAH breakout. Do not imply the breakout's regulator/level shifting is included. |

## Manufacturer evidence

1. **MPD BC9VPC**
   - Manufacturer catalogue: https://www.memoryprotectiondevices.com/documents/catalogs/Batteryholders23.pdf
   - The catalogue's 9 V holder section identifies BC9VPC. Distributor product detail for the exact MPN: https://www.digikey.com/en/products/detail/mpd-memory-protection-devices/BC9VPC/257747
   - No price, distributor stock or lead time is imported.

2. **MPD BS-7**
   - Exact official datasheet/drawing: https://www.memoryprotectiondevices.com/datasheets/BS-7/BS-7.pdf
   - Drawing title identifies CR2032 battery holder with easy release clip and exact drawing number BS-7. The datasheet provides the electrical, material and temperature limits imported into the candidate.

3. **Adafruit 2491**
   - Official product page: https://www.adafruit.com/product/2491
   - The current manufacturer page calls the product ESP8266 SMT Module – ESP-12F and lists the exact product ID 2491, 4 MB flash, onboard antenna and dimensions. The batch does not overwrite the existing datasheet URL because the existing Digi-Key-hosted product PDF is retained until separately reviewed.

## Import and rights rules

- Exact manufacturer + MPN match only; all three exact candidates were confirmed in production as PENDING.
- Image URL, image-source name and image-source URL remain blank. Image rights remain UNKNOWN.
- No supplier offer, Mitra selling price, local stock, verification, publication approval or lifecycle status is inferred.
- Existing non-empty datasheet URLs are preserved by the uploader when the incoming field is blank.
- Import only through the existing authenticated Manufacturer Master Library bulk-upload flow. The uploader enriches matching PENDING candidates and mirrors those candidates into the BEOS private review queue; it does not publish products or change price/stock.
