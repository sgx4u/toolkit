<div align="center">
<h1 align="center">⚙️ @sgx4u/data-format ⚙️</h1>

<h3 align="center">Reads and writes the files apps exchange: CSV, .env, INI, logfmt, subtitles, vCard, XML, YAML, TOML, Excel spreadsheets and ZIP archives.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/data-format` reads the files apps exchange into plain values and writes plain values as those files: an upload to import, a report to download, a config file or a feed. Its 40 functions take and give text, bytes or streams and never open a file themselves. The only dependencies are other `@sgx4u` packages.

- [CSV and other text formats](#csv-and-other-text-formats) — CSV with streams and import checks, `.env` files, logfmt lines, SRT and WebVTT subtitles, and vCard contacts.
- [XML](#xml) — read a feed, a sitemap or an API answer, find elements in it, and write XML.
- [YAML](#yaml) — read and write config files, CI workflows and Kubernetes manifests.
- [TOML](#toml) — read and write files such as `Cargo.toml` and `pyproject.toml`.
- [Spreadsheets](#spreadsheets) — read an uploaded Excel file into rows, and write rows as `.xlsx`.
- [ZIP archives](#zip-archives) — pack files into one download, and unpack an upload safely.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/data-format       # pnpm
npm install @sgx4u/data-format    # npm
yarn add @sgx4u/data-format       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="csv-and-other-text-formats">CSV and other text formats</h2>

20 functions that turn CSV, `.env`, INI, logfmt, subtitle and vCard text into plain values and write the values back.

<h3 id="csv-and-other-text-formats-usage">💡 Usage</h3>

```ts
import {
    formatCsv,
    formatLogfmt,
    parseCsv,
    parseDotenv,
    parseIni,
} from "@sgx4u/data-format";

parseCsv({ text: "name,city\nAda,London\n", header: true });
// [{ name: "Ada", city: "London" }]

formatCsv({ rows: [["a", "x,y"]] });
// 'a,"x,y"\r\n'

parseDotenv('PORT=3000\nNAME="Ada L"\n');
// { PORT: "3000", NAME: "Ada L" }

formatLogfmt({ level: "info", msg: "user saved" });
// 'level=info msg="user saved"'

parseIni("root = true\n[*.md]\nindent_size = 2\n");
// { values: { root: "true" }, sections: { "*.md": { indent_size: "2" } } }
```

An uploaded file that is too large for memory is read row by row:

```ts
import { createCsvParseStream, matchCsvHeader } from "@sgx4u/data-format";

// `file` is the uploaded `File`.
const rows = file
    .stream()
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(createCsvParseStream());
const columns = [{ name: "email", aliases: ["mail"], isRequired: true }];
let indexes: Record<string, number> | undefined;
for await (const row of rows) {
    if (indexes === undefined) {
        ({ indexes } = matchCsvHeader({ header: row, columns }));
        continue;
    }
    console.log(row[indexes["email"] ?? -1]);
}
```

<h3 id="csv-and-other-text-formats-conventions">📏 Conventions</h3>

- **Nothing throws.** Text that does not fit the format is read as far as it can be, as each function's JSDoc says.
- **Values are text.** A reader gives strings and does not guess a number or a date: `"3000"` stays `"3000"`. The exceptions are a bare logfmt key, which is `true`, the `isPreferred` mark of a vCard value, and the times of a subtitle cue, which are milliseconds. `castCsvValues` converts CSV cells when you ask.
- **What is written reads back.** `parseCsv` reads what `formatCsv` writes, and the same holds for the `.env` and logfmt pairs. A `.env` value or a logfmt key that its format cannot hold is left out by the writer, and `updateDotenv`, which edits a file in place, returns `undefined` instead. Subtitle tags are removed when read.
- **Spreadsheets run formulas.** Pass `guardFormulas: true` to `formatCsv` when the file will be opened in a spreadsheet and the text came from someone else.
- **Argument shape.** A function whose only required argument is the text takes it bare or as one flat object with options.

<br />

<h2 id="xml">XML</h2>

6 functions for XML: read a feed, a sitemap or an API answer into a tree, find elements in it, say why a text cannot be read, build a tree from plain values, and write a tree back as XML.

<h3 id="xml-usage">💡 Usage</h3>

```ts
import {
    createXmlElement,
    findXmlElements,
    findXmlError,
    formatXml,
    parseXml,
} from "@sgx4u/data-format";

