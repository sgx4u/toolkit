import { toExcelSerialDate } from "@sgx4u/date-time";
import {
    forbiddenControls,
    forbiddenPunctuation,
    maximumColumns,
    maximumNameLength,
    maximumRows,
} from "../constants/spreadsheet.constant.js";
import { createZip } from "../create-zip/create-zip.js";
import { formatXml } from "../format-xml/format-xml.js";
import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";
import { toColumnName } from "../utils/column-name.util.js";
import { classifyNumberFormat } from "../utils/number-format.util.js";
import { listRecordKeys } from "../utils/record-keys.util.js";
import { toNameKey } from "../utils/sheet-name.util.js";
import type {
    CreateSpreadsheetArgumentsType,
    CreateSpreadsheetSheetType,
    SpreadsheetCellType,
    SpreadsheetColumnType,
    SpreadsheetHeaderStyleType,
} from "./create-spreadsheet.type.js";

const maximumTextLength = 32_767;
/** Excel does not open a file with many more custom number formats. */
const maximumFormats = 200;
/** One piece of a format code: quoted or escaped text, a bracket or a code. */
const formatToken =
    /"[^"]*"|[\\_*].|\[[^\]]*\]|General|AM\/PM|A\/P|E[+-]|a{3,}|y+|m+|d+|h+|s+|./gisu;
