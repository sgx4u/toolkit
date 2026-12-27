/**
 * Writes the files of `src/data` from their sources, formats them and records
 * a hash of each in `scripts/data-hashes.json`, so a test can tell that a
 * file was edited by hand.
 *
 * Run it from the package folder: `node scripts/write-data.mjs [cache-folder]`.
 * Without a cache folder every source is downloaded again. With one, a file
 * that is already in it is used. A source without a versioned address is
 * pinned by the hash in scripts/sources.json: a different file stops the run.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

// The validate package exports no table of calling codes, so the source file is
// read by its address.
const { phoneCallingCodes } = await import(
    new URL("../../validate/src/data/phone-number.data.ts", import.meta.url)
        .href
);
const cldrVersion = "49.0.0";
const addressCommit = "5ef3a927bdd6002bf25c5c09029347bebf57a57b";
const packageFolder = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
);
const cacheFolder = path.resolve(
    process.argv[2] ?? mkdtempSync(path.join(tmpdir(), "locale-data-")),
);
const sources = JSON.parse(
    readFileSync(path.join(packageFolder, "scripts/sources.json"), "utf8"),
);

const unicodeNotice = `Unicode CLDR ${cldrVersion}.

Copyright © 2001–2026 Unicode, Inc.
UNICODE LICENSE V3

Permission is hereby granted, free of charge, to any person obtaining a
copy of data files and any associated documentation (the "Data Files") or
software and any associated documentation (the "Software") to deal in the
Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell
copies of the Data Files or Software, and to permit persons to whom the
Data Files or Software are furnished to do so, provided that either (a)
this copyright and permission notice appear with all copies of the Data
Files or Software, or (b) this copyright and permission notice appear in
associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS.

IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall
not be used in advertising or otherwise to promote the sale, use or other
dealings in these Data Files or Software without prior written
authorization of the copyright holder.

SPDX-License-Identifier: Unicode-3.0`;
const geoNamesNotice = `GeoNames countryInfo.txt (https://www.geonames.org), by GeoNames, under
the Creative Commons Attribution 4.0 License
(https://creativecommons.org/licenses/by/4.0/). Changed: only some columns are
kept.`;
// The notices of the phone data travel with the codes taken from it.
const phoneNotice = `the numbering plans of @sgx4u/validate.

${/\/\*\*([\s\S]*?)\*\//
    .exec(
        readFileSync(
            path.join(
                packageFolder,
                "../validate/src/data/phone-number.data.ts",
            ),
            "utf8",
        ),
    )[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/^ \* ?/, ""))
    .join("\n")
    .trim()}`;

const fileNames = [];

/** Downloads `url` once and returns its text, or `undefined` for a 404. */
async function read(url) {
    mkdirSync(cacheFolder, { recursive: true });
    const file = path.join(
        cacheFolder,
        createHash("sha256").update(url).digest("hex"),
    );
    if (existsSync(file)) return readFileSync(file, "utf8") || undefined;

    const response = await fetch(url);
    if (!response.ok && response.status !== 404) {
        throw new Error(`${response.status} for ${url}`);
    }
    const text = response.ok ? await response.text() : "";
    writeFileSync(file, text);

    return text || undefined;
}

/** Reads a source without a versioned address and checks its pinned hash. */
async function readPinned(name, url) {
    const text = await read(url);
    const hash = createHash("sha256")
        .update(text?.replaceAll("\r\n", "\n") ?? "")
        .digest("hex");
    if (hash !== sources.pinned[name]) {
        throw new Error(
            `${url} changed. Review it, then set pinned.${name} to ${hash} and checked to today in scripts/sources.json.`,
        );
    }

    return text;
}

/** Reads a JSON file of a CLDR package, or `undefined` when it has none. */
async function readCldr(name) {
    const [pack, ...rest] = name.split("/");
    const text = await read(
        `https://cdn.jsdelivr.net/npm/${pack}@${cldrVersion}/${rest.join("/")}`,
    );

    return text === undefined ? undefined : JSON.parse(text);
}