const root = parseXml(
    "<rss><channel><item><title>A &amp; B</title></item></channel></rss>",
);

if (root !== undefined) {
    findXmlElements({ element: root, path: "channel/item/title" });
    // [{ type: "element", name: "title", attributes: {},
    //    children: [{ type: "text", text: "A & B" }] }]
}

findXmlError("<a>Tom & Jerry</a>");
// { message: "'&' starts no reference; write it as &amp;",
//   offset: 7, line: 1, column: 8 }

formatXml({
    element: createXmlElement({
        name: "url",
        content: { loc: "https://a.com/?b=1&c=2", priority: 0.8 },
    }),
    indent: 0,
    declaration: false,
});
// "<url><loc>https://a.com/?b=1&amp;c=2</loc><priority>0.8</priority></url>"
```

<h3 id="xml-conventions">📏 Conventions</h3>

- **Right or `undefined`.** `parseXml` reads a well-formed XML 1.0 document, or gives `undefined`. It never guesses at a broken one; `findXmlError` says where it breaks.
- **Nothing in a DOCTYPE is used.** No entity it declares is expanded or loaded, so entity bombs and external entities do nothing. The DOCTYPE itself is skipped without being checked.
- **One shape.** An element, a text and a comment have the shape `parseHtml` of `@sgx4u/html` gives. Children are always a list, and every value stays text.
- **Names are as written.** Case and prefix are kept, and namespaces are not resolved.
- **A limit of 500.** An element more than 500 deep is not read and not written.
- **Errors only for what you build.** `createXmlElement` throws a `RangeError` for a number that is not finite, and `formatXml` for a tree XML cannot hold or one more than 500 elements deep.

<br />

<h2 id="yaml">YAML</h2>

3 functions that read and write YAML, for config files, CI workflows, Compose files, manifests, OpenAPI files and the front matter of documents.

**Not all of YAML is read.** A text is read exactly as YAML 1.2 reads it, or it is refused with a reason and a line number; see [what is refused](#yaml-refused). The one allowance is where a [closing mark may stand](#yaml-closing-mark). A tool that must read any YAML its users have needs a full library, such as `yaml`.

<h3 id="yaml-usage">💡 Usage</h3>

```ts
import { formatYaml, parseYaml, parseYamlDocuments } from "@sgx4u/data-format";

parseYaml("on: [push]\nretries: 3");
// { success: true, value: { on: ["push"], retries: 3 } }

parseYaml("a: 1\na: 2");
// { success: false, reason: 'the key "a" is repeated', line: 2 }

parseYamlDocuments("kind: Service\n---\nkind: Deployment");
// { success: true, value: [{ kind: "Service" }, { kind: "Deployment" }] }

