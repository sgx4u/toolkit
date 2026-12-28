# @sgx4u/locale

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Countries, currencies and languages: 25 exports of typed reference data: countries, currencies, calling codes, languages, subdivisions, groups of countries, the units a country uses and how it writes a postal address, with names in any locale.
    - Translated messages: 8 functions that write ICU MessageFormat messages with FormatJS tags, fall back by locale, compare catalogs with the source, and make a pseudo-translation.
    - India: 14 functions that read a PAN, a GSTIN, a CIN, an IFSC and a PIN code, name the bank, the states and the districts, list the GST states and the districts of each, work out GST, and write and read UPI payment links.