/** Reads one of the supplemental tables of CLDR. */
const supplemental = async (name) =>
    (await readCldr(`cldr-core/supplemental/${name}.json`)).supplemental;

/** Writes a data file with its notice and notes its name for the hashes. */
function writeData(name, about, code) {
    const comment = `/**
${about
    .split("\n")
    .map((line) => ` * ${line}`.trimEnd())
    .join("\n")}
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */
`;
    writeFileSync(
        path.join(packageFolder, "src/data", name),
        `${comment}${code}\n`,
    );
    fileNames.push(name);
}

/** The code of a type that is one of the codes. */
const union = (name, codes) =>
    `export type ${name} =\n${codes.map((code) => `    | "${code}"`).join("\n")};`;

/** A value as code. */
const json = (value) => JSON.stringify(value);

const [territoryNames, codeMappings, currencyData, territoryInfo] = [
    (await readCldr("cldr-localenames-full/main/en/territories.json")).main.en
        .localeDisplayNames.territories,
    (await supplemental("codeMappings")).codeMappings,
    (await supplemental("currencyData")).currencyData.region,
    (await supplemental("territoryInfo")).territoryInfo,
];
const geoNames = new Map(
    (
        await readPinned(
            "geoNames",
            "https://download.geonames.org/export/dump/countryInfo.txt",
        )
    )
        .split("\n")
        .filter((line) => line !== "" && !line.startsWith("#"))
        .map((line) => line.split("\t"))
        .map((columns) => [columns[0], columns]),
);
const sixXml = await readPinned(
    "six",
    "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
);
const sixPublished = /Pblshd="([^"]+)"/.exec(sixXml)[1];
const loc = (
    await readPinned(
        "libraryOfCongress",
        "https://www.loc.gov/standards/iso639-2/ISO-639-2_utf-8.txt",
    )
)
    .replace(/^\uFEFF/, "")
    .split("\n")
    .map((line) => line.split("|"))
    .filter((parts) => parts[2]);

// Currencies: ISO 4217 list one, one record for each code.
const currencies = new Map();
for (const [, entry] of sixXml.matchAll(/<CcyNtry>([\s\S]*?)<\/CcyNtry>/g)) {
    /** The text of a tag of the entry. */
    const tag = (name) =>
        new RegExp(`<${name}(?: [^>]*)?>([^<]*)</${name}>`).exec(entry)?.[1];
    const code = tag("Ccy");
    if (code === undefined) continue;
    const digits = tag("CcyMnrUnts");
    currencies.set(code, {
        code,
        numeric: tag("CcyNbr"),
        minorDigits: /^\d+$/.test(digits) ? Number(digits) : undefined,
        name: tag("CcyNm").trim(),
    });
}
const currencyRecords = [...currencies.values()].sort((left, right) =>
    left.code < right.code ? -1 : 1,
);

// Languages: ISO 639-1 codes of the Library of Congress list.
const englishLanguages = (
    await readCldr("cldr-localenames-full/main/en/languages.json")
).main.en.localeDisplayNames.languages;
const likelySubtags = (await supplemental("likelySubtags")).likelySubtags;
const scripts = (await readCldr("cldr-core/scriptMetadata.json"))
    .scriptMetadata;
const languages = [];
for (const [alpha3, bibliographic, code, english] of loc.sort((left, right) =>
    left[2] < right[2] ? -1 : 1,
)) {
    const own = await readCldr(
        `cldr-localenames-full/main/${code}/languages.json`,
    );
    const nativeName =
        own?.main[code].localeDisplayNames.languages[code] ??
        sources.nativeNames[code];
    if (nativeName === undefined) throw new Error(`No native name: ${code}`);
    const script = likelySubtags[code]?.split("-")[1];
    // The list puts the bibliographic code first when the two differ.
    languages.push({
        code,
        alpha3: bibliographic || alpha3,
        bibliographicCode: bibliographic ? alpha3 : undefined,
        name: englishLanguages[code] ?? english.split(";")[0],
        nativeName,
        direction: scripts[script]?.rtl === "YES" ? "rtl" : "ltr",
    });
}
const languageCodes = new Set(languages.map((language) => language.code));