formatYaml({ name: "app", on: ["push"], version: "3.10" });
// 'name: app\n"on":\n  - push\nversion: "3.10"\n'
```

The front matter of a Markdown file is YAML. `splitFrontMatter` of `@sgx4u/markdown` returns it as text, and `parseYaml` reads that text.

<h3 id="yaml-conventions">📏 Conventions</h3>

- **Read right or refused.** The result says which: `success` with the `value`, or a `reason` and a `line`. Nothing throws.
- **The core schema of YAML 1.2.** `true`, `false`, `null`, `~` and numbers have types. `yes`, `no`, `on`, `off` and dates stay text.
- **`<<` is off until you ask.** Merging maps with `<<` is a habit of YAML 1.1 that Docker Compose and GitLab files rely on. In YAML 1.2 `<<` is an ordinary key. Pass `hasMergeKeys: true` to merge.
- **Plain data.** An alias gives a copy of its anchor, and `__proto__` is an ordinary own key.
- **Writing is safe for old readers.** `formatYaml` quotes text that YAML 1.1 or 1.2 could take for a number, a boolean, `null`, a date or a mark.
- **No YAML is `undefined`.** `formatYaml` returns `undefined` for a value with no JSON form, such as a function, a `BigInt` or a cycle.

<h3 id="yaml-refused">🚧 What is refused</h3>

Valid YAML that is refused:

- Keys written with `?`, keys that are lists or maps, and empty or `null` keys.
- A number or boolean key that is not in its plain form, such as `3.10:`; quote it.
- Tags outside the core schema, such as `!Ref`, `!reference`, `!!binary` and `!!set`.
- Directives other than `%YAML 1.2`.
- An indentation digit after `|` or `>` on a block that is the whole document.
- A whole number above `Number.MAX_SAFE_INTEGER` or below `Number.MIN_SAFE_INTEGER`, and a number too large for a float.
- A second document in `parseYaml`; `parseYamlDocuments` reads them.
- Nesting deeper than 500 levels, and aliases that expand to more than 1,000,000 values and characters.
- A control character or a lone surrogate written raw (the escape `"\uD800"` is read), and `U+007F` or a byte order mark outside quotes.

Template files, such as Helm charts with `{{ }}` outside quotes, are not YAML until they are rendered.

Of the public [YAML test suite](https://github.com/yaml/yaml-test-suite), 240 of the 279 valid cases that have an expected value are read with that value, and the other 39 are refused. The 94 invalid cases are all refused. The suite has 29 more valid cases whose values have no JSON form, and 2 of them are read.

<h4 id="yaml-closing-mark">A closing mark at its key's column</h4>

YAML 1.2 asks for every line inside `[]` or `{}` to be indented further than the key, or the `- `, that holds them. Here a line that starts with `]` or `}` may also stand at that column, because the meaning is clear and many files are written this way. The column is that of the key or `- ` that holds the outermost list or map. The mark may close an inner one, and more text may follow it. A mark further left is refused.

```text
a: [[1
], 2]
```

This text is read as `{ a: [[1], 2] }`.

<br />

<h2 id="toml">TOML</h2>

2 functions that read and write TOML, for `Cargo.toml`, `pyproject.toml`, `wrangler.toml`, other config files and the front matter of documents.

`parseToml` reads all of TOML 1.1, so every TOML 1.0 file reads too. A text is read as TOML reads it, or refused with a reason and a line number. Two types are not kept: dates and times become text, and `1.0` becomes `1`.

<h3 id="toml-usage">💡 Usage</h3>

```ts
import { formatToml, parseToml } from "@sgx4u/data-format";

parseToml('[package]\nname = "app"\nedition = 2024');
// { success: true, value: { package: { name: "app", edition: 2024 } } }

parseToml("a = 1\na = 2");
// { success: false, reason: 'the key "a" is repeated', line: 2 }

formatToml({
    package: { name: "app" },
    dependencies: { serde: { version: "1", features: ["derive"] } },
});
// '[package]\nname = "app"\n\n[dependencies.serde]\nversion = "1"\nfeatures = ["derive"]\n'

formatToml({ bin: [{ name: "a" }, { name: "b" }], debug: true });
// 'debug = true\n\n[[bin]]\nname = "a"\n\n[[bin]]\nname = "b"\n'
```

Hugo and other tools write the front matter of a Markdown file as TOML between `+++` lines. `splitFrontMatter` of `@sgx4u/markdown` returns it as text, and `parseToml` reads that text:

```ts
import { splitFrontMatter } from "@sgx4u/markdown";
import { parseToml } from "@sgx4u/data-format";

const { frontMatter } = splitFrontMatter('+++\ntitle = "A post"\n+++\nText');
parseToml(frontMatter ?? "");
// { success: true, value: { title: "A post" } }
```

<h3 id="toml-conventions">📏 Conventions</h3>

- **Read or refused.** The result says which: `success` with the `value`, or a `reason` and a `line`. Nothing throws.
- **Dates and times are text.** All four kinds are written one way, with `T`, a capital `Z` and seconds: `1979-05-27 07:32z` gives `"1979-05-27T07:32:00Z"`. Writing that text again gives a TOML string, not a date. `formatToml` writes a `Date` as a date-time in UTC, and cannot write a date or a time with no offset.
- **Numbers are JavaScript numbers.** `inf` and `nan` are `Infinity` and `NaN`. `1.0` and `1` are both `1`, so a whole float is written back as an integer.
- **Plain data.** `__proto__` is an ordinary own key.
- **Writing is safe for old readers.** `formatToml` writes nothing that only TOML 1.1 has.
- **Not writable is `undefined`.** `formatToml` returns `undefined` for what TOML cannot hold, such as `null`, a `BigInt`, a cycle or a root that is not a table.

<h3 id="toml-refused">🚧 What is refused</h3>

`parseToml` refuses a text that is not TOML, and also:

- An integer outside the safe integer range, `Number.MIN_SAFE_INTEGER` to `Number.MAX_SAFE_INTEGER`. TOML asks for 64-bit integers to be kept exactly or refused.
- A float too large for a number, such as `1e999`.
- A date that does not exist, hour 24, and second 60, which `Date` cannot hold.
- Nesting deeper than 500 levels, which counts tables, arrays and the parts of a key.

A string cannot hold bytes that are not UTF-8, so decode a file strictly, for example with `new TextDecoder("utf-8", { fatal: true })`.

The files for TOML 1.1 of the official [toml-test](https://github.com/toml-lang/toml-test) suite, version 2.2.0, are part of the tests: 213 of its 214 valid cases are read with their values and those without a date are also written and read back. The other one holds 64-bit integers and is refused. Of its 467 invalid cases, the 456 that are valid UTF-8 are all refused.

The two functions do not edit a file while keeping its comments and layout, do not check a schema, and do not read streams.

<br />

<h2 id="spreadsheets">Spreadsheets</h2>

5 functions for the import and export buttons of an app: read the Excel file a person uploads into rows of typed values, and give them an `.xlsx` file back.

They handle values, not documents. They do not keep a file's styles, formulas, charts or merged cells, do not calculate formulas, and do not read `.xls`, `.xlsb` or `.ods`. For CSV, use [`parseCsv` and `formatCsv`](#csv-and-other-text-formats).

<h3 id="spreadsheets-usage">💡 Usage</h3>

Write a file:

```ts
import { createSpreadsheet } from "@sgx4u/data-format";

