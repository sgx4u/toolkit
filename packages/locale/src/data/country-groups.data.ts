/**
 * The member countries of each group, as of 2026-12-23.
 *
 * - European Union and eurozone: Unicode CLDR 49.0.0.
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
 * - European Economic Area: the European Union, Iceland, Liechtenstein and
 *   Norway. Schengen area: the European Economic Area without Cyprus and Ireland,
 *   and Switzerland.
 * - SEPA: the European Payments Council, EPC409-09 version 8.0 of
 *   24 December 2025.
 * - EFTA, the Gulf Cooperation Council and ASEAN: their member states.
 *
 * Each list was checked on 2026-12-23 against:
 *
 * - europeanUnion: https://european-union.europa.eu/principles-countries-history/eu-countries_en
 * - eurozone: https://european-union.europa.eu/institutions-law-budget/euro/countries-using-euro_en
 * - europeanEconomicArea: https://www.efta.int/eea
 * - europeanFreeTradeAssociation: https://www.efta.int/about-efta/european-free-trade-association
 * - schengenArea: https://home-affairs.ec.europa.eu/policies/schengen/schengen-area_en
 * - sepa: https://www.europeanpaymentscouncil.eu/document-library/other/epc-list-sepa-scheme-countries
 * - gulfCooperationCouncil: https://www.gcc-sg.org/en/AboutUs/Pages/default.aspx
 * - asean: https://www.meti.gov.sg/trade-international-economic-relations/international-platforms-/association-of-southeast-asian-nations--asean-/
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */
export const countryGroups = {
    europeanUnion:
        "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK",
    europeanEconomicArea:
        "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK",
    eurozone: "AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK",
    schengenArea:
        "AT BE BG CH CZ DE DK EE ES FI FR GR HR HU IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK",
    sepa: "AD AL AT AX BE BG BL CH CY CZ DE DK EE ES FI FR GB GF GG GI GP GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MF MK MQ MT NL NO PL PM PT RE RO RS SE SI SK SM VA YT",
    europeanFreeTradeAssociation: "CH IS LI NO",
    gulfCooperationCouncil: "AE BH KW OM QA SA",
    asean: "BN ID KH LA MM MY PH SG TH TL VN",
} as const;