// Countries: ISO 3166-1, and Kosovo under its user-assigned code.
const alpha2Codes = Object.keys(codeMappings)
    .filter(
        (code) =>
            /^[A-Z]{2}$/.test(code) &&
            geoNames.has(code) &&
            codeMappings[code]._alpha3 !== undefined &&
            !["AN", "CS"].includes(code),
    )
    .sort();
/** The ISO 639-1 codes of a country's official languages, corrected. */
const officialLanguages = (code) => {
    const population = territoryInfo[code]?.languagePopulation ?? {};
    const added = sources.officialLanguages.codes[code] ?? [];
    const official = Object.entries(population)
        .filter(
            ([tag, value]) =>
                ["official", "de_facto_official"].includes(
                    value._officialStatus,
                ) || added.includes(tag),
        )
        .sort(
            (left, right) =>
                Number(right[1]._populationPercent) -
                Number(left[1]._populationPercent),
        )
        .map(([tag]) => tag);
    const codes = [...official, ...added]
        .map((tag) => tag.split("_")[0])
        // Filipino has no ISO 639-1 code; it is written as Tagalog.
        .map((tag) => (tag === "fil" ? "tl" : tag))
        .filter((tag) => languageCodes.has(tag));

    const removed = sources.removedOfficialLanguages.codes[code] ?? [];
    for (const tag of removed) {
        if (!codes.includes(tag)) {
            throw new Error(`Not an official language of ${code}: ${tag}`);
        }
    }

    return [...new Set(codes)].filter((tag) => !removed.includes(tag));
};
const callingCodeByCountry = new Map(
    Object.entries(phoneCallingCodes).flatMap(([callingCode, regions]) =>
        regions.map((region) => [region, callingCode]),
    ),
);
const countries = alpha2Codes.map((code) => {
    const columns = geoNames.get(code);
    const isKosovo = code === "XK";

    return {
        alpha2: code,
        alpha3: isKosovo ? "XKX" : codeMappings[code]._alpha3,
        numeric: isKosovo ? undefined : codeMappings[code]._numeric,
        name: territoryNames[code],
        continent: sources.continents.names[code] ?? columns[8],
        capital:
            sources.capitals.names[code] ?? (columns[5].trim() || undefined),
        currencies: (currencyData[code] ?? [])
            .flatMap((entry) => Object.entries(entry))
            .filter(
                ([currency, use]) =>
                    use._to === undefined &&
                    use._tender !== "false" &&
                    currencies.has(currency),
            )
            .map(([currency]) => currency),
        languages: officialLanguages(code),
        callingCode: callingCodeByCountry.get(code),
        topLevelDomain: sources.unlistedDomains.codes.includes(code)
            ? undefined
            : columns[9] || undefined,
    };
});
const countryCodes = new Set(alpha2Codes);

writeData(
    "countries.data.ts",
    `The countries of ISO 3166-1, and Kosovo under the user-assigned code XK.
Checked ${sources.checked}. Sources:

- English names, alpha-3 and numeric codes, currencies in use and official
  languages: ${unicodeNotice}

- Continent, capital and top-level domain: ${geoNamesNotice}

- Calling codes: ${phoneNotice}

- Capitals and continents that are corrected, domains that are left out, and
  official languages that are added or removed after the Wikipedia lists and
  articles, are listed in scripts/sources.json.`,
    `import type { CountryType } from "../get-country/get-country.type.js";

/**
 * Every country of ISO 3166-1, and Kosovo, in the order of the alpha-2 code.
 *
 * Kosovo is not in ISO 3166-1. It is listed as \`XK\` and \`XKX\`, codes that
 * are user-assigned and that the European Union and payment services use; it
 * has no numeric code. A disputed territory or name follows the sources.
 *
 * @example
 * COUNTRIES.length // 250
 * COUNTRIES[0]?.name // "Andorra"
 * @see {@link getCountry} Looks one country up by a code.
 * @see {@link listCountries} Lists them by name.
 */
export const COUNTRIES: readonly CountryType[] = ${json(countries)};`,
);

