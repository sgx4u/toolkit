<div align="center">
<h1 align="center">⚙️ @sgx4u/locale ⚙️</h1>

<h3 align="center">Countries, currencies, languages and subdivisions as typed data, translated ICU messages, and Indian identifiers, GST and UPI links.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/locale` is for apps used in more than one country or language: the facts about places and money that forms need, and text in the reader's language. The only dependencies are other `@sgx4u` packages; names, plurals and formats in other languages come from `Intl`.

- [Countries, currencies and languages](#countries-currencies-and-languages) — typed data for a country picker, a currency list, a phone prefix field, a language menu or a state field.
- [Translated messages](#translated-messages) — ICU messages with the right plurals, numbers and dates, fallback between locales, and a check that finds broken translations.
- [India](#india) — PAN, GSTIN, CIN, IFSC and PIN code readers, states and districts, GST, and UPI payment links.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/locale       # pnpm
npm install @sgx4u/locale    # npm
yarn add @sgx4u/locale       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="countries-currencies-and-languages">Countries, currencies and languages</h2>

The reference data behind a form: 250 countries, 178 currencies, 183 languages, the subdivisions of 200 countries and how each country writes an address. Records are looked up by any of their codes, and names come in the user's language from `Intl.DisplayNames`. Each table is a file of its own, so `getCountry` does not load the subdivisions.

<h3 id="countries-currencies-and-languages-usage">💡 Usage</h3>

```ts
import {
    findCountryByName,
    findSubdivisionByName,
    getCountry,
    getCountryFlag,
    getCountryName,
    getCurrency,
    getMeasurementSystem,
    isCountryInGroup,
} from "@sgx4u/locale";

getCountry("in")?.callingCode;
// "91"

findCountryByName("South Korea")?.alpha2;
// "KR"

getCountryName({ country: "DE", locale: "fr" });
// "Allemagne"

getCountryFlag("IN");
// "🇮🇳"

getCurrency("HUF")?.minorDigits;
// 2

findSubdivisionByName({ country: "US", name: "california" })?.code;
// "US-CA"

isCountryInGroup({ country: "GB", group: "europeanUnion" });
// false

getMeasurementSystem("US")?.distance;
// "mile"
```

An address form asks for the fields of the country, and an address is written in its order:

```ts
import { formatAddress, getAddressFields } from "@sgx4u/locale";

getAddressFields("US").map(({ label }) => label);
// ["Name", "Organization", "Street address", "City", "State", "ZIP code"]

