# Priority enrichment pilot — manufacturer-source evidence

**Prepared:** 2026-12-25  
**Records:** 7 exact MPNs already present in the 1,073-record catalogue  
**Status:** Research draft; not imported, verified, published or sale-ready.

This pilot demonstrates the intended simple workflow: use the existing exact manufacturer + MPN, research the manufacturer's public product page/datasheet, write structured technical fields into the canonical CSV, then review. It does not use supplier API credentials.

## Pilot records

| Manufacturer part | Category | Source finding | Lifecycle |
|---|---|---|---|
| Analog Devices ADXL345BCCZ | Sensors | Official ADI product page and Rev. G datasheet identify the exact package and selectable ±2/4/8/16 g ranges, I²C/SPI, 2.0–3.6 V and -40 to +85 °C. | Production |
| Nexperia 74HC595D,118 | Semiconductors | Nexperia identifies orderable code 935009160118, SO16/SOT109-1, 8-bit shift register, 2.0–6.0 V and -40 to +125 °C. | Active |
| Espressif ESP32-WROOM-32 | Communication & RF | Official datasheet gives dual-core LX6 up to 240 MHz, Wi-Fi 802.11b/g/n, Bluetooth 4.2, 4 MB flash, 3.0–3.6 V, -40 to +85 °C and 18 × 25.5 × 3.1 mm. | NRND |
| ST L293D | Power electronics | ST product page/datasheet identifies four-channel driver, 600 mA/channel, 1.2 A non-repetitive peak, clamp diodes and 16-lead package. | Volume production on ST product page |
| NXP PCA9685PW,112 | Power electronics | Exact order code 935285129112 is shown as End of Life in NXP package-quality data. The base PCA9685 remains active; the exact orderable suffix must not be conflated with other suffixes. | End of Life for ,112 |
| Microchip ATMEGA328P-AU | Semiconductors | Microchip's family page lists the AU ordering variant and 32 KB flash, 2 KB SRAM, 1 KB EEPROM, 1.8–5.5 V and 32-pin variants. | NRND |
| WIZnet WIZ820IO | Communication & RF | Official WIZnet documentation identifies the W5200 Ethernet module, SPI, 3.3 V and 8 hardware sockets; the documentation warns against new designs and says technical support has ended. | NRND / support ended |

## Source pages and datasheets

- ADXL345BCCZ — [Analog Devices product page](https://www.analog.com/en/products/adxl345.html), [official datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/ADXL345.pdf).
- 74HC595D,118 — [Nexperia 74HC595/74HCT595 product page](https://www.nexperia.com/products/analog-logic-ics/logic/flip-flops-latches-registers-counters-dividers/shift-registers/serie/74hc595-74hct595), [official datasheet](https://assets.nexperia.com/documents/data-sheet/74HC_HCT595.pdf).
- ESP32-WROOM-32 — [Espressif module page](https://www.espressif.com/en/products/modules/esp32/wroom-32), [official datasheet](https://documentation.espressif.com/esp32_wroom-32_datasheet_en.pdf).
- L293D — [ST product page](https://www.st.com/content/st_com/en/products/motor-drivers/brushed-dc-motor-drivers/l293d.html), [official datasheet](https://www.st.com/resource/en/datasheet/l293d.pdf).
- PCA9685PW,112 — [NXP product page](https://www.nxp.com/products/power-drivers/lighting-driver-and-controller-ics/led-drivers/16-channel-12-bit-pwm-fm-plus-ic-bus-led-driver:PCA9685), [exact package declaration](https://www.nxp.com/webapp/chemical-content/PCA9685PW_cm_112.html), [official datasheet](https://www.nxp.com/docs/en/data-sheet/PCA9685.pdf).
- ATMEGA328P-AU — [Microchip ATmega328P product page](https://www.microchip.com/en-us/product/ATmega328P).
- WIZ820IO — [WIZnet official documentation](https://docs.wiznet.io/Product/Modules/Ethernet-Module/wiz820io), [official user manual](https://www.wiznet.io/wp-content/uploads/wiznethome/Network%20Module/WIZ820io/Document/WIZ820io_User_Manual_V1.0.pdf).

## Image status

No image URL is included in the pilot CSV. Manufacturer pages display product imagery or CAD imagery, but page visibility alone is not proof that Mitra may copy, host, hotlink or republish it. Image rights remain UNKNOWN until permission/licence is documented. Do not replace these blanks with distributor thumbnails or visually similar images.

## Upload and publication status

- The CSV is a review draft only; it has not been sent to Supabase.
- The current production candidate table still needs the approved additive migration for `image_source_name` and `image_source_url`.
- The current bulk uploader ignores duplicate manufacturer + MPN rows. These seven records already exist, so a safe pending-candidate enrichment/merge path must be implemented and tested before this pilot can update them.
- All candidates must remain PENDING until exact MPN, technical facts, lifecycle and image rights are reviewed.
- No price, stock, supplier offer, or checkout state is included.