const bytes = await createSpreadsheet({
    sheets: [
        {
            name: "Sales",
            headerStyle: { backgroundColor: "#EEEEEE", isFrozen: true },
            records: [
                {
                    item: "Pen",
                    total: 12.5,
                    sold: new Date("2026-03-01T00:00:00Z"),
                },
            ],
            columns: [
                { key: "item", header: "Item" },
                { key: "total", header: "Total", numberFormat: "#,##0.00" },
                { key: "sold", header: "Sold on" },
            ],
        },
    ],
});

new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
});
```

Read one:

```ts
import { convertRowsToRecords, readSpreadsheet } from "@sgx4u/data-format";

const result = await readSpreadsheet({
    bytes: new Uint8Array(await upload.arrayBuffer()),
    filter: (name, index) => index === 0,
});

if (result.isValid) {
    const records = convertRowsToRecords({
        rows: result.sheets[0]?.rows ?? [],
    });
    // For the file above:
    // [{ Item: "Pen", Total: 12.5, "Sold on": new Date("2026-03-01T00:00:00Z") }]
} else {
    result.reason; // "damaged", "tooLarge", "encrypted" or "unsupported"
}
```

<h3 id="spreadsheets-conventions">📏 Conventions</h3>

- **A date has no time zone.** The UTC fields of a `Date` are the date and time the sheet shows, both ways. For local time, move it first with `changeTimeZoneKeepingWallTime` of `@sgx4u/date-time`.
- **Text is text.** No formula is written, so `=1+1` stays those characters. A CSV file saved from the sheet loses that.
- **All or nothing.** `readSpreadsheet` gives every worksheet asked for, or a reason and none.
- **The file is not trusted.** Sizes are counted as parts are unpacked, a `DOCTYPE` is never expanded, and `maximumSize` and `maximumCells` stop a file that would fill the memory. `convertRowsToRecords` has its own `maximumCells`, because records take a value for every key of the header.
- **Large files block.** Both functions work between their `await`s without yielding. In a browser, run them in a Web Worker for large files. Everything is held in memory.

<br />

<h2 id="zip-archives">ZIP archives</h2>

3 functions for ZIP archives: `createZip` makes one for a "download all" button or a data export, and `readZip` reads an upload without trusting what it says about itself. Both use the compression built into browsers, Workers and Node.

<h3 id="zip-archives-usage">💡 Usage</h3>

```ts
import { createZip, readZip } from "@sgx4u/data-format";

const archive = await createZip({
    files: [
        { path: "invoices/2026-01.txt", content: "Total: 40" },
        { path: "photo.jpg", content: photoBlob },
    ],
});
// Uint8Array, ready for new Blob([archive], { type: "application/zip" })