formatAddress({
    country: "DE",
    recipient: "Ada Byron",
    street: "Unter den Linden 77",
    city: "Berlin",
    postalCode: "10117",
    countryName: "Germany",
});
// "Ada Byron\nUnter den Linden 77\n10117 Berlin\nGermany"
```

<h3 id="countries-currencies-and-languages-conventions">📏 Conventions</h3>

- **Any code, any case.** A country is read by its alpha-2, alpha-3 or numeric code, a currency by its letters or digits, and a language by its two or three letters. `getCountryFlag`, `formatAddress` and `getAddressFields` take only the alpha-2 code, so that they load no list of countries; `getCountry` gives it.
- **An unknown code** gives `undefined`, `false` or an empty array, never a guess. `formatAddress` and `getAddressFields` use a common order of an address instead, with a region and a postal code.
- **Records are shared.** A list is a new array on every call, and the records in it are read-only.
- **Names are English.** `getCountryName`, `getCurrencyName` and `getLanguageName` give them in another locale.
- **Subdivisions follow ISO 3166-2**, which can be behind a recent change of states or counties.
- **Kosovo** is listed as `XK` and `XKX`, user-assigned codes outside ISO 3166-1, with no numeric code.
- **A disputed territory or name** follows the sources. The package takes no position.
- **Codes are types.** `CountryCodeType`, `CountryAlpha3CodeType`, `CurrencyCodeType` and `LanguageCodeType` are unions.

<h3 id="countries-currencies-and-languages-sources">📚 Data and sources</h3>

The data was checked on 23 December 2026. Each data file holds its notice.

- **Unicode CLDR 49**, under the [Unicode License v3](https://www.unicode.org/license.txt): country names and codes, currencies in use, official and native languages, subdivisions, European Union and eurozone members, and units.
- **[GeoNames](https://www.geonames.org)**, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): continents, capitals, top-level domains and some country names.
- **ISO 4217 list one**, published by SIX on 17 September 2026: currency codes, names and minor digits.
- **ISO 639-2 list of the Library of Congress**: language codes.
- **Wikidata**, under CC0: the native names CLDR lacks and subdivision names and capitals that are corrected.
- **Wikipedia**, its lists and articles on official languages: which languages are added to or removed from those of CLDR.
- **Google libphonenumber** (Apache 2.0) through `@sgx4u/validate`: calling codes.
- **[libaddressinput](https://github.com/google/libaddressinput)** of Google, commit `5ef3a927bdd6`, its data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): address formats, needed fields and their names.
- **European Payments Council**, EPC409-09 version 8.0: the SEPA area.

<br />

<h2 id="translated-messages">Translated messages</h2>

8 functions that show translated messages with the right plurals, numbers and dates, and find broken translations before users do. Messages are [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) with the tags of FormatJS.

<h3 id="translated-messages-usage">💡 Usage</h3>

```ts
import {
    checkTranslations,
    createTranslator,
    formatMessage,
    formatMessageParts,
    getLocaleFallbacks,
    pseudolocalize,
} from "@sgx4u/locale";

formatMessage({
    message: "{n, plural, =0 {No files} one {# file} other {# files}}",
    locale: "en",
    values: { n: 1234 },
});
// "1,234 files"

formatMessageParts({
    message: "Read the <link>terms</link>.",
    locale: "en",
    tags: { link: (children) => ({ href: "/terms", children }) },
});
// ["Read the ", { href: "/terms", children: ["terms"] }, "."]

const { translate } = createTranslator({
    catalogs: { en: { hi: "Hi {name}" }, fr: { hi: "Salut {name}" } },
    locale: "fr-CA",
    fallbackLocale: "en",
});
translate("hi", { name: "Ada" });
// "Salut Ada"

getLocaleFallbacks("es-MX");
// ["es-MX", "es-419", "es"]

checkTranslations({
    sourceLocale: "en",
    catalogs: { en: { by: "By {name}" }, fr: { by: "D'{name}" } },
});
// [{ type: "missing-argument", locale: "fr", key: "by", detail: "name" }]

