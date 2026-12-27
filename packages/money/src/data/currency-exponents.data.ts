/**
 * The minor digits of the currencies that do not have 2, from the ISO 4217
 * current currency list published on 2026-09-17 by SIX, checked on
 * 2026-12-23:
 * https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml
 * The entries the list gives no minor unit, such as gold (`XAU`), are left out.
 */
export const currencyExponents: ReadonlyMap<string, number> =
    /* @__PURE__ */ (() =>
        new Map([
            ...[
                "BIF",
                "CLP",
                "DJF",
                "GNF",
                "ISK",
                "JPY",
                "KMF",
                "KRW",
                "PYG",
                "RWF",
                "UGX",
                "UYI",
                "VND",
                "VUV",
                "XAF",
                "XOF",
                "XPF",
            ].map((code) => [code, 0] as const),
            ...["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"].map(
                (code) => [code, 3] as const,
            ),
            ...["CLF", "UYW"].map((code) => [code, 4] as const),
        ]))();