const result = await readZip({
    bytes: new Uint8Array(await upload.arrayBuffer()),
    maximumSize: 50_000_000,
    maximumFiles: 1000,
});
if (result.isValid) {
    result.files; // [{ path, content, modifiedAt }]
} else {
    result.reason; // "damaged", "tooLarge", "unsafePath", ...
}
```

To take one file from a big archive, pass a filter. The other files are not unpacked.

```ts
await readZip({
    bytes,
    maximumSize: 1_000_000,
    maximumFiles: 1,
    filter: (path) => path === "manifest.json",
});
```

<h3 id="zip-archives-conventions">📏 Conventions</h3>

- **All or nothing.** `readZip` gives every file asked for, or a reason and no file.
- **Headers are not trusted.** The bytes that come out are counted, and each file is checked against its size and checksum.
- **Paths are relative.** `..`, `.`, a leading slash and a drive letter are refused, both ways. `readZip` first reads `\` as `/` and drops a leading `./`, so archives from Windows PowerShell and `tar` open; `createZip` refuses both.
- **One path, one thing.** A path cannot be used twice, or be a file and also a folder. Paths that differ in case only are accepted, though such files overwrite each other on Windows and macOS.
- **Files only.** Folders are not listed, and a symbolic link is refused.
- **In memory.** The archive and its files are held whole, so it suits archives that fit in memory.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. What is special to a topic is in its section above.

- **One entry point.** Every function is a named export of it, so a bundler keeps only the ones you import.
- **Nothing is mutated.** No function changes its input. `findXmlElements` gives the elements of the tree itself, and `createXmlElement` uses ready children as they are; everything else a function returns is new.
- **Bad text gets an answer, not an exception.** A reader of a file from outside gives what it could read, `undefined`, or a reason, as its topic says. A `RangeError` is for a wrong argument of your own, or for values past a limit that the function names, and only the XML, spreadsheet and ZIP functions throw one.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/FUNCTIONS.md) lists all 40 in one table; `pnpm functions` writes it and these lines.

<h3 id="csv-and-other-text-formats-functions">CSV and other text formats</h3>

<h4 id="csv-and-other-text-formats-csv">CSV</h4>

Read, write and check comma-separated text.

- [`parseCsv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-csv/parse-csv.ts) — Reads CSV by RFC 4180.
- [`formatCsv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-csv/format-csv.ts) — Writes CSV by RFC 4180, matching `parseCsv`.
- [`escapeCsv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/escape-csv/escape-csv.ts) — Quotes a CSV field when the field would otherwise split or break a line.
- [`detectDelimiter`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/detect-delimiter/detect-delimiter.ts) — Guesses the delimiter of CSV text: comma, semicolon, tab or pipe.
- [`findCsvProblems`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/find-csv-problems/find-csv-problems.ts) — Lists what is wrong in a CSV file, so a user can fix it before an import.
- [`matchCsvHeader`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/match-csv-header/match-csv-header.ts) — Matches the header of an uploaded CSV file to the columns an import expects.
- [`castCsvValues`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/cast-csv-values/cast-csv-values.ts) — Turns the text cells of parsed records into numbers, booleans, `null` and dates.
- [`createCsvParseStream`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-csv-parse-stream/create-csv-parse-stream.ts) — Creates a `TransformStream` from CSV text to one row at a time, for a file too large for memory.
- [`createCsvFormatStream`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-csv-format-stream/create-csv-format-stream.ts) — Creates a `TransformStream` from rows or records to CSV text, for a file too large for memory.

<h4 id="csv-and-other-text-formats-environment-files">Environment files</h4>

Read, write and change `.env` text.

- [`parseDotenv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-dotenv/parse-dotenv.ts) — Reads a `.env` file the way the `dotenv` package parses it.
- [`formatDotenv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-dotenv/format-dotenv.ts) — Writes a record as `.env` text, one `KEY=value` line each.
- [`updateDotenv`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/update-dotenv/update-dotenv.ts) — Changes, adds or removes values of `.env` text and keeps the rest.

<h4 id="csv-and-other-text-formats-ini">INI files</h4>

Read and write `.npmrc`, `.editorconfig`, git config and other INI files.

- [`parseIni`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-ini/parse-ini.ts) — Reads INI text, such as `.npmrc`, `.editorconfig`, `php.ini`, a git config or a systemd unit.
- [`formatIni`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-ini/format-ini.ts) — Writes keys and sections as INI text.

<h4 id="csv-and-other-text-formats-logfmt">Logfmt</h4>

Read and write one line of `key=value` fields.