const sharedCallingCodes = Object.fromEntries(
    Object.entries(phoneCallingCodes)
        .map(([callingCode, regions]) => [
            callingCode,
            regions.filter((region) => countryCodes.has(region)),
        ])
        .filter(([, regions]) => regions.length > 1),
);
writeData(
    "calling-codes.data.ts",
    `The countries of each shared calling code, the main country first.
Checked ${sources.checked}. Source: ${phoneNotice}`,
    `export const callingCodeCountries: Readonly<Record<string, readonly string[]>> = ${json(sharedCallingCodes)};`,
);

const aliases = countries.flatMap((country) => {
    const code = country.alpha2;
    const names = [
        territoryNames[`${code}-alt-short`],
        territoryNames[`${code}-alt-variant`],
        geoNames.get(code)[4],
        ...(sources.countryAliases[code] ?? []),
    ].filter((name) => name !== undefined && name !== country.name);

    return names.length === 0 ? [] : [[code, [...new Set(names)].join("|")]];
});
writeData(
    "country-aliases.data.ts",
    `Other names of countries, joined with "|". Checked ${sources.checked}.
Sources:

- Short and variant names: ${unicodeNotice}

- ${geoNamesNotice}

- Everyday and formal names listed in scripts/sources.json.`,
    `export const countryAliases: Readonly<Record<string, string>> = ${json(Object.fromEntries(aliases))};`,
);

writeData(
    "currencies.data.ts",
    `The active currencies of ISO 4217, list one, published ${sixPublished} by SIX,
the maintenance agency of the standard, at
https://www.six-group.com/en/products-services/financial-information/data-standards.html.
Only the codes, the minor unit digits and the names are kept. Checked
${sources.checked}.`,
    `import type { CurrencyType } from "../get-currency/get-currency.type.js";

/**
 * Every active currency of ISO 4217, in the order of the code, with the funds,
 * the metals and the \`X\` codes.
 *
 * @example
 * CURRENCIES.find((currency) => currency.code === "HUF")?.minorDigits // 2
 * @see {@link getCurrency} Looks one currency up by a code.
 * @see {@link listCurrencies} Lists the currencies countries use.
 */
export const CURRENCIES: readonly CurrencyType[] = ${json(currencyRecords)};`,
);

writeData(
    "languages.data.ts",
    `The languages of ISO 639-1. Checked ${sources.checked}. Sources:

- Codes, and the English name where CLDR has none: the ISO 639-2 list of the
  Library of Congress, a work of the United States government.
- English names, native names and writing direction: ${unicodeNotice}

- Native names CLDR does not have: Wikidata (https://www.wikidata.org), under
  CC0 1.0, listed in scripts/sources.json.`,
    `import type { LanguageType } from "../get-language/get-language.type.js";

/**
 * Every language of ISO 639-1, in the order of the two-letter code.
 *
 * A native name is written as the language writes it inside a sentence, so
 * some start with a lower-case letter. A language without a native name of its
 * own in the sources has its English name.
 *
 * @example
 * LANGUAGES.length // 183
 * LANGUAGES.find((language) => language.code === "ta")?.nativeName // "தமிழ்"
 * @see {@link getLanguage} Looks one language up by a code.
 * @see {@link listLanguages} Lists them by name.
 */
export const LANGUAGES: readonly LanguageType[] = ${json(languages)};`,
);

