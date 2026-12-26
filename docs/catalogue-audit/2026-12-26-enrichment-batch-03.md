# Manufacturer-source enrichment batch 03

**Prepared:** 2026-12-26  
**Records:** 6 exact MPNs matched to existing pending candidates  
**Status:** Research/import draft only. Not uploaded, approved, published, or sale-ready.

## Exact manufacturer records

| Exact MPN | Manufacturer | Verified manufacturer evidence | Lifecycle / caution |
|---|---|---|---|
| LM358N | ON Semiconductor | Dual op-amp; 8-DIP; 0–70 °C; standard LM358 electrical characteristics | Distinct from LM358AN; keep package/order code exact. |
| LM358AN | ON Semiconductor | Dual op-amp; 8-DIP; 0–70 °C; improved LM358A offset specifications | Do not merge with LM358N as an identical grade. |
| 2N3904BU | ON Semiconductor | Active NPN, 200 mA, 40 V, TO-92-3; exact orderable code in manufacturer table | Manufacturer page identifies active status. |
| 2N3906BU | ON Semiconductor | PNP, -40 V, -200 mA, TO-92 3L; exact BU bulk code in datasheet | Electrical values are signed for PNP polarity. |
| IRF540NPBF | Infineon Technologies | Active N-channel MOSFET, 100 V, 33 A, 44 mΩ max at stated test conditions, TO-220 | Do not infer current capability without thermal conditions. |
| ESP32-WROOM-32 | Espressif Systems | 4 MB flash, dual-core LX6 up to 240 MHz, Wi-Fi/Bluetooth, 3.0–3.6 V | **NRND** — Not Recommended For New Designs. Flag lifecycle visibly. |

## Official source references

- LM358N / LM358AN: [ON Semiconductor datasheet](https://www.onsemi.com/pdf/datasheet/lm358a-d.pdf). Ordering information lists both exact variants as 8-DIP, 0–70 °C; separate electrical tables specify their different offset performance.
- 2N3904BU: [ON Semiconductor product page](https://www.onsemi.com/products/discrete-power-modules/general-purpose-and-low-vcesat-transistors/2n3904t), [official datasheet](https://www.onsemi.com/download/data-sheet/pdf/pzt3904-d.pdf). Exact BU order code and TO-92 package are listed in the datasheet; the TO-92 dissipation limit is 625 mW.
- 2N3906BU: [ON Semiconductor datasheet](https://www.onsemi.com/download/data-sheet/pdf/pzt3906-d.pdf). Exact BU code and TO-92 3L package are listed alongside the shared series electrical limits.
- IRF540NPBF: [Infineon product page](https://www.infineon.com/part/IRF540N), [official datasheet](https://www.infineon.com/assets/row/public/documents/24/49/infineon-irf540npbf-datasheet-en.pdf).
- ESP32-WROOM-32: [Espressif official datasheet](https://documentation.espressif.com/esp32_wroom-32_datasheet_en.pdf). The document explicitly marks this module NRND.

## Images, rights, pricing and publication

- No image URLs are supplied. Datasheet/product-page artwork is not treated as permission to copy or host imagery.
- Image reuse rights remain UNKNOWN for all six records.
- No Mitra sale price, supplier quote, local stock or availability is asserted.
- The six rows are intended only for safe enrichment of existing PENDING exact manufacturer + MPN records. Existing reviewed records must remain untouched.
- ESP32-WROOM-32 must carry its NRND lifecycle warning; do not silently present it as a recommended new design.

## Batch totals

- Exact candidates researched: 6
- Official manufacturer sources: 6
- Datasheet/product source URLs: 6
- Image rights approved: 0
- Ready for public sale: 0