- [`parseLogfmt`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-logfmt/parse-logfmt.ts) — Reads one logfmt line as a record of keys to values.
- [`formatLogfmt`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-logfmt/format-logfmt.ts) — Writes a record as one logfmt line.

<h4 id="csv-and-other-text-formats-subtitles">Subtitles</h4>

Read and write SRT and WebVTT cues.

- [`parseSubtitles`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-subtitles/parse-subtitles.ts) — Reads the cues of SRT or WebVTT subtitle text.
- [`formatSubtitles`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-subtitles/format-subtitles.ts) — Writes cues as SRT or WebVTT text.

<h4 id="csv-and-other-text-formats-contacts">Contacts</h4>

Read and write vCard (`.vcf`) files.

- [`parseVcards`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-vcards/parse-vcards.ts) — Reads the contacts of a vCard (`.vcf`) file.
- [`formatVcards`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-vcards/format-vcards.ts) — Writes contacts as a vCard (`.vcf`) file, for a download or a QR code.

<h3 id="xml-functions">XML</h3>

<h4 id="xml-reading">Reading</h4>

Read a document and get what you need from it.

- [`parseXml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-xml/parse-xml.ts) — Reads a well-formed XML 1.0 document into a tree and returns its root element, or `undefined` when the text is not well formed.
- [`findXmlElements`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/find-xml-elements/find-xml-elements.ts) — Finds every element at a path of names below an element, in the order of the document.
- [`getXmlText`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/get-xml-text/get-xml-text.ts) — Reads the text inside an element, or inside the first element at a path below it.
- [`findXmlError`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/find-xml-error/find-xml-error.ts) — Finds the first place where text is not XML that `parseXml` reads, and says why.

<h4 id="xml-writing">Writing</h4>

Build a tree and write it as a document.

- [`createXmlElement`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-xml-element/create-xml-element.ts) — Builds an element, and everything below it, from plain values, ready for `formatXml`.
- [`formatXml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-xml/format-xml.ts) — Writes an element and everything inside it as an XML 1.0 document that `parseXml` reads back to the same tree.

<h3 id="yaml-functions">YAML</h3>

- [`parseYaml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-yaml/parse-yaml.ts) — Reads YAML text as YAML 1.2 reads it, or says why it does not.
- [`parseYamlDocuments`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-yaml-documents/parse-yaml-documents.ts) — Reads every document of a YAML text, such as a file of Kubernetes manifests.
- [`formatYaml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-yaml/format-yaml.ts) — Writes a value as YAML that YAML 1.1 and 1.2 readers read back the same.

<h3 id="toml-functions">TOML</h3>

- [`parseToml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-toml/parse-toml.ts) — Reads a TOML document as TOML 1.1 reads it, or says why it does not.
- [`formatToml`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-toml/format-toml.ts) — Writes an object as TOML that TOML 1.0 and 1.1 readers read the same.

<h3 id="spreadsheets-functions">Spreadsheets</h3>

- [`readSpreadsheet`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/read-spreadsheet/read-spreadsheet.ts) — Reads the worksheets of an `.xlsx` file, such as an upload, into rows of typed values, or says why it will not.
- [`createSpreadsheet`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-spreadsheet/create-spreadsheet.ts) — Writes rows or records as an `.xlsx` file with one or more sheets.
- [`createSheetNames`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-sheet-names/create-sheet-names.ts) — Turns any texts into sheet names that `createSpreadsheet` takes, all different and in the same order.
- [`convertRowsToRecords`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/convert-rows-to-records/convert-rows-to-records.ts) — Turns rows into one record per row, keyed by the texts of a header row.
- [`formatCellReference`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/format-cell-reference/format-cell-reference.ts) — Writes the reference of a cell, such as `C7`, from its row and column counted from 0.
- [`parseCellReference`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/parse-cell-reference/parse-cell-reference.ts) — Reads the reference of a cell, such as `C7`, as its row and column counted from 0.

<h3 id="zip-archives-functions">ZIP archives</h3>

- [`createZip`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/create-zip/create-zip.ts) — Packs files into one ZIP archive, for a "download all" button or an export.
- [`readZip`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/read-zip/read-zip.ts) — Reads the files of a ZIP archive, such as an upload, and says why when it will not.
- [`getCrc32`](https://github.com/sgx4u/toolkit/blob/release/data-format/v1/packages/data-format/src/get-crc32/get-crc32.ts) — Returns the CRC-32 checksum of bytes, as ZIP, gzip and PNG files store it.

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