// Subdivisions: the ISO 3166-2 tree CLDR holds, with its English names.
const containment = (await supplemental("subdivisionContainment"))
    .subdivisionContainment;
const subdivisionNames = (
    await readCldr("cldr-subdivisions-full/subdivisions/en/en.json")
).subdivisions.localeDisplayNames.subdivisions;
const nameOverrides = new Map(
    sources.subdivisionNames.flatMap((group) => Object.entries(group.names)),
);
const overridden = new Set();
const subdivisions = {};
for (const country of alpha2Codes) {
    const entries = [];
    /** Adds the parts of a part, each followed by its own parts. */
    const visit = (parent, parentSuffix) => {
        for (const id of containment[parent]?._contains ?? []) {
            const suffix = id.slice(2).toUpperCase();
            const code = `${country}-${suffix}`;
            // CN-HK and its like are countries with a record of their own.
            if (sources.unnamedSubdivisions.includes(code)) continue;
            if (nameOverrides.has(code)) overridden.add(code);
            // Footnote marks of the source are not part of a name.
            const name = (nameOverrides.get(code) ?? subdivisionNames[id])
                ?.replace(/[⁰¹²³⁴-⁹†]+/g, "")
                .trim();
            if (name === undefined) throw new Error(`No name: ${code}`);
            if (/[;=>]/.test(name)) throw new Error(`Separator in ${name}`);
            entries.push(
                `${suffix}=${name}${parentSuffix ? `>${parentSuffix}` : ""}`,
            );
            visit(id, suffix);
        }
    };
    visit(country);
    if (entries.length > 0) subdivisions[country] = entries.join(";");
}
for (const code of nameOverrides.keys()) {
    if (!overridden.has(code)) throw new Error(`No subdivision: ${code}`);
}
writeData(
    "subdivisions.data.ts",
    `The ISO 3166-2 subdivisions of each country, as \`suffix=name\` or
\`suffix=name>parent suffix\`, joined with ";". Checked ${sources.checked}.
Sources:

- ${unicodeNotice}

- Corrected names: Wikidata (https://www.wikidata.org), under CC0 1.0, and
  official spellings, listed in scripts/sources.json.`,
    `export const subdivisionsByCountry: Readonly<Record<string, string>> = ${json(subdivisions)};`,
);

// Other names of subdivisions.
const subdivisionAliases = sources.subdivisionAliases.names;
for (const code of Object.keys(subdivisionAliases)) {
    const [country, suffix] = code.split("-");
    const entries = subdivisions[country]?.split(";") ?? [];
    if (!entries.some((entry) => entry.startsWith(`${suffix}=`))) {
        throw new Error(`No subdivision: ${code}`);
    }
}
writeData(
    "subdivision-aliases.data.ts",
    `Other names of subdivisions, listed in scripts/sources.json. Checked
${sources.checked}.`,
    `export const subdivisionAliases: Readonly<Record<string, readonly string[]>> = ${json(subdivisionAliases)};`,
);

// Groups of countries.
const territoryContainment = (await supplemental("territoryContainment"))
    .territoryContainment;
/** Codes in order, as one text. */
const sorted = (codes) => [...codes].sort().join(" ");
const europeanUnion = territoryContainment.EU._contains;
const economicArea = [...europeanUnion, "IS", "LI", "NO"];
const groups = {
    europeanUnion: sorted(europeanUnion),
    europeanEconomicArea: sorted(economicArea),
    eurozone: sorted(territoryContainment.EZ._contains),
    schengenArea: sorted([
        ...economicArea.filter((code) => !["CY", "IE"].includes(code)),
        "CH",
    ]),
    // EPC409-09: the states, then the territories with a code of their own.
    sepa: sorted([
        ...economicArea,
        ..."AD AL CH GB MC MD ME MK RS SM VA".split(" "),
        ..."AX BL GF GG GI GP IM JE MF MQ PM RE YT".split(" "),
    ]),
    europeanFreeTradeAssociation: "CH IS LI NO",
    gulfCooperationCouncil: "AE BH KW OM QA SA",
    asean: "BN ID KH LA MM MY PH SG TH TL VN",
};
writeData(
    "country-groups.data.ts",
    `The member countries of each group, as of ${sources.checked}.

- European Union and eurozone: ${unicodeNotice}

- European Economic Area: the European Union, Iceland, Liechtenstein and
  Norway. Schengen area: the European Economic Area without Cyprus and Ireland,
  and Switzerland.
- SEPA: the European Payments Council, EPC409-09 version 8.0 of
  24 December 2025.
- EFTA, the Gulf Cooperation Council and ASEAN: their member states.

Each list was checked on ${sources.groupSources.checked} against:

${Object.entries(sources.groupSources.pages)
    .map(([group, page]) => `- ${group}: ${page}`)
    .join("\n")}`,
    `export const countryGroups = ${json(groups)} as const;`,
);