/** The characters that Excel shows as they are without quotes. */
const literal = /^(?:[ $+\-(),!^&'~{}<>=]|\p{Sc})$/u;
/** About how many characters of a part are joined before the next piece. */
const chunkLength = 1_000_000;
const millisecondsPerDay = 86_400_000;
const dateFormat = "yyyy-mm-dd";
const dateTimeFormat = "yyyy-mm-dd hh:mm:ss";

const mainNamespace =
    "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relationshipsNamespace =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageNamespace = "http://schemas.openxmlformats.org/package/2006";
const contentType = "application/vnd.openxmlformats-officedocument";
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';

/** A sheet as it is written: its cells by position and its columns. */
type TableType = {
    name: string;
    headerStyle: SpreadsheetHeaderStyleType;
    columns: readonly SpreadsheetColumnType[];
    /** The header texts, or `undefined` for a sheet without a header row. */
    header: readonly (string | undefined)[] | undefined;
    rows: readonly (readonly SpreadsheetCellType[])[];
};

/** The styles and shared strings that the sheets fill as they are written. */
type BookType = {
    fonts: Map<string, number>;
    fills: Map<string, number>;
    formats: Map<string, number>;
    styles: Map<string, number>;
    strings: Map<string, number>;
    /** How many cells refer to a shared string. */
    stringCount: number;
};

/** The parts of a cell style that differ between cells. */
type StyleType = {
    format?: string | undefined;
    /** Set for a header cell. */
    header?: SpreadsheetHeaderStyleType | undefined;
    isQuoted?: boolean;
};

/**
 * Writes rows or records as an `.xlsx` file with one or more sheets.
 *
 * A string, a number, a boolean and a `Date` are written as a cell of that
 * type, and `null` and `undefined` leave the cell empty. A sheet has no time
 * zone: a `Date` is written with its UTC fields as the clock reading. For local
 * time, first call `changeTimeZoneKeepingWallTime({ date, fromTimeZone,
 * toTimeZone: "UTC" })` of `@sgx4u/date-time`. Excel keeps 15 digits
 * of a number, so pass a long id as text.
 *
 * Text is always written as text, and no formula is ever written, so `"=1+1"`
 * shows as those four characters. Text that starts with `=`, `+`, `-` or `@` is
 * also marked so that editing the cell keeps it text. Saving the file as CSV
 * loses both; to write CSV, use `formatCsv` with `guardFormulas: true`. A
 * character XML cannot hold is written as `_xHHHH_`, which spreadsheet apps
 * read back, and a lone surrogate becomes U+FFFD.
 *
 * In a number format, put text in quotes, as in `0" kg"`, or escape one
 * character with `\\`, as in `0\\°`. Without them, only format codes, digits,
 * currency signs, spaces and ``$ - + / ( ) : ! ^ & ' ~ { } < > = . , % @`` are
 * taken, because Excel reads many other letters as date or time codes and does
 * not open a file with `0 kg`.
 *
 * The same input gives the same bytes on the same runtime, and no input is
 * changed. The whole file is built in memory and the call blocks the thread
 * between its steps; for a large one in a browser, run it in a Web Worker.
 *
 * @returns The bytes of the file.
 * @throws {@link RangeError} When the file would be wrong or need repair: no
 * sheet; a sheet name that is not allowed; more than 1,048,576 rows or 16,384
 * columns; a text over 32,767 characters; a number that is not finite; a date
 * that is invalid or outside the years 1900 to 9999; a width, a colour or a
 * number format that is not allowed; more than 200 different number formats,
 * the two for dates included; or a file of 4 GB.
 *
 * @example
 * const bytes = await createSpreadsheet({
 *     sheets: [{
 *         name: "Sales",
 *         records: [{ item: "Pen", total: 12.5 }],
 *         columns: [
 *             { key: "item", header: "Item" },
 *             { key: "total", header: "Total", numberFormat: "#,##0.00" },
 *         ],
 *     }],
 * });
 * await readSpreadsheet({ bytes });
 * // rows: [["Item", "Total"], ["Pen", 12.5]]
 *
 * @example
 * await createSpreadsheet({ sheets: [{ name: "Q1/Q2", rows: [] }] });
 * // RangeError: createSpreadsheet: name must be free of / \ ? * : [ ], received Q1/Q2
 *
 * @see {@link createSheetNames} Turns any texts into sheet names it takes.
 * @see {@link readSpreadsheet} Reads a file.
 */
export async function createSpreadsheet({
    sheets,
}: CreateSpreadsheetArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    assertNames(sheets);
    const tables = sheets.map(toTable);
    const book: BookType = {
        // The first entries are the ones every styles part must start with.
        fonts: new Map([[writeFont({ isBold: false }), 0]]),
        fills: new Map([
            [writeFill("none"), 0],
            [writeFill("gray125"), 1],
        ]),
        formats: new Map(),
        styles: new Map([[writeStyle({ format: 0, font: 0, fill: 0 }), 0]]),
        strings: new Map(),
        stringCount: 0,
    };
    const worksheets = tables.map((table, index) => ({
        path: `xl/worksheets/sheet${index + 1}.xml`,
        content: writeSheet(table, book),
    }));

    return createZip({
        files: [
            ...writeFrame(tables),
            { path: "xl/styles.xml", content: writeStyles(book) },
            { path: "xl/sharedStrings.xml", content: writeStrings(book) },
            ...worksheets,
        ],
    });
}

/** Refuses a list of sheets whose names a workbook cannot have. */
function assertNames(sheets: readonly CreateSpreadsheetSheetType[]): void {
    if (sheets.length === 0) {
        throw new RangeError(
            "createSpreadsheet: sheets must be at least one sheet, received 0",
        );
    }

    const names = new Set<string>();
    for (const { name } of sheets) {
        let requirement: string | undefined;
        if (name.length === 0 || name.length > maximumNameLength) {
            requirement = "1 to 31 characters long";
        } else if (forbiddenPunctuation.test(name)) {
            requirement = "free of / \\ ? * : [ ]";
        } else if (forbiddenControls.test(name)) {
            requirement = "free of control characters and lone surrogates";
        } else if (name.startsWith("'") || name.endsWith("'")) {
            requirement = "free of ' at its start and end";
        } else if (toNameKey(name) === "HISTORY") {
            requirement = "other than History, which Excel keeps for itself";
        } else if (names.has(toNameKey(name))) {
            requirement = "used by one sheet only, in any case";
        }
        if (requirement !== undefined) {
            throw new RangeError(
                `createSpreadsheet: name must be ${requirement}, received ${name}`,
            );
        }

        names.add(toNameKey(name));
    }
}

/** A sheet as rows of cells under an optional header, checked for its size. */
function toTable(sheet: CreateSpreadsheetSheetType): TableType {
    const { name, headerStyle = {} } = sheet;
    let table: Pick<TableType, "columns" | "header" | "rows">;
    if ("records" in sheet) {
        const { records } = sheet;
        const columns: readonly (SpreadsheetColumnType & { key: string })[] =
            sheet.columns ?? listRecordKeys(records).map((key) => ({ key }));
        const header =
            columns.length === 0
                ? undefined
                : columns.map((column) => column.header ?? column.key);
        // Before the grid of rows by columns is built, which a few thousand
        // keys too many would make larger than the memory.
        assertSize(name, {
            rowCount: records.length,
            columnCount: columns.length,
            header,
        });
        table = {
            columns,
            header,
            rows: records.map((record) =>
                columns.map(({ key }) =>
                    Object.hasOwn(record, key) ? record[key] : undefined,
                ),
            ),
        };
    } else {
        const { rows, columns = [] } = sheet;
        const header = columns.some((column) => column.header !== undefined)
            ? columns.map((column) => column.header)
            : undefined;
        assertSize(name, {
            rowCount: rows.length,
            columnCount: rows.reduce(
                (count, row) => Math.max(count, row.length),
                columns.length,
            ),
            header,
        });
        table = { columns, header, rows };
    }

    assertColumns(table.columns);
    assertColors(headerStyle);

    return { name, headerStyle, ...table };
}

/** Refuses more rows or columns than a sheet has. */
function assertSize(
    name: string,
    {
        rowCount,
        columnCount,
        header,
    }: {
        rowCount: number;
        columnCount: number;
        header: TableType["header"];
    },
): void {
    const total = rowCount + (header === undefined ? 0 : 1);
    if (total > maximumRows) {
        throw new RangeError(
            `createSpreadsheet: rows of ${name} must be at most ${maximumRows} with the header, received ${total}`,
        );
    }
    if (columnCount > maximumColumns) {
        throw new RangeError(
            `createSpreadsheet: columns of ${name} must be at most ${maximumColumns}, received ${columnCount}`,
        );
    }
}

/** Refuses a width or a number format that Excel would not open. */
function assertColumns(columns: readonly SpreadsheetColumnType[]): void {
    for (const { width, numberFormat } of columns) {
        if (width !== undefined && !(width > 0 && width <= 255)) {
            throw new RangeError(
                `createSpreadsheet: width must be above 0 and at most 255, received ${width}`,
            );
        }
        if (numberFormat === undefined || isNumberFormat(numberFormat)) {
            continue;
        }

        throw new RangeError(
            `createSpreadsheet: numberFormat must be a format code that Excel reads, of 1 to 255 characters and with its text in quotes, received ${numberFormat}`,
        );
    }
}

/**
 * Whether Excel opens a file that holds this format code.
 *
 * @decision Every section of the code is checked in full, because Excel reports a file with a bad format code as damaged.
 */
function isNumberFormat(code: string): boolean {
    if (code === "" || code.length > 255 || forbiddenControls.test(code)) {
        return false;
    }

    const sections = [""];
    // The kinds of bracket the section holds, each of which it may hold once.
    const brackets = new Set<string>();
    const conditional = new Set<number>();
    for (const token of code.match(formatToken) ?? []) {
        if (token === ";") {
            sections.push("");
            brackets.clear();
            continue;
        }

        const symbol = toSymbol(token);
        if (symbol === undefined) return false;
        if (token.length > 1 && token.startsWith("[") && symbol === "") {
            const kind = toBracketKind(token);
            if (brackets.has(kind)) return false;
            brackets.add(kind);
            // Only the first two sections take a condition.
            if (kind === "condition" && sections.length > 2) return false;
            if (kind === "condition") conditional.add(sections.length - 1);
        }

        sections[sections.length - 1] += symbol;
    }

    return (
        sections.length <= 4 &&
        sections.every(
            (section, index) =>
                isSection(section) &&
                // Text takes the last section, and the fourth shows no number.
                (!section.includes("@") ||
                    (index === sections.length - 1 &&
                        !conditional.has(index))) &&
                (index < 3 || !/[01#dmhsHTS.%]/.test(section)),
        )
    );
}

/**
 * What a token stands for: `0` the digit `0`, `#` the other placeholders, `1`
 * another digit, `d`, `m`, `h` and `s` a date or time code (`m` for `m` and
 * `mm`, which may be a month or minutes), `H`, `T` and `S` an elapsed time (`S`
 * in seconds), `G` for `General`, `A` for AM and PM, `E` an exponent, a sign as
 * itself, a space for other text, `q` for quoted, escaped or fill text, an
 * empty string for a bracket that means nothing here, or `undefined` for what
 * Excel refuses.
 */
function toSymbol(token: string): string | undefined {
    if (token.length > 1) {
        if (/^["\\_*]/.test(token)) return "q";
        if (token.startsWith("[")) return toBracketSymbol(token);
        if (/^general$/i.test(token)) return "G";
        if (token.includes("/")) return "A";
        if (/^e[+-]$/i.test(token)) {
            // A small `e` is the era year, with a sign after it.
            return token.startsWith("E") ? "E" : "d";
        }
    }
    // A capital `B` or `E` alone is not a code, unlike the small one.
    if (/^[BE]$/.test(token)) return undefined;
    if (/^h/i.test(token)) return "h";
    if (/^s/i.test(token)) return "s";
    if (/^mm?$/i.test(token)) return "m";
    if (/^(?:[ymdbeg]|a{3})/i.test(token)) return "d";
    if (/^[#?]$/.test(token)) return "#";
    if (token === "0") return "0";
    if (/^[1-9]$/.test(token)) return "1";

    if (/^[@.,/:%]$/.test(token)) return token;

    // Anything else needs quotes: a letter, or a quote, bracket or one of \ _ *
    // with nothing to close or follow it.
    return literal.test(token) ? " " : undefined;
}

/** What a bracket stands for: a colour, a condition, a locale or a time. */
function toBracketSymbol(token: string): string | undefined {
    if (/^\[h+\]$/i.test(token)) return "H";
    if (/^\[m+\]$/i.test(token)) return "T";
    if (/^\[s+\]$/i.test(token)) return "S";

    return /^\[(?:[<>=$].*|black|blue|cyan|green|magenta|red|white|yellow|color ?(?:[1-9]|[1-4]\d|5[0-6])|dbnum[1-4])\]$/i.test(
        token,
    )
        ? ""
        : undefined;
}

/** Which of the brackets without a time this one is. */
function toBracketKind(token: string): string {
    if (/^\[[<>=]/.test(token)) return "condition";
    if (token.startsWith("[$")) return "locale";

    return /^\[db/i.test(token) ? "digits" : "colour";
}

/** Whether the codes of one section can stand together. */
function isSection(section: string): boolean {
    const isDate = /[dmhsHTS]/.test(section);
    const isGeneral = section.includes("G");
    const isText = section.includes("@");
    if (
        /G.*G|[HTS].*[HTS]|h.*[HTS]|[HTS].*A|A.*[HTS]|S.*s|s.*S/.test(section)
    ) {
        return false;
    }
    // No elapsed minutes after minutes: an `m` or `mm` after seconds, or just
    // before them.
    if (/(?:s[^mT]*m|m[^dmhsHTS]*s).*T/.test(section)) return false;
    // No point or slash before the first date or time code.
    if (isDate && /^[^dmhsHTS]*[./]/.test(section)) return false;
    if (!isDate && !isGeneral && !isText) {
        // Quoted text may stand between the codes of a number.
        const codes = section.replaceAll("q", "");
        // A number: no colon or AM/PM before a digit, no point together with
        // a slash, and one whole exponent or fraction.
        return (
            !/:.*[01#]|A.*[01#.]|\/.*\.|\..*\/|E.*E|E.*\/|\/.*E/.test(codes) &&
            (!codes.includes("E") || /[0#][^E]*E[^0#]*[0#]/.test(codes)) &&
            !codes.replace(/[0#][ ,]*\/[ ,]*[01#]/, "").includes("/") &&
            // No comma groups the digits of a numerator or denominator.
            !/[0#1],+[0#1]+[ q,]*\/|\/[ q,]*[0#1]+,+[0#1]/.test(section) &&
            // A denominator of digits has at most five.
            !/\/[^01#]*[01]{6}/.test(codes) &&
            // A denominator is all placeholders or all digits.
            !/\/[^01#]*(?:#[^01]*[01]|[01][^#]*#)/.test(codes)
        );
    }
    if (Number(isDate) + Number(isGeneral) + Number(isText) > 1) return false;
    // A time may show fractions of a second, with no text inside them.
    const rest = isDate ? section.replaceAll(/\.0{1,3}(?!0)/g, "") : section;
    if (/[01#E]/.test(rest)) return false;
    if (isDate) return !rest.includes("%");

    return !(isText ? /[./%]/ : /[./]/).test(rest);
}

/** Refuses a colour that is not six hexadecimal digits. */
function assertColors({
    textColor,
    backgroundColor,
}: SpreadsheetHeaderStyleType): void {
    for (const [name, color] of Object.entries({
        textColor,
        backgroundColor,
    })) {
        if (color === undefined || /^#[0-9a-f]{6}$/i.test(color)) continue;
        throw new RangeError(
            `createSpreadsheet: ${name} must be a colour as #RRGGBB, received ${color}`,
        );
    }
}

/** One font of the styles part. */
function writeFont({ isBold, textColor }: SpreadsheetHeaderStyleType): string {
    const bold = isBold === false ? "" : "<b/>";
    const color =
        textColor === undefined
            ? ""
            : `<color rgb="FF${textColor.slice(1).toUpperCase()}"/>`;

    return `<font>${bold}<sz val="11"/>${color}<name val="Calibri"/><family val="2"/></font>`;
}

/** One fill of the styles part: a built-in pattern or a solid colour. */
function writeFill(fill: string): string {
    if (!fill.startsWith("#")) {
        return `<fill><patternFill patternType="${fill}"/></fill>`;
    }

    return `<fill><patternFill patternType="solid"><fgColor rgb="FF${fill.slice(1).toUpperCase()}"/><bgColor indexed="64"/></patternFill></fill>`;
}

/** One cell style of the styles part. */
function writeStyle({
    format,
    font,
    fill,
    isQuoted = false,
}: {
    format: number;
    font: number;
    fill: number;
    isQuoted?: boolean;
}): string {
    const flags = [
        format === 0 ? "" : ' applyNumberFormat="1"',
        font === 0 ? "" : ' applyFont="1"',
        fill === 0 ? "" : ' applyFill="1"',
        isQuoted ? ' quotePrefix="1"' : "",
    ].join("");

    return `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0"${flags}/>`;
}

/** The XML of one worksheet, in pieces of about a megabyte. */
function writeSheet(table: TableType, book: BookType): Blob {
    const { header, rows, columns, headerStyle } = table;
    const pieces: string[] = [];
    let piece = `${declaration}<worksheet xmlns="${mainNamespace}">${writeView(table)}${writeColumns(table)}<sheetData>`;
    const offset = header === undefined ? 0 : 1;
    if (header !== undefined) {
        piece += writeRow(header, {
            name: table.name,
            rowIndex: 0,
            styleOf: () => ({ header: headerStyle }),
            book,
        });
    }

    for (const [index, row] of rows.entries()) {
        piece += writeRow(row, {
            name: table.name,
            rowIndex: index + offset,
            styleOf: (value, column) => ({
                format: chooseFormat(value, columns[column]),
            }),
            book,
        });
        if (piece.length >= chunkLength) {
            pieces.push(piece);
            piece = "";
        }
    }

    pieces.push(`${piece}</sheetData></worksheet>`);

    return new Blob(pieces);
}

/** The view of a sheet, which freezes the header when asked to. */
function writeView({ header, headerStyle }: TableType): string {
    if (header === undefined || headerStyle.isFrozen !== true) return "";

    return '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/></sheetView></sheetViews>';
}

/** The widths of the columns, given or fitted to what they show. */
function writeColumns({ columns, header, rows }: TableType): string {
    const widths: number[] = [];
    for (const row of [header ?? [], ...rows.slice(0, 1000)]) {
        const isHeader = row === header;
        for (const [column, value] of row.entries()) {
            const format = isHeader
                ? undefined
                : chooseFormat(value, columns[column]);
            widths[column] = Math.max(
                widths[column] ?? 0,
                measure(value, format),
            );
        }
    }

    let output = "";
    const count = Math.max(widths.length, columns.length);
    for (let column = 0; column < count; column += 1) {
        const width =
            columns[column]?.width ??
            Math.min(Math.max((widths[column] ?? 0) + 2, 8), 60);
        output += `<col min="${column + 1}" max="${column + 1}" width="${width}" customWidth="1"/>`;
    }

    return output === "" ? "" : `<cols>${output}</cols>`;
}

/** The XML of one row, or nothing for a row without a value. */
function writeRow(
    values: readonly SpreadsheetCellType[],
    {
        name,
        rowIndex,
        styleOf,
        book,
    }: {
        name: string;
        rowIndex: number;
        styleOf: (value: SpreadsheetCellType, column: number) => StyleType;
        book: BookType;
    },
): string {
    let cells = "";
    for (let column = 0; column < values.length; column += 1) {
        const value = values[column];
        if (value === null || value === undefined) continue;
        cells += writeCell(value, {
            sheetName: name,
            reference: `${toColumnName(column)}${rowIndex + 1}`,
            style: styleOf(value, column),
            book,
        });
    }

    return cells === "" ? "" : `<row r="${rowIndex + 1}">${cells}</row>`;
}

/** The format of a cell in a column, or `undefined` for `General`. */
function chooseFormat(
    value: SpreadsheetCellType,
    column: SpreadsheetColumnType | undefined,
): string | undefined {
    const format = column?.numberFormat;
    if (typeof value === "number") return format;
    if (!(value instanceof Date)) return undefined;

    const kind = format === undefined ? "number" : classifyNumberFormat(format);
    if (kind === "date" || kind === "clock") return format;

    return value.getTime() % millisecondsPerDay === 0
        ? dateFormat
        : dateTimeFormat;
}

/** About how many characters a cell shows. */
function measure(
    value: SpreadsheetCellType,
    format: string | undefined,
): number {
    if (value === null || value === undefined) return 0;
    if (value instanceof Date)
        return measureDate(0, listSections(format ?? "")[0] ?? []);
    if (typeof value === "number" && format !== undefined) {
        return measureNumber(value, format);
    }
    if (typeof value === "number") return measureGeneral(value);
    let longest = 0;
    for (const line of String(value).split("\n")) {
        longest = Math.max(longest, countWidth(line));
    }

    return longest;
}

/** About how many characters a date, a time or an elapsed time takes. */
function measureDate(days: number, tokens: readonly string[]): number {
    let length = 0;
    for (const token of tokens) {
        const elapsed = /^\[([hms])\1*\]$/i.exec(token)?.[1]?.toLowerCase();
        if (elapsed !== undefined) {
            const perDay = { h: 24, m: 1440, s: 86_400 }[elapsed] ?? 0;
            const total = String(Math.floor(Math.abs(days) * perDay));
            length += Math.max(total.length, token.length - 2);
        } else if (/^y/i.test(token)) {
            length += token.length > 2 ? 4 : 2;
        } else if (/^e/i.test(token)) {
            // The year in four digits, and the sign that may follow.
            length += token.length + 3;
        } else if (/^(?:[md]{3}|a{3})/i.test(token)) {
            // A short month or day name, the longest one with room for its
            // wide letters, and one letter.
            length += token.length === 3 ? 3 : token.length === 4 ? 10 : 1;
        } else if (/^[mdhs]/i.test(token)) {
            length += 2;
        } else {
            // `AM/PM` shows two letters and `A/P` one.
            length += /^am\/pm$/i.test(token) ? 2 : measureText(token);
        }
    }

    return length;
}

/** The tokens of each section of a format code. */
function listSections(format: string): string[][] {
    let section: string[] = [];
    const sections = [section];
    for (const token of format.match(formatToken) ?? []) {
        if (token === ";") sections.push((section = []));
        else section.push(token);
    }

    return sections;
}

/** About how many characters a number takes under a format. */
function measureNumber(value: number, format: string): number {
    const sections = listSections(format);
    // A last section with `@` is for text.
    if (sections.length > 1 && sections.at(-1)?.includes("@")) sections.pop();
    // A second section is for negative numbers, and a third for zero.
    let index = 0;
    if (value < 0 && sections.length > 1) index = 1;
    else if (value === 0 && sections.length > 2) index = 2;

    const tokens = sections[index] ?? [];
    // Only the first section puts the minus sign before the number itself.
    const sign = value < 0 && index === 0 ? 1 : 0;
    const kind = classifyNumberFormat(format);
    if (kind !== "number") return measureDate(value, tokens);

    let literals = 0;
    let codes = "";
    let isGeneral = false;
    for (const token of tokens) {
        if (/^[0#?.,]$/.test(token)) codes += token;
        else if (/^general$/i.test(token)) isGeneral = true;
        else literals += measureText(token);
    }

    if (isGeneral || tokens.includes("@")) {
        return measureGeneral(sign ? value : Math.abs(value)) + literals;
    }
    if (!/[0#?]/.test(codes)) return literals;

    const scaled = Math.abs(value) * (tokens.includes("%") ? 100 : 1);
    const decimals = /\.([0#?]*)/.exec(codes)?.[1]?.length ?? 0;
    const shown = scaled.toFixed(Math.min(decimals, 30));
    const whole = shown.split(".")[0]?.length ?? 0;
    // `000000` fills a number up to six digits with zeros.
    const end = tokens.findIndex((t) => /^(?:[./]|e[+-])$/i.test(t));
    const zeros = tokens
        .slice(0, end === -1 ? tokens.length : end)
        .filter((t) => t === "0").length;
    const digits = Math.max(whole, zeros);
    const separators = /[0#?],[0#?]/.test(codes)
        ? Math.floor((digits - 1) / 3)
        : 0;

    // A fraction shows about two characters for each code of its denominator.
    const slash = tokens.indexOf("/");
    const fraction =
        slash === -1
            ? 0
            : 2 *
              tokens.slice(slash + 1).filter((t) => /^[0-9#?]$/.test(t)).length;

    return (
        shown.length + digits - whole + separators + literals + fraction + sign
    );
}

/** The characters of a number under `General`, which shows at most 11. */
function measureGeneral(value: number): number {
    // The sign comes on top of the 11.
    return Math.min(String(value).length, value < 0 ? 12 : 11);
}

/** The characters a text takes, a Chinese, Japanese or Korean one as two. */
function countWidth(text: string): number {
    const wide = text.match(
        /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFF60]/g,
    );

    return text.length + (wide?.length ?? 0);
}

/** How many characters a token that is not a number or date code shows. */
function measureText(token: string): number {
    if (token.startsWith('"')) return countWidth(token.slice(1, -1));
    // Of a bracket, only the currency symbol of `[$€-407]` is shown.
    if (token.startsWith("[")) {
        return /^\[\$([^-\]]*)/.exec(token)?.[1]?.length ?? 0;
    }
    if (token.startsWith("*")) return 0;

    return /^(?:[\\_]|a\/p$)/i.test(token) ? 1 : countWidth(token);
}

/** The XML of one cell with a value. */
function writeCell(
    value: string | number | boolean | Date,
    {
        sheetName,
        reference,
        style,
        book,
    }: {
        sheetName: string;
        reference: string;
        style: StyleType;
        book: BookType;
    },
): string {
    // How an error names the cell.
    const cell = `${sheetName}!${reference}`;
    let type = "";
    let stored: number;
    let isQuoted = false;
    if (typeof value === "string") {
        type = ' t="s"';
        stored = addString(cell, value, book);
        isQuoted = /^[=+\-@]/.test(value);
    } else if (typeof value === "boolean") {
        type = ' t="b"';
        stored = value ? 1 : 0;
    } else if (typeof value === "number") {
        if (!Number.isFinite(value)) {
            throw new RangeError(
                `createSpreadsheet: ${cell} must be a finite number, received ${value}`,
            );
        }

        stored = value;
    } else {
        stored = toSerial(cell, value);
    }

    const index = addStyle({ ...style, isQuoted }, book);

    return `<c r="${reference}"${index === 0 ? "" : ` s="${index}"`}${type}><v>${stored}</v></c>`;
}

/** The position of a text among the shared strings. */
function addString(cell: string, value: string, book: BookType): number {
    if (value.length > maximumTextLength) {
        throw new RangeError(
            `createSpreadsheet: ${cell} must be a text of at most ${maximumTextLength} characters, received ${value.length}`,
        );
    }

    book.stringCount += 1;

    return addEntry(book.strings, value);
}

/** The position of a key in a list without repeats, added when it is new. */
function addEntry(entries: Map<string, number>, key: string): number {
    let index = entries.get(key);
    if (index === undefined) {
        index = entries.size;
        entries.set(key, index);
    }

    return index;
}

/** The days since the start of the 1900 date system. */
function toSerial(cell: string, value: Date): number {
    const year = value.getUTCFullYear();
    if (!(year >= 1900 && year <= 9999)) {
        throw new RangeError(
            `createSpreadsheet: ${cell} must be a date from 1900 to 9999, received ${Number.isNaN(year) ? "an invalid date" : value.toISOString()}`,
        );
    }

    return toExcelSerialDate({ date: value, timeZone: "UTC" })!;
}

/** The position of a cell style among the styles. */
function addStyle(
    { format, header, isQuoted = false }: StyleType,
    book: BookType,
): number {
    // The first style, which most cells have.
    if (format === undefined && header === undefined && !isQuoted) return 0;

    const background = header?.backgroundColor;
    // The ids below 164 are kept for the built-in formats.
    const formatId =
        format === undefined || format === "General"
            ? 0
            : 164 + addEntry(book.formats, format);
    if (book.formats.size > maximumFormats) {
        throw new RangeError(
            `createSpreadsheet: numberFormat must be one of at most ${maximumFormats} different formats in a file, received ${format}`,
        );
    }

    return addEntry(
        book.styles,
        writeStyle({
            format: formatId,
            font:
                header === undefined
                    ? 0
                    : addEntry(book.fonts, writeFont(header)),
            fill:
                background === undefined
                    ? 0
                    : addEntry(book.fills, writeFill(background)),
            isQuoted,
        }),
    );
}

/** The parts that say what the file holds and how its parts are linked. */
function writeFrame(
    tables: readonly TableType[],
): { path: string; content: string }[] {
    const numbers = tables.map((_, index) => index + 1);

    return [
        {
            path: "[Content_Types].xml",
            content: writeXml(
                "Types",
                { xmlns: `${packageNamespace}/content-types` },
                [
                    element("Default", {
                        Extension: "rels",
                        ContentType:
                            "application/vnd.openxmlformats-package.relationships+xml",
                    }),
                    element("Default", {
                        Extension: "xml",
                        ContentType: "application/xml",
                    }),
                    ...[
                        ["workbook", "sheet.main"],
                        ["styles", "styles"],
                        ["sharedStrings", "sharedStrings"],
                        ...numbers.map((number) => [
                            `worksheets/sheet${number}`,
                            "worksheet",
                        ]),
                    ].map(([part, type]) =>
                        element("Override", {
                            PartName: `/xl/${part}.xml`,
                            ContentType: `${contentType}.spreadsheetml.${type}+xml`,
                        }),
                    ),
                ],
            ),
        },
        {
            path: "_rels/.rels",
            content: writeRelationships([
                ["officeDocument", "xl/workbook.xml"],
            ]),
        },
        {
            path: "xl/workbook.xml",
            content: writeXml(
                "workbook",
                { xmlns: mainNamespace, "xmlns:r": relationshipsNamespace },
                [
                    // A frozen header refers to this view.
                    element("bookViews", {}, [element("workbookView", {})]),
                    element(
                        "sheets",
                        {},
                        tables.map(({ name }, index) =>
                            element("sheet", {
                                name: escapeLiteral(name),
                                sheetId: String(index + 1),
                                "r:id": `rId${index + 1}`,
                            }),
                        ),
                    ),
                ],
            ),
        },
        {
            path: "xl/_rels/workbook.xml.rels",
            content: writeRelationships([
                ...numbers.map(
                    (number) =>
                        ["worksheet", `worksheets/sheet${number}.xml`] as const,
                ),
                ["styles", "styles.xml"],
                ["sharedStrings", "sharedStrings.xml"],
            ]),
        },
    ];
}

/** A small part as XML. */
function writeXml(
    name: string,
    attributes: Record<string, string>,
    children: XmlElementNodeType[],
): string {
    return formatXml({
        element: element(name, attributes, children),
        indent: 0,
    });
}

/** One element of a small part. */
function element(
    name: string,
    attributes: Record<string, string>,
    children: XmlElementNodeType[] = [],
): XmlElementNodeType {
    return { type: "element", name, attributes, children };
}

/** A relationships part that links to each target by its kind. */
function writeRelationships(
    links: readonly (readonly [kind: string, target: string])[],
): string {
    return writeXml(
        "Relationships",
        { xmlns: `${packageNamespace}/relationships` },
        links.map(([kind, target], index) =>
            element("Relationship", {
                Id: `rId${index + 1}`,
                Type: `${relationshipsNamespace}/${kind}`,
                Target: target,
            }),
        ),
    );
}

/** The styles part, with everything the sheets have asked for. */
function writeStyles({ formats, fonts, fills, styles }: BookType): string {
    const codes = [...formats].map(
        ([code, index]) =>
            `<numFmt numFmtId="${164 + index}" formatCode="${escapeXml(code)}"/>`,
    );

    return [
        declaration,
        `<styleSheet xmlns="${mainNamespace}">`,
        codes.length === 0 ? "" : writeList("numFmts", codes),
        writeList("fonts", [...fonts.keys()]),
        writeList("fills", [...fills.keys()]),
        writeList("borders", [
            "<border><left/><right/><top/><bottom/><diagonal/></border>",
        ]),
        writeList("cellStyleXfs", [
            '<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>',
        ]),
        writeList("cellXfs", [...styles.keys()]),
        writeList("cellStyles", [
            '<cellStyle name="Normal" xfId="0" builtinId="0"/>',
        ]),
        "</styleSheet>",
    ].join("");
}

/** Escapes what means something else in XML. */
function escapeXml(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

/** A list of the styles part, which states how many it holds. */
function writeList(name: string, entries: readonly string[]): string {
    return `<${name} count="${entries.length}">${entries.join("")}</${name}>`;
}

/** The shared strings part, in pieces of about a megabyte. */
function writeStrings({ strings, stringCount }: BookType): Blob {
    const pieces: string[] = [];
    let piece = `${declaration}<sst xmlns="${mainNamespace}" count="${stringCount}" uniqueCount="${strings.size}">`;
    for (const text of strings.keys()) {
        const space = /^\s|\s$|\n/.test(text) ? ' xml:space="preserve"' : "";
        piece += `<si><t${space}>${encodeText(text)}</t></si>`;
        if (piece.length >= chunkLength) {
            pieces.push(piece);
            piece = "";
        }
    }

    pieces.push(`${piece}</sst>`);

    return new Blob(pieces);
}

/** Escapes the `_` of a text that would be read as an `_xHHHH_` escape. */
function escapeLiteral(text: string): string {
    // Also before a character that is about to be written with a `_`.
    return text.replaceAll(
        // eslint-disable-next-line no-control-regex
        /_(?=x[0-9A-Fa-f]{4}[_\u0000-\u0008\u000B-\u001F\uFFFE\uFFFF])/g,
        "_x005F_",
    );
}

/**
 * A text as a shared string holds it: CR and the characters XML cannot hold as
 * `_xHHHH_`, and the `_` of a text that already looks like that escaped too.
 */
function encodeText(text: string): string {
    const literal = escapeLiteral(
        text.replaceAll(/\p{Surrogate}/gu, "\uFFFD"),
    ).replaceAll(
        // eslint-disable-next-line no-control-regex
        /[\u0000-\u0008\u000B-\u001F\uFFFE\uFFFF]/g,
        (character) =>
            `_x${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}_`,
    );

    return escapeXml(literal);
}
