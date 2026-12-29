import { assertLocale } from "../utils/assert-locale.util.js";

/**
 * The `parentLocales` of Unicode CLDR: a locale whose next catalog is not the
 * one that cutting its tag would give.
 */
const parentGroups: [parent: string, language: string, regions: string][] = [
    [
        "en-001",
        "en",
        "150 AG AI AU BB BM BS BW BZ CC CK CM CX CY DG DM ER FJ FK FM GB GD GG GH GI GM GS GY HK ID IE IL IM IN IO JE JM KE KI KN KY LC LR LS MG MO MS MT MU MV MW MY NA NF NG NR NU NZ PG PK PN PW RW SB SC SD SG SH SL SS SX SZ TC TK TO TT TV TZ UG VC VG VU WS ZA ZM ZW",
    ],
    [
        "en-150",
        "en",
        "AT BE CH CZ DE DK EE ES FI FR GE HU IT LT LV NL NO PL PT RO SE SI SK UA",
    ],
    [
        "es-419",
        "es",
        "AR BO BR BZ CL CO CR CU DO EC GT HN JP MX NI PA PE PR PY SV US UY VE",
    ],
    ["pt-PT", "pt", "AO CH CV FR GQ GW LU MO MZ ST TL"],
    ["zh-Hant-HK", "zh-Hant", "MO"],
];

/** The parents of CLDR that are not about a region. */
const otherParents: [locale: string, parent: string][] = [
    ["hi-Latn", "en-IN"],
    ["en-001", "en"],
    ["nb", "no"],
    ["nn", "no"],
    ["no-NO", "no"],
];

/** The languages CLDR lists as written in a script that is not their usual one. */
const languagesOfSeveralScripts =
    "az bal blt bm bs byn cu dje dyo ff ha iu kaa kk kok ks ku kxv ky ml mn mni ms pa sat sd shi so sr suz sw tg ug uz vai wo yo yue zh";

/**
 * Lists the locales whose catalogs to try for a locale, most specific first.
 *
 * The list starts with the tag in its canonical form, without extensions such
 * as `-u-ca-buddhist`. For a language written in several scripts, the script
 * the tag implies is added, and a parent in another script is left out, so
 * Traditional Chinese never falls back to `zh`. The parent locales of Unicode
 * CLDR are followed, such as `es-419` for Latin American Spanish and `pt-PT`
 * for Portuguese outside Brazil. `getMessage` also tries the catalogs of other
 * regions, which this list does not name.
 *
 * To choose which locale to show a user, use `negotiateLanguage` of
 * `@sgx4u/http`.
 *
 * @throws `RangeError` when `locale` is not a BCP 47 language tag.
 *
 * @example
 * getLocaleFallbacks("zh-TW");
 * // ["zh-TW", "zh-Hant-TW", "zh-Hant"]
 *
 * @example
 * getLocaleFallbacks("es-MX");
 * // ["es-MX", "es-419", "es"]
 *
 * @see {@link getMessage}
 */
export function getLocaleFallbacks(locale: string): string[] {
    const tag = assertLocale("getLocaleFallbacks", "locale", locale);
    const { language, region, baseName } = tag;
    const script = tag.script ?? likelyScript(language, region);
    const usualScript = likelyScript(language);
    const isScriptNamed =
        tag.script !== undefined ||
        languagesOfSeveralScripts.split(" ").includes(language);
    const scripted =
        isScriptNamed && script !== undefined
            ? `${language}-${script}`
            : undefined;
    const locales = new Set([baseName]);

    // A variant, such as `ca-valencia`, is tried first and then dropped.
    const plain = [language, tag.script, region].filter(Boolean).join("-");
    locales.add(plain);

    if (region !== undefined) {
        if (scripted !== undefined) locales.add(`${scripted}-${region}`);
        if (script === likelyScript(language, region)) {
            locales.add(`${language}-${region}`);
        }

        const key =
            script === usualScript
                ? `${language}-${region}`
                : `${language}-${script}-${region}`;
        addParents(locales, key);
    }

    if (scripted !== undefined) locales.add(scripted);
    if (script === usualScript) {
        locales.add(language);
        addParents(locales, language);
    } else if (scripted !== undefined) {
        addParents(locales, scripted);
    }

    return [...locales];
}

/** The script a language is most likely written in, here or anywhere. */
function likelyScript(language: string, region?: string): string | undefined {
    const tag = region === undefined ? language : `${language}-${region}`;

    return new Intl.Locale(tag).maximize().script;
}

/** Adds the CLDR parents of a locale, nearest first. */
function addParents(locales: Set<string>, locale: string): void {
    for (
        let parent = findParent(locale);
        parent !== undefined;
        parent = findParent(parent)
    ) {
        locales.add(parent);
    }
}

/** The CLDR parent of one locale, if it has one. */
function findParent(locale: string): string | undefined {
    const cut = locale.lastIndexOf("-");
    const language = locale.slice(0, cut);
    const region = locale.slice(cut + 1);
    const group = parentGroups.find(
        ([, of, regions]) =>
            of === language && regions.split(" ").includes(region),
    );

    return group?.[0] ?? otherParents.find(([of]) => of === locale)?.[1];
}
