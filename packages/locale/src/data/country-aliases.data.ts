/**
 * Other names of countries, joined with "|". Checked 2026-12-23.
 * Sources:
 *
 * - Short and variant names: Unicode CLDR 49.0.0.
 *
 * Copyright © 2001–2026 Unicode, Inc.
 * UNICODE LICENSE V3
 *
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of data files and any associated documentation (the "Data Files") or
 * software and any associated documentation (the "Software") to deal in the
 * Data Files or Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, and/or sell
 * copies of the Data Files or Software, and to permit persons to whom the
 * Data Files or Software are furnished to do so, provided that either (a)
 * this copyright and permission notice appear with all copies of the Data
 * Files or Software, or (b) this copyright and permission notice appear in
 * associated Documentation.
 *
 * THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
 * KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
 * THIRD PARTY RIGHTS.
 *
 * IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
 * BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
 * OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
 * WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
 * ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
 * FILES OR SOFTWARE.
 *
 * Except as contained in this notice, the name of a copyright holder shall
 * not be used in advertising or otherwise to promote the sale, use or other
 * dealings in these Data Files or Software without prior written
 * authorization of the copyright holder.
 *
 * SPDX-License-Identifier: Unicode-3.0
 *
 * - GeoNames countryInfo.txt (https://www.geonames.org), by GeoNames, under
 * the Creative Commons Attribution 4.0 License
 * (https://creativecommons.org/licenses/by/4.0/). Changed: only some columns are
 * kept.
 *
 * - Everyday and formal names listed in scripts/sources.json.
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */
export const countryAliases: Readonly<Record<string, string>> = {
    AE: "UAE|Emirates",
    AG: "Antigua and Barbuda",
    AX: "Aland Islands",
    BA: "Bosnia|Bosnia and Herzegovina",
    BL: "Saint Barthelemy",
    BN: "Brunei Darussalam",
    BO: "Plurinational State of Bolivia|Bolivia, Plurinational State of",
    BQ: "Bonaire, Saint Eustatius and Saba |Bonaire, Sint Eustatius and Saba",
    CC: "Cocos Islands",
    CD: "Congo (DRC)|Democratic Republic of the Congo|DR Congo|Congo, Democratic Republic of the|DRC",
    CG: "Congo (Republic)|Republic of the Congo|Congo",
    CI: "Ivory Coast",
    CN: "PRC|People's Republic of China",
    CV: "Cabo Verde",
    CW: "Curacao",
    CZ: "Czech Republic",
    FK: "Falkland Islands (Islas Malvinas)|Falkland Islands (Malvinas)",
    FM: "Federated States of Micronesia|Micronesia, Federated States of",
    GB: "UK|Great Britain|Britain|United Kingdom of Great Britain and Northern Ireland",
    GS: "South Georgia and the South Sandwich Islands",
    HK: "Hong Kong",
    HM: "Heard & McDonald Islands|Heard Island and McDonald Islands",
    IE: "Republic of Ireland",
    IR: "Islamic Republic of Iran|Iran, Islamic Republic of",
    KN: "Saint Kitts and Nevis",
    KP: "DPRK|Democratic People's Republic of Korea|Korea, Democratic People's Republic of",
    KR: "Republic of Korea|Korea, Republic of",
    LA: "Lao People's Democratic Republic|Lao|Lao PDR",
    LC: "Saint Lucia",
    MD: "Republic of Moldova|Moldova, Republic of",
    MF: "Saint Martin|Saint Martin (French part)",
    MK: "Macedonia",
    MM: "Myanmar|Burma",
    MO: "Macao|Macau",
    NL: "The Netherlands|Holland|Netherlands, Kingdom of the|Kingdom of the Netherlands",
    NR: "Naoero",
    NZ: "Aotearoa New Zealand",
    PM: "Saint Pierre and Miquelon",
    PN: "Pitcairn",
    PS: "Palestine|Palestinian Territory|Palestine, State of|State of Palestine",
    RE: "Reunion",
    RU: "Russian Federation",
    SH: "St. Helena|Saint Helena",
    SJ: "Svalbard and Jan Mayen",
    SK: "Slovak Republic",
    ST: "Sao Tome and Principe",
    SX: "Sint Maarten (Dutch part)",
    SY: "Syrian Arab Republic",
    SZ: "Swaziland",
    TC: "Turks and Caicos Islands",
    TF: "French Southern Territories",
    TL: "East Timor|Timor Leste",
    TR: "Turkey",
    TT: "Trinidad and Tobago",
    TW: "Taiwan, Province of China",
    TZ: "United Republic of Tanzania|Tanzania, United Republic of",
    UM: "United States Minor Outlying Islands",
    US: "US|USA|U.S.A.|U.S.|United States of America|America",
    VA: "Vatican|Holy See|Holy See (Vatican City State)",
    VC: "Saint Vincent and the Grenadines",
    VE: "Bolivarian Republic of Venezuela|Venezuela, Bolivarian Republic of",
    VG: "Virgin Islands, British",
    VI: "Virgin Islands, U.S.",
    VN: "Viet Nam",
    WF: "Wallis and Futuna",
};