// Units a country uses.
const measurement = (await supplemental("measurementData")).measurementData;
const temperature = (await supplemental("unitPreferenceData"))
    .unitPreferenceData.temperature.weather;
// The territories of the United States follow it whatever CLDR says.
const { codes: usTerritories } = sources.usTerritories;
/** The countries whose entry passes the test, and the US territories. */
const listOf = (entries, test) =>
    sorted(
        new Set([
            ...Object.keys(entries).filter(
                (code) => countryCodes.has(code) && test(entries[code]),
            ),
            ...usTerritories,
        ]),
    );
writeData(
    "measurement.data.ts",
    `The countries that differ from kilometre, Celsius and A4 paper. Checked
${sources.checked}. Source: ${unicodeNotice}

- The territories of the United States listed in scripts/sources.json use its
  units.`,
    `export const mileCountries: string = ${json(listOf(measurement.measurementSystem, (value) => value !== "metric"))};
export const fahrenheitCountries: string = ${json(listOf(temperature, (value) => value[0].unit === "fahrenheit"))};
export const letterPaperCountries: string = ${json(listOf(measurement.paperSize, (value) => value === "US-Letter"))};`,
);

// How each country writes a postal address.
const addressSource = await read(
    `https://raw.githubusercontent.com/google/libaddressinput/${addressCommit}/common/src/main/java/com/google/i18n/addressinput/common/RegionDataConstants.java`,
);
const addressRules = new Map(
    [
        ...addressSource.matchAll(
            /map\.put\(\s*"([A-Z]{2})",\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+)\)/g,
        ),
    ]
        .filter(([, code]) => countryCodes.has(code))
        .map(([, code, texts]) => [
            code,
            JSON.parse(
                [...texts.matchAll(/"(?:[^"\\]|\\.)*"/g)]
                    .map(([text]) => JSON.parse(text))
                    .join(""),
            ),
        ]),
);
// A street has several lines already, so India needs no fields for its parts.
addressRules.get("IN").fmt = addressRules
    .get("IN")
    .fmt.replace("%T%n%F%n%L%n", "");
// The source gives no format to a country with the common one. It is written
// here, so that such a country differs from a code that is not known.
for (const rules of addressRules.values()) rules.fmt ??= "%N%n%O%n%A%n%C";

/** The countries of each value of a rule: the value, then their codes. */
function groupAddressRule(name, usual) {
    const codesByValue = {};
    for (const code of [...addressRules.keys()].sort()) {
        const value = addressRules.get(code)[name];
        if (value === undefined || value === usual) continue;
        (codesByValue[value] ??= []).push(code);
    }

    return Object.fromEntries(
        Object.entries(codesByValue)
            .sort(
                ([first, a], [second, b]) =>
                    b.length - a.length || (first < second ? -1 : 1),
            )
            .map(([value, codes]) => [value, codes.join(" ")]),
    );
}