pseudolocalize("Hi {name}");
// "[Ĥîî {name}]"
```

To choose which of your locales to show, use `negotiateLanguage` of `@sgx4u/http`; in a browser pass `navigator.languages.join(",")`. For related jobs: `formatMoney` of `@sgx4u/money` for amounts whose currency varies, `getTextDirection` of `@sgx4u/string`, `escapeHtml` of `@sgx4u/html`, `interpolate` of `@sgx4u/string` for plain templates and `formatCount` of `@sgx4u/language` for English-only counts. The name of a language is `getLanguageName`, [above](#countries-currencies-and-languages).

<h3 id="translated-messages-conventions">📏 Conventions</h3>

- **Messages are data.** Nothing is escaped for HTML. Escape what you put into HTML yourself.
- **Errors.** `parseMessage` returns a reason and an index. `formatMessage`, `formatMessageParts` and `pseudolocalize` throw `RangeError`. A translator reports the problem and falls back, so a bad translation does not break a page.
- **The language of the message decides.** A translator formats a message in the user's language and script for the user's region: `en-IN` gets Indian dates and digit grouping from an `en` catalog. A message in another language is formatted with its catalog's locale: English text gets English plurals and English numbers.
- **`{n}` is written as it is.** A plain argument has no digit grouping, so ids and years stay whole. Write `{n, number}` for `1,234`. ICU itself groups the digits of a number here.
- **Numbers round as `Intl` does**, half away from zero. ICU's default is half to even; ask for it with `::rounding-mode-half-even`.
- **A number skeleton keeps ICU's digits.** `::group-off` or `::%x100` without a precision stem keeps up to 6 fraction digits; compact and currency skeletons have their own. The styles without `::` keep the digits of `Intl`.
- **A minute or second on its own** (`::mm`, `::ss`) has no leading zero, as `Intl` writes it.
- **A generic time zone name** (`::jmmv`) is the short one, such as `GMT+7`, in a language that `Intl` has no pattern for, such as Thai.
- **One formatter cache.** Up to 200 `Intl` formatters are kept and reused.
- **A wrong value is refused.** Where a value of the wrong type would give a wrong text, such as text for a `number` or an object for a plain `{x}`, the function throws or reports it. `formatMessageParts` and `translateParts` keep an object of a plain `{x}` as a part.

<h3 id="translated-messages-refused">🚧 What is refused</h3>

- The types `choice`, `spellout`, `ordinal`, `duration` and any other than `number`, `date`, `time`, `plural`, `selectordinal` and `select`.
- A `plural` or `select` without `other`, a branch written twice, tags that do not match or have attributes, and more than 64 levels of branches and tags.
- Number patterns such as `#,##0.00`, and `{n, number, currency}`, which names no currency: write `::currency/EUR`.
- A `percent` skeleton without a scale, because ICU writes 0.25 as `0.25%` and FormatJS as `25%`. Use the style `percent` or `::%x100`. With a scale the skeleton is read as ICU reads it, so it never adds a factor of 100 of its own.
- Skeleton parts that `Intl` cannot do, such as exponent digits, increments and numeric weekdays.
- A date skeleton with only an era or a time zone, such as `::z`, because `Intl` would add a date; and `a` without an hour, which `Intl` would leave out.
- A date skeleton that `Intl` would garble: an era and a month without a year or a day (`::GMMM`), a fraction of a second beside an hour or minute without a second (`::mSSS`), an hour and a second without a minute (`::hs`), and other fields that `Intl` has no pattern for, such as a year and a day without a month (`::yd`).
- The `sign-accounting` stems without a currency, `unit-width-iso-code` without a currency, and `unit-width-full-name` without a currency or unit, because `Intl` would ignore them.
- `unit-width-full-name` on a `percent` skeleton: write `::unit/percent unit-width-full-name`.
- Date patterns such as `yyyy-MM-dd`: use a skeleton such as `::yMMdd`.

<br />

<h2 id="india">India</h2>

14 functions for Indian apps. They read a PAN, a GSTIN, a CIN, an IFSC and a PIN code, name the bank of an IFSC and the states and districts of a PIN code, list the GST states and the districts of each, split an amount into its GST, and write and read UPI payment links.

They do not give yes or no checks of those identifiers. Checks, formats and masks are in other packages:

- **Aadhaar:** `isNationalId` with `country: "IN"` in [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme).
- **PAN and GSTIN:** `isTaxId` with `country: "IN"`, in the same package.
- **IFSC, PIN code and UPI ID:** `isBankCode`, `isPostalCode` (six digits, with or without a space after the third) and `isUpiId`, in the same package.
- **Mobile numbers:** `isPhoneNumber` and `formatPhoneNumber` in [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme).
- **Masking:** `maskString` in [`@sgx4u/security`](https://github.com/sgx4u/toolkit/tree/production/packages/security#readme).

<h3 id="india-usage">💡 Usage</h3>

```ts
import {
    calculateGst,
    formatUpiLink,
    getIfscBankName,
    getPinCodeDistricts,
    getPinCodeStates,
    listDistricts,
    listGstStates,
    parseCin,
    parseGstin,
    parsePan,
} from "@sgx4u/locale";

parsePan("abcpd1234f");
// { pan: "ABCPD1234F", holderType: "individual" }

parseGstin("27ABCPD1234F1ZC");
// {
//     gstin: "27ABCPD1234F1ZC",
//     stateCode: "27",
//     stateName: "Maharashtra",
//     pan: "ABCPD1234F",
//     entityNumber: "1",
//     checkCharacter: "C",
// }

parseCin("L17110MH1973PLC019786")?.stateName; // "Maharashtra"

getIfscBankName("HDFC0000001"); // "HDFC Bank"

getPinCodeStates("605001"); // ["Puducherry", "Tamil Nadu"]

getPinCodeDistricts("560001");
// [{ district: "Bengaluru Urban", stateName: "Karnataka" }]

listGstStates()[0]; // { code: "35", name: "Andaman and Nicobar" }

listDistricts("Goa"); // ["Kushavati", "North Goa", "South Goa"]

calculateGst({
    amount: 1000,
    rate: 18,
    supplierStateCode: "27",
    placeOfSupplyStateCode: "29",
});
// {
//     taxableAmount: 1000,
//     centralTax: 0,
//     stateTax: 0,
//     unionTerritoryTax: 0,
//     integratedTax: 180,
//     total: 1180,
// }

formatUpiLink({
    payeeAddress: "shop@okaxis",
    payeeName: "Tea Shop",
    amount: 40,
});
// "upi://pay?pa=shop@okaxis&pn=Tea%20Shop&am=40.00&cu=INR"
```

<h3 id="india-conventions">📏 Conventions</h3>

- **Nothing throws.** Text that is not valid gives `undefined`, and `getPinCodeStates`, `getPinCodeDistricts` and `listDistricts` give an empty list.
- **Case and spaces.** For PAN, GSTIN, CIN and IFSC, letter case and spaces around the text do not matter, and a PAN or GSTIN may have spaces and hyphens inside, as `isTaxId` allows. The parts come back in upper case, without them.
- **CIN state letters.** A CIN with state letters that the table does not have is still read, with `stateName` `undefined`.
- **Shape, not existence.** No function asks a registry whether a number was issued.
- **Rates and money.** A rate is in percent, an amount is in rupees, and money is worked out in whole paise.

<h3 id="india-data">🗂️ Data</h3>

The tables are dated copies, so a later change is not in them. Each table's file names its source and the date it was checked.

- **PIN code states and districts:** the All India Pincode Directory of the Department of Posts, Government of India, from [data.gov.in](https://data.gov.in), used under the [Government Open Data License - India](https://data.gov.in/government-open-data-license-india).
- **Districts of a state:** the Local Government Directory districts on [data.gov.in](https://data.gov.in), under the same licence, brought up to date from the [Integrated Government Online Directory](https://igod.gov.in/sg/district/states). `getPinCodeDistricts` spells a renamed district as this list does.
- **Bank names:** the [Razorpay IFSC data set](https://github.com/razorpay/ifsc), which is in the public domain, held to the Reserve Bank of India's list of NEFT enabled banks.
- **CIN state letters:** the Ministry of Corporate Affairs' company master data on data.gov.in.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function; each topic above adds its own.

- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time, except for a locale, a time zone and the values of a message.
- **A locale is a BCP 47 tag**, such as `pt-BR`. Text that is not one throws a `RangeError`. For the rest, the JSDoc of a function says what it gives when there is no answer.
- **Nothing is mutated.** No function changes its input.
- **Argument shape.** A function that needs one value takes it bare. With more values it takes one flat object.
- **Safe to import.** Nothing evaluates code, and every export is a named export, so a bundler keeps only the functions and tables you use.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/FUNCTIONS.md) lists all 47 in one table; `pnpm functions` writes it and these lines.

<h3 id="countries-currencies-and-languages-functions">Countries, currencies and languages</h3>

<h4 id="countries-currencies-and-languages-countries">Countries</h4>

Look a country up, list them for a picker and show its name and flag.

- [`getCountry`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-country/get-country.ts) — Returns a country by any of its codes.
- [`findCountryByName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/find-country-by-name/find-country-by-name.ts) — Returns the country whose English or everyday name matches.
- [`listCountries`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/list-countries/list-countries.ts) — Lists countries sorted by name, for a country picker.
- [`getCountryName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-country-name/get-country-name.ts) — Returns the name of a country in a locale.
- [`getCountryFlag`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-country-flag/get-country-flag.ts) — Returns the flag emoji of an alpha-2 country code.
- [`COUNTRIES`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/data/countries.data.ts) — Every country of ISO 3166-1, and Kosovo, in the order of the alpha-2 code.
- [`CONTINENTS`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/constants/continents.constant.ts) — The continents with their two-letter codes, sorted by name.

<h4 id="countries-currencies-and-languages-currencies">Currencies</h4>

Look a currency up with its minor digits, and see who uses it.

- [`getCurrency`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-currency/get-currency.ts) — Returns a currency by its code.
- [`listCurrencies`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/list-currencies/list-currencies.ts) — Lists the currencies countries use, sorted by name, for a currency picker.
- [`getCurrencyName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-currency-name/get-currency-name.ts) — Returns the name of a currency in a locale.
- [`getCurrencyCountries`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-currency-countries/get-currency-countries.ts) — Returns the countries that use a currency, sorted by English name.
- [`CURRENCIES`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/data/currencies.data.ts) — Every active currency of ISO 4217, in the order of the code, with the funds, the metals and the `X` codes.

<h4 id="countries-currencies-and-languages-calling-codes">Calling codes</h4>

Read a telephone country code.

- [`getCountriesByCallingCode`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-countries-by-calling-code/get-countries-by-calling-code.ts) — Returns the countries that share a telephone country code, the main one first.

<h4 id="countries-currencies-and-languages-languages">Languages</h4>

Build a language menu with native names.

- [`getLanguage`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-language/get-language.ts) — Returns a language by its two- or three-letter code.
- [`listLanguages`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/list-languages/list-languages.ts) — Lists the languages of ISO 639-1 sorted by name, for a language menu.
- [`getLanguageName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-language-name/get-language-name.ts) — Returns the name of a language in a locale.
- [`LANGUAGES`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/data/languages.data.ts) — Every language of ISO 639-1, in the order of the two-letter code.

<h4 id="countries-currencies-and-languages-subdivisions">Subdivisions</h4>

States and provinces for an address form or an import.

- [`getSubdivisions`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-subdivisions/get-subdivisions.ts) — Returns the states, provinces and other parts of a country, sorted by name.
- [`getSubdivision`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-subdivision/get-subdivision.ts) — Returns one state or province by its ISO 3166-2 code.
- [`findSubdivisionByName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/find-subdivision-by-name/find-subdivision-by-name.ts) — Returns the state or province of a country that a name or short code means.

<h4 id="countries-currencies-and-languages-addresses">Addresses</h4>

Ask for the fields a country needs, and write the address its way.

- [`formatAddress`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/format-address/format-address.ts) — Writes a postal address the way its country writes it, for a label, an invoice or an order page.
- [`getAddressFields`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-address-fields/get-address-fields.ts) — Lists the fields an address form needs for a country, in the order the country writes them, with their names and whether mail needs them.

<h4 id="countries-currencies-and-languages-groups-and-units">Groups and units</h4>

Membership of the European Union and the like, and the units a country uses.

- [`isCountryInGroup`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/is-country-in-group/is-country-in-group.ts) — Reports whether a country is a member of a group of countries.
- [`getCountryGroups`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-country-groups/get-country-groups.ts) — Lists the groups of countries a country is a member of.
- [`getMeasurementSystem`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-measurement-system/get-measurement-system.ts) — Returns the distance unit, temperature unit and paper size a country uses.

<h3 id="translated-messages-functions">Translated messages</h3>

Show a message, fall back between locales, and check the translations.

- [`formatMessage`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/format-message/format-message.ts) — Writes an ICU message as text, with the plurals, numbers and dates of a locale.
- [`formatMessageParts`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/format-message-parts/format-message-parts.ts) — Writes an ICU message as a list of parts, keeping what the tag handlers return, such as React elements.
- [`getLocaleFallbacks`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-locale-fallbacks/get-locale-fallbacks.ts) — Lists the locales whose catalogs to try for a locale, most specific first.
- [`getMessage`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-message/get-message.ts) — Finds a message in the catalogs of a locale, its parents and the fallback locale, and says which locale it came from.
- [`createTranslator`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/create-translator/create-translator.ts) — Makes a translator for one locale that never fails on a bad translation.
- [`checkTranslations`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/check-translations/check-translations.ts) — Compares the catalogs with the source catalog and lists what is wrong.
- [`pseudolocalize`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/pseudolocalize/pseudolocalize.ts) — Turns a message into a pseudo-translation that shows untranslated text and layouts that are too tight.
- [`parseMessage`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-message/parse-message.ts) — Reads an ICU MessageFormat message with FormatJS tags into nodes, or says why it cannot.

<h3 id="india-functions">India</h3>

<h4 id="india-identifiers">Identifiers</h4>

Take an identifier apart.

- [`parsePan`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-pan/parse-pan.ts) — Reads an Indian Permanent Account Number and the kind of its holder.
- [`parseGstin`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-gstin/parse-gstin.ts) — Reads an Indian GST identification number and verifies its check digit.
- [`parseIfsc`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-ifsc/parse-ifsc.ts) — Reads an Indian Financial System Code into its bank and branch codes.
- [`parseCin`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-cin/parse-cin.ts) — Reads an Indian Corporate Identification Number of a company.
- [`getIfscBankName`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-ifsc-bank-name/get-ifsc-bank-name.ts) — Finds the name of the bank of an Indian Financial System Code.

<h4 id="india-places">Places</h4>

Find where a code belongs.

- [`getPinCodeRegion`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-pin-code-region/get-pin-code-region.ts) — Reads the postal region and circle of an Indian PIN code.
- [`getPinCodeStates`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-pin-code-states/get-pin-code-states.ts) — Finds the states and union territories of an Indian PIN code.
- [`getPinCodeDistricts`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-pin-code-districts/get-pin-code-districts.ts) — Finds the districts of an Indian PIN code, each with its state.
- [`getGstStateCode`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/get-gst-state-code/get-gst-state-code.ts) — Finds the two-digit GST state code of an Indian state or union territory.
- [`listGstStates`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/list-gst-states/list-gst-states.ts) — Lists the states and union territories of GST with their two-digit codes.
- [`listDistricts`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/list-districts/list-districts.ts) — Lists the districts of an Indian state or union territory.

<h4 id="india-money">Tax and payments</h4>

Work out GST and move money by UPI.

- [`calculateGst`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/calculate-gst/calculate-gst.ts) — Splits an amount into its taxable value and Indian GST.
- [`formatUpiLink`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/format-upi-link/format-upi-link.ts) — Writes the `upi://pay` link of a payment, to open or to put in a QR code.
- [`parseUpiLink`](https://github.com/sgx4u/toolkit/blob/release/locale/v1/packages/locale/src/parse-upi-link/parse-upi-link.ts) — Reads the fields of a `upi://pay` link, such as the text of a payment QR code.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh

The MIT licence covers the code. The data keep the terms of their sources: the Unicode License v3, CC BY 4.0, CC0 1.0 and Apache 2.0, as listed under [Data and sources](#countries-currencies-and-languages-sources). The ISO 4217 list published by SIX states no open licence. The sources of the Indian tables, and their terms, are listed under [India](#india-data).