/** The same, with the English label of each kind of field. */
const groupAddressLabel = (name) =>
    Object.fromEntries(
        Object.entries(groupAddressRule(name)).map(([kind, codes]) => {
            const label = sources.addressLabels[kind];
            if (label === undefined) throw new Error(`No label for ${kind}`);

            return [label, codes];
        }),
    );

/** The code of one exported address table. */
const addressTable = (name, about, value) =>
    `/** ${about} */\nexport const ${name}: Readonly<Record<string, string>> = ${json(value)};`;
writeData(
    "address-formats.data.ts",
    `How postal addresses are written, by alpha-2 country. Source: the address data
of libaddressinput (https://github.com/google/libaddressinput), commit
${addressCommit.slice(0, 12)}, copyright Google, under the Creative Commons
Attribution 4.0 License (https://creativecommons.org/licenses/by/4.0/).

- Changed: countries with the same value are listed together, a needed field or
  a label that is the usual one is not listed, the three lines for parts of a
  street are left out of the format of \`IN\`, and the labels are English text.
- A format holds \`%N\` recipient, \`%O\` organization, \`%A\` street, \`%D\`
  district, \`%C\` city, \`%S\` region, \`%Z\` postal code, \`%X\` sorting code and
  \`%n\` a new line. Other characters stand for themselves.`,
    [
        addressTable(
            "addressFormats",
            "The countries of each format.",
            groupAddressRule("fmt"),
        ),
        addressTable(
            "latinAddressFormats",
            "The countries of each format for an address in Latin letters.",
            groupAddressRule("lfmt"),
        ),
        addressTable(
            "requiredAddressFields",
            "The countries of each set of needed fields, when it is not `AC`.",
            groupAddressRule("require", "AC"),
        ),
        addressTable(
            "postalCodeLabels",
            "The countries of each other name of the postal code.",
            groupAddressLabel("zip_name_type"),
        ),
        addressTable(
            "regionLabels",
            "The countries of each other name of the region.",
            groupAddressLabel("state_name_type"),
        ),
        addressTable(
            "cityLabels",
            "The countries of each other name of the city.",
            groupAddressLabel("locality_name_type"),
        ),
        addressTable(
            "districtLabels",
            "The countries of each other name of the district.",
            groupAddressLabel("sublocality_name_type"),
        ),
    ].join("\n\n"),
);

writeData(
    "codes.type.ts",
    `The codes of the countries, currencies and languages in this folder.`,
    [
        `/** The alpha-2 code of a country in \`COUNTRIES\`. */\n${union("CountryCodeType", alpha2Codes)}`,
        `/** The alpha-3 code of a country in \`COUNTRIES\`. */\n${union("CountryAlpha3CodeType", countries.map((country) => country.alpha3).sort())}`,
        `/** The code of a currency in \`CURRENCIES\`. */\n${union(
            "CurrencyCodeType",
            currencyRecords.map((currency) => currency.code),
        )}`,
        `/** The two-letter code of a language in \`LANGUAGES\`. */\n${union("LanguageCodeType", [...languageCodes])}`,
    ].join("\n\n"),
);

const paths = fileNames.map((name) => path.join("src/data", name));
execFileSync(
    process.execPath,
    [
        path.join(
            packageFolder,
            "../../node_modules/prettier/bin/prettier.cjs",
        ),
        "--write",
        ...paths,
    ],
    { cwd: packageFolder },
);
const hashes = Object.fromEntries(
    fileNames.sort().map((name) => [
        name,
        createHash("sha256")
            .update(
                readFileSync(
                    path.join(packageFolder, "src/data", name),
                    "utf8",
                ).replaceAll("\r\n", "\n"),
            )
            .digest("hex"),
    ]),
);
writeFileSync(
    path.join(packageFolder, "scripts/data-hashes.json"),
    `${JSON.stringify(hashes, undefined, 4)}\n`,
);
console.log(
    `${countries.length} countries, ${currencyRecords.length} currencies, ${languages.length} languages, ${Object.keys(subdivisions).length} countries with subdivisions`,
);
