import {
    maximumColumns,
    maximumRows,
} from "../constants/spreadsheet.constant.js";
import { parseXml } from "../parse-xml/parse-xml.js";
import type { XmlElementNodeType } from "../parse-xml/parse-xml.type.js";
import { readZip } from "../read-zip/read-zip.js";
import type { SpreadsheetValueType } from "../types/spreadsheet.type.js";
import { assertLimit } from "../utils/arguments.util.js";
import { classifyNumberFormat } from "../utils/number-format.util.js";
import type { NumberFormatKindType } from "../utils/number-format.util.js";
import type {
    ReadSpreadsheetArgumentsType,
    ReadSpreadsheetResultType,
    SpreadsheetSheetType,
} from "./read-spreadsheet.type.js";

/** The largest `maximumSize`, which keeps every part within one string. */
const largestSize = 500_000_000;
/** The most characters of XML that are parsed in one piece. */
const largestPiece = 20_000_000;
/** About how many characters of rows or shared strings are parsed at once. */
const sliceLength = 200_000;
/** The longest namespace prefix that the tags of rows are searched with. */
const longestPrefix = 1000;
const millisecondsPerDay = 86_400_000;

/** The kinds of the built-in number formats that do not show a plain number. */
const builtInKinds = /* @__PURE__ */ (() =>
    new Map<number, NumberFormatKindType>([
        // From 71 the ids are the Thai dates and times.
        ...[
            14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 36, 50, 51, 54, 57, 58, 71,
            72, 73, 74, 77, 81,
        ].map((id) => [id, "date"] as const),
        ...[
            18, 19, 20, 21, 32, 33, 34, 35, 45, 47, 52, 53, 55, 56, 75, 76, 78,
            80,
        ].map((id) => [id, "clock"] as const),
        ...[46, 79].map((id) => [id, "elapsed"] as const),
    ]))();

/** Why a file is refused. */
type ReasonType = Extract<
    ReadSpreadsheetResultType,
    { isValid: false }
>["reason"];

/** Carries the reason a file is refused out of the reading functions. */
class Refusal extends Error {
    constructor(readonly reason: ReasonType) {
        super(reason);
    }
}

/** The file being read and how much more may be unpacked from it. */
type ArchiveType = { bytes: Uint8Array; remaining: number };

/** The unpacked parts by their names in lower case. */
type PartsType = ReadonlyMap<string, Uint8Array>;

/** One link from a part to another one. */
type RelationshipType = { type: string; path: string };

/** A worksheet as the workbook lists it. */
type SheetEntryType = { name: string; isHidden: boolean; path: string };

/** The workbook: its worksheets and the parts they share. */
type WorkbookType = {
    sheets: SheetEntryType[];
    isDate1904: boolean;
    sharedStringsPath: string | undefined;
    stylesPath: string | undefined;
};

/** What the cells of every worksheet are read with. */
type ContextType = {
    strings: readonly string[];
    /** The kind of each cell style, by the `s` of a cell. */
    kinds: readonly NumberFormatKindType[];
    isDate1904: boolean;
    /** The cells the result may still hold. */
    remainingCells: number;
};

/**
 * Reads the worksheets of an `.xlsx` file, such as an upload, into rows of
 * typed values, or says why it will not.
 *
 * `rows[0]` is row 1 of the sheet and the first value of a row is column A. A
 * gap is `null` or an empty row, and the empty cells and rows at the end are
 * dropped, styled ones too. A merged area is not filled: its value is in the
 * top-left cell. Chart, dialog and macro sheets are left out, and `.xlsm` and
 * `.xltx` files are read too.
 *
 * Text is a string, with the runs of rich text joined and the phonetic guides
 * left out. An error cell is its text, such as `"#N/A"`. A formula gives its
 * stored result; it is never calculated. A number is the stored one, so 50% is
 * `0.5`, and a length of time such as `[h]:mm` is a number of days.
 *
 * A number with a date format is a `Date`, rounded to the millisecond, whose
 * UTC fields are the date and time the sheet shows: a sheet has no time zone.
 * A time of day without a date stays a number, a fraction of a day. In the 1900
 * date system, serial 60 (the 29 February 1900 that never was), a serial below
 * 1 and one past the year 9999 stay numbers too.
 *
 * The bytes are not trusted. The ZIP headers are checked against what comes
 * out, a `DOCTYPE` is never expanded, and both limits stop the reading before
 * the memory is used. XML that is parsed in one piece may be at most
 * 20,000,000 characters: the workbook, the styles and the relationships, what a
 * worksheet holds around its rows, and a slice of rows or shared strings, which
 * is one of them with up to about 200,000 characters before it.
 *
 * The call blocks the thread between its steps; for a large file in a browser,
 * run it in a Web Worker.
 *
 * @returns `isValid: true` with the worksheets, or `isValid: false` with a
 * reason.
 * @throws {@link RangeError} When `maximumSize` or `maximumCells` is outside
 * the values it allows.
 *
 * @example
 * const bytes = await createSpreadsheet({
 *     sheets: [{ name: "People", rows: [["Name", "Age"], ["Ada", 36]] }],
 * });
 * await readSpreadsheet({ bytes });
 * // { isValid: true, sheets: [{ name: "People", isHidden: false,
 * //   rows: [["Name", "Age"], ["Ada", 36]], hasUncalculatedCells: false }] }
 *
 * @example
 * await readSpreadsheet({ bytes: new TextEncoder().encode("a,b") });
 * // { isValid: false, reason: "unsupported" }
 *
 * @see {@link createSpreadsheet} Writes a file.
 * @see {@link convertRowsToRecords} Turns rows into records by a header row.
 */
export async function readSpreadsheet({
    bytes,
    filter,
    maximumSize = 200_000_000,
    maximumCells = 5_000_000,
}: ReadSpreadsheetArgumentsType): Promise<ReadSpreadsheetResultType> {
    assertMaximumSize(maximumSize);
    assertLimit("readSpreadsheet: maximumCells", maximumCells);

    try {
        assertZip(bytes);
        const archive = { bytes, remaining: maximumSize };
        const workbook = await readWorkbook(archive);
        const selected =
            filter === undefined
                ? workbook.sheets
                : workbook.sheets.filter(({ name }, index) =>
                      filter(name, index),
                  );

        return {
            isValid: true,
            sheets: await readSheets(archive, workbook, selected, maximumCells),
        };
    } catch (error) {
        if (error instanceof Refusal) {
            return { isValid: false, reason: error.reason };
        }

        throw error;
    }
}

/** Refuses a size that would allow nothing or a part too long for a string. */
function assertMaximumSize(maximumSize: number): void {
    if (
        !Number.isInteger(maximumSize) ||
        maximumSize < 1 ||
        maximumSize > largestSize
    ) {
        throw new RangeError(
            `readSpreadsheet: maximumSize must be an integer from 1 to ${largestSize}, received ${maximumSize}`,
        );
    }
}

/**
 * Refuses bytes that are not a ZIP archive. An `.xls` file and an `.xlsx` file
 * with a password are both OLE files, told apart by the name of the part that
 * holds the encrypted package.
 */
function assertZip(bytes: Uint8Array): void {
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return;

    const isOle =
        bytes[0] === 0xd0 &&
        bytes[1] === 0xcf &&
        bytes[2] === 0x11 &&
        bytes[3] === 0xe0;
    if (isOle && hasUtf16Name(bytes, "EncryptedPackage")) {
        throw new Refusal("encrypted");
    }

    throw new Refusal("unsupported");
}

/** Whether the bytes hold an ASCII name written as UTF-16LE. */
function hasUtf16Name(bytes: Uint8Array, name: string): boolean {
    const length = name.length * 2;
    for (
        let at = bytes.indexOf(name.charCodeAt(0));
        at !== -1 && at + length <= bytes.length;
        at = bytes.indexOf(name.charCodeAt(0), at + 1)
    ) {
        let index = 0;
        while (
            index < name.length &&
            bytes[at + index * 2] === name.charCodeAt(index) &&
            bytes[at + index * 2 + 1] === 0
        ) {
            index += 1;
        }

        if (index === name.length) return true;
    }

    return false;
}

/** Finds the workbook through the relationships and lists its worksheets. */
async function readWorkbook(archive: ArchiveType): Promise<WorkbookType> {
    const packageRelationships = await readParts(archive, ["_rels/.rels"]);
    // An archive of something else has no relationships or no workbook.
    if (!packageRelationships.has("_rels/.rels")) {
        throw new Refusal("unsupported");
    }

    const main = [
        ...readRelationships(packageRelationships, "_rels/.rels", "").values(),
    ].find(({ type }) => type.endsWith("/officeDocument"));
    // An `.xlsb` workbook is binary.
    if (main === undefined || /\.bin$/i.test(main.path)) {
        throw new Refusal("unsupported");
    }

    const folder = main.path.slice(0, main.path.lastIndexOf("/") + 1);
    const relationshipsPath = `${folder}_rels/${main.path.slice(folder.length)}.rels`;
    const parts = await readParts(archive, [main.path, relationshipsPath]);
    const root = parsePart(parts, main.path);
    if (getLocalName(root.name) !== "workbook") {
        throw new Refusal("unsupported");
    }

    const relationships = readRelationships(parts, relationshipsPath, folder);
    const properties = findChildren(root, "workbookPr")[0];
    const linked = [...relationships.values()];

    return {
        sheets: listSheets(root, relationships),
        isDate1904: /^(?:1|true)$/.test(
            properties?.attributes["date1904"] ?? "",
        ),
        sharedStringsPath: linked.find(({ type }) =>
            type.endsWith("/sharedStrings"),
        )?.path,
        stylesPath: linked.find(({ type }) => type.endsWith("/styles"))?.path,
    };
}

/**
 * Unpacks the parts with these names, matched without case, and takes their
 * size from what may still be unpacked.
 */
async function readParts(
    archive: ArchiveType,
    paths: readonly string[],
): Promise<PartsType> {
    const wanted = new Set(paths.map((path) => path.toLowerCase()));
    const result = await readZip({
        bytes: archive.bytes,
        // `readZip` takes no 0, so the total is checked again below.
        maximumSize: Math.max(archive.remaining, 1),
        maximumFiles: Number.POSITIVE_INFINITY,
        filter: (path) => wanted.has(path.toLowerCase()),
    });
    if (!result.isValid) {
        throw new Refusal(
            result.reason === "unsafePath" ? "damaged" : result.reason,
        );
    }

    const parts = new Map<string, Uint8Array>();
    for (const { path, content } of result.files) {
        const name = path.toLowerCase();
        if (parts.has(name)) throw new Refusal("damaged");
        parts.set(name, content);
        archive.remaining -= content.length;
    }

    if (archive.remaining < 0) throw new Refusal("tooLarge");

    return parts;
}

/** The links of a part by their ids, with their targets as part names. */
function readRelationships(
    parts: PartsType,
    path: string,
    folder: string,
): Map<string, RelationshipType> {
    const relationships = new Map<string, RelationshipType>();
    for (const element of findChildren(
        parsePart(parts, path),
        "Relationship",
    )) {
        const { Id, Type, Target, TargetMode } = element.attributes;
        // A link to an address outside the file names no part.
        if (TargetMode === "External") continue;
        if (Id === undefined || Type === undefined || Target === undefined) {
            throw new Refusal("damaged");
        }

        relationships.set(Id, {
            type: Type,
            path: resolvePath(folder, Target),
        });
    }

    return relationships;
}

/** The part name of a target, which is relative to a folder or absolute. */
function resolvePath(folder: string, target: string): string {
    const segments: string[] = [];
    const path = target.startsWith("/") ? target.slice(1) : folder + target;
    for (const segment of path.split("/")) {
        if (segment === "" || segment === ".") continue;
        if (segment !== "..") segments.push(segment);
        else if (segments.pop() === undefined) throw new Refusal("damaged");
    }

    return segments.join("/");
}

/** A part that is small enough to be parsed in one piece. */
function parsePart(parts: PartsType, path: string): XmlElementNodeType {
    return parseText(decodePart(parts, path));
}

/** The text of a part, from UTF-8 or from UTF-16 with a byte order mark. */
function decodePart(parts: PartsType, path: string): string {
    const bytes = parts.get(path.toLowerCase());
    if (bytes === undefined) throw new Refusal("damaged");

    let encoding = "utf-8";
    if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = "utf-16le";
    if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = "utf-16be";
    try {
        return new TextDecoder(encoding, { fatal: true }).decode(bytes);
    } catch {
        throw new Refusal("damaged");
    }
}

/** The root of XML, or a refusal when it is too long or not well formed. */
function parseText(text: string): XmlElementNodeType {
    if (text.length > largestPiece) throw new Refusal("tooLarge");
    const root = parseXml(text);
    if (root === undefined) throw new Refusal("damaged");

    return root;
}

/** A name without its prefix, so prefixed and Strict files read the same. */
function getLocalName(name: string): string {
    return name.slice(name.indexOf(":") + 1);
}

/** The child elements with a name, whatever its prefix. */
function findChildren(
    element: XmlElementNodeType,
    name: string,
): XmlElementNodeType[] {
    return element.children.filter(
        (child): child is XmlElementNodeType =>
            child.type === "element" && getLocalName(child.name) === name,
    );
}

/** The worksheets of the workbook, without chart, dialog and macro sheets. */
function listSheets(
    root: XmlElementNodeType,
    relationships: ReadonlyMap<string, RelationshipType>,
): SheetEntryType[] {
    const elements = findChildren(root, "sheets").flatMap((element) =>
        findChildren(element, "sheet"),
    );
    if (elements.length === 0) throw new Refusal("damaged");

    const sheets: SheetEntryType[] = [];
    const paths = new Set<string>();
    for (const { attributes } of elements) {
        // The prefix of the relationship id is chosen by the file.
        const key = Object.keys(attributes).find(
            (name) => !name.startsWith("xmlns:") && name.endsWith(":id"),
        );
        const relationship = relationships.get(attributes[key ?? ""] ?? "");
        const { name, state } = attributes;
        if (relationship === undefined || name === undefined) {
            throw new Refusal("damaged");
        }
        if (!relationship.type.endsWith("/worksheet")) continue;
        const path = relationship.path.toLowerCase();
        if (paths.has(path)) throw new Refusal("damaged");
        paths.add(path);
        sheets.push({
            name: decodeEscapes(name),
            isHidden: state === "hidden" || state === "veryHidden",
            path: relationship.path,
        });
    }

    return sheets;
}

/** Unpacks the chosen worksheets with the parts they share and reads them. */
async function readSheets(
    archive: ArchiveType,
    { isDate1904, sharedStringsPath, stylesPath }: WorkbookType,
    selected: readonly SheetEntryType[],
    maximumCells: number,
): Promise<SpreadsheetSheetType[]> {
    if (selected.length === 0) return [];

    const shared = [sharedStringsPath, stylesPath].filter(
        (path) => path !== undefined,
    );
    const parts = await readParts(archive, [
        ...shared,
        ...selected.map(({ path }) => path),
    ]);
    const context: ContextType = {
        strings:
            sharedStringsPath === undefined
                ? []
                : readSharedStrings(decodePart(parts, sharedStringsPath)),
        kinds:
            stylesPath === undefined
                ? []
                : readKinds(parsePart(parts, stylesPath)),
        isDate1904,
        remainingCells: maximumCells,
    };

    return selected.map(({ name, isHidden, path }) => ({
        name,
        isHidden,
        ...readSheet(decodePart(parts, path), context),
    }));
}

/** The shared strings, in the order cells refer to them. */
function readSharedStrings(text: string): string[] {
    const strings: string[] = [];
    readItems(text, {
        root: "sst",
        container: "sst",
        item: "si",
        onItem: (element) => strings.push(readRichText(element)),
    });

    return strings;
}

/**
 * Parses the items of one long element a slice at a time, because the tree of
 * a whole sheet takes many times the memory of its text. The rest of the part
 * is parsed without them, so that a cut off or broken file is still refused.
 */
function readItems(
    text: string,
    {
        root,
        container,
        item,
        onItem,
    }: {
        root: string;
        container: string;
        item: string;
        onItem: (element: XmlElementNodeType) => void;
    },
): void {
    // The start tag, with the prefix the file uses and its attributes. No part
    // of it may hold a `<`, so that a failed match stops at the next tag.
    const opening = findMarkup(
        text,
        new RegExp(
            `<((?:[^\\s<>/:"'=!?]+:)?)${container}(?=[\\s/>])(?:\\s+[^\\s=/<>]+\\s*=\\s*(?:"[^"<]*"|'[^'<]*'))*\\s*(/?)>`,
            "g",
        ),
        0,
    );
    if (opening === null) throw new Refusal("damaged");

    const [tag, prefix = "", slash] = opening;
    // The engine refuses a pattern built from a very long text.
    if (prefix.length > longestPrefix) throw new Refusal("damaged");
    const start = opening.index + tag.length;
    // The prefix is the file's own text and may hold what a pattern reads.
    const name = prefix.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let end = start;
    if (slash === "") {
        const closing = new RegExp(`</${name}${container}(?=[\\s>])`, "g");
        const match = findMarkup(text, closing, start);
        if (match === null) throw new Refusal("damaged");
        end = match.index;
    }

    const shell = parseText(text.slice(0, start) + text.slice(end));
    if (getLocalName(shell.name) !== root) throw new Refusal("damaged");

    const next = new RegExp(`<${name}${item}(?=[\\s/>])`, "g");
    for (let from = start; from < end;) {
        const to = findCut(text, next, from, end);
        const slice = parseText(`<slice>${text.slice(from, to)}</slice>`);
        for (const element of findChildren(slice, item)) onItem(element);
        from = to;
    }
}

/**
 * Where the slice that starts at `from` ends: before the first item a slice
 * length further on. It reads forward only, so that all the cuts together take
 * linear time.
 */
function findCut(
    text: string,
    item: RegExp,
    from: number,
    end: number,
): number {
    // An item before this point belongs to the slice.
    const match = findMarkup(text, item, from, from + sliceLength);

    return match === null || match.index >= end ? end : match.index;
}

/**
 * The first match of a global pattern at or after `minimum` that is not inside
 * a comment, a CDATA section or a processing instruction, read from `from`,
 * which must be outside them too.
 */
function findMarkup(
    text: string,
    pattern: RegExp,
    from: number,
    minimum = from,
): RegExpExecArray | null {
    const landmark = new RegExp(
        `<!--|<!\\[CDATA\\[|<\\?|${pattern.source}`,
        "g",
    );
    landmark.lastIndex = from;
    for (
        let match = landmark.exec(text);
        match !== null;
        match = landmark.exec(text)
    ) {
        const [found] = match;
        let closing: string;
        if (found === "<!--") closing = "-->";
        else if (found === "<![CDATA[") closing = "]]>";
        else if (found === "<?") closing = "?>";
        else if (match.index >= minimum) return match;
        else continue;

        const closed = text.indexOf(closing, match.index + found.length);
        if (closed === -1) break;
        landmark.lastIndex = closed + closing.length;
    }

    return null;
}

/** The text of a shared or inline string, without its phonetic guide. */
function readRichText(element: XmlElementNodeType): string {
    let text = "";
    for (const child of element.children) {
        if (child.type !== "element") continue;
        const name = getLocalName(child.name);
        if (name === "t") text += getText(child);
        if (name === "r") {
            for (const run of findChildren(child, "t")) text += getText(run);
        }
    }

    return decodeEscapes(text);
}

/** The text directly inside an element. */
function getText({ children }: XmlElementNodeType): string {
    let text = "";
    for (const child of children) {
        if (child.type === "text") text += child.text;
    }

    return text;
}

/** Replaces each `_xHHHH_`, which stands for a character XML cannot hold. */
function decodeEscapes(text: string): string {
    return text.replaceAll(/_x([0-9A-Fa-f]{4})_/g, (_, code: string) =>
        String.fromCharCode(Number.parseInt(code, 16)),
    );
}

/** What the number format of each cell style shows. */
function readKinds(root: XmlElementNodeType): NumberFormatKindType[] {
    const custom = new Map<string, NumberFormatKindType>();
    for (const list of findChildren(root, "numFmts")) {
        for (const { attributes } of findChildren(list, "numFmt")) {
            custom.set(
                attributes["numFmtId"] ?? "",
                classifyNumberFormat(attributes["formatCode"] ?? ""),
            );
        }
    }

    return findChildren(root, "cellXfs")
        .flatMap((list) => findChildren(list, "xf"))
        .map(({ attributes }) => {
            const id = attributes["numFmtId"] ?? "0";

            return custom.get(id) ?? builtInKinds.get(Number(id)) ?? "number";
        });
}

/** The rows of one worksheet. */
function readSheet(
    text: string,
    context: ContextType,
): Pick<SpreadsheetSheetType, "rows" | "hasUncalculatedCells"> {
    const rows: SpreadsheetValueType[][] = [];
    let hasUncalculatedCells = false;
    let row = -1;
    readItems(text, {
        root: "worksheet",
        container: "sheetData",
        item: "row",
        onItem: (element) => {
            row = readRowIndex(element.attributes["r"], row + 1);
            let position = { row, column: -1 };
            for (const cell of findChildren(element, "c")) {
                position = readPosition(cell.attributes["r"], {
                    row,
                    column: position.column + 1,
                });
                const value = readValue(cell, context);
                if (value !== null) {
                    placeValue(rows, position, value, context);
                } else if (findChildren(cell, "f").length > 0) {
                    hasUncalculatedCells = true;
                }
            }
        },
    });

    return { rows, hasUncalculatedCells };
}

/** The index of a row, from its number or else the next one. */
function readRowIndex(reference: string | undefined, next: number): number {
    const index = reference === undefined ? next : Number(reference) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= maximumRows) {
        throw new Refusal("damaged");
    }

    return index;
}

/** Where a cell is, from a reference such as `B3` or else the next position. */
function readPosition(
    reference: string | undefined,
    next: { row: number; column: number },
): { row: number; column: number } {
    let position = next;
    if (reference !== undefined) {
        const match = /^([A-Z]{1,3})([0-9]{1,7})$/.exec(reference);
        if (match === null) throw new Refusal("damaged");
        const [, letters = "", digits] = match;
        let column = 0;
        for (const letter of letters) {
            column = column * 26 + letter.charCodeAt(0) - 64;
        }

        position = { row: Number(digits) - 1, column: column - 1 };
    }
    if (
        position.row < 0 ||
        position.row >= maximumRows ||
        position.column >= maximumColumns
    ) {
        throw new Refusal("damaged");
    }

    return position;
}

/** The typed value of a cell, or `null` when it has none. */
function readValue(
    cell: XmlElementNodeType,
    context: ContextType,
): SpreadsheetValueType {
    const type = cell.attributes["t"] ?? "n";
    if (type === "inlineStr") {
        const inline = findChildren(cell, "is")[0];

        return inline === undefined ? null : readRichText(inline);
    }

    const stored = findChildren(cell, "v")[0];
    if (stored === undefined) return null;
    const text = getText(stored);
    if (type === "str") return decodeEscapes(text);
    const trimmed = text.trim();
    if (trimmed === "") return null;
    if (type === "e") return trimmed;
    const kind = context.kinds[Number(cell.attributes["s"] ?? 0)];
    // A Strict file of Excel holds some numbers as `t="d"` too.
    if (type === "d" && Number.isNaN(Number(trimmed))) {
        return readIsoValue(trimmed, kind, context.isDate1904);
    }
    if (type === "b") {
        if (trimmed === "1" || trimmed === "true") return true;
        if (trimmed === "0" || trimmed === "false") return false;
        throw new Refusal("damaged");
    }

    // `Number` also reads `0x10`, which a sheet does not hold.
    const number = /^0[box]/i.test(trimmed) ? Number.NaN : Number(trimmed);
    if (type === "s") {
        const shared = context.strings[number];
        if (shared === undefined) throw new Refusal("damaged");

        return shared;
    }
    if ((type !== "n" && type !== "d") || !Number.isFinite(number)) {
        throw new Refusal("damaged");
    }

    return readNumber(number, kind, context.isDate1904);
}

/**
 * The value of a `t="d"` cell: a date, a time of day, or a length of time such
 * as `PT36H0M0.000S`. A date on the first days of the date system is read as
 * its serial number is, since Excel writes a time of day of zero as such a date
 * and counts the days before March 1900 one short.
 */
function readIsoValue(
    text: string,
    kind: NumberFormatKindType | undefined,
    isDate1904: boolean,
): number | Date {
    const length = /^PT(?=\d)(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(
        text,
    );
    if (length !== null) {
        const [, hours = 0, minutes = 0, seconds = 0] = length;
        // Excel adds the days between the two date systems to a 1904 length.
        const milliseconds =
            Number(hours) * 3_600_000 +
            Number(minutes) * 60_000 +
            Math.round(Number(seconds) * 1000) -
            (isDate1904 ? 1462 * millisecondsPerDay : 0);
        if (!Number.isFinite(milliseconds)) throw new Refusal("damaged");

        return milliseconds / millisecondsPerDay;
    }

    const value = readIsoDate(text);
    if (typeof value === "number" || (kind !== "date" && kind !== "clock")) {
        return value;
    }

    const start = isDate1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    const serial = (value.getTime() - start) / millisecondsPerDay;

    return serial >= 0 && serial < (isDate1904 ? 1 : 61)
        ? readNumber(serial, kind, isDate1904)
        : value;
}

/**
 * An ISO 8601 date, with or without a time, read as UTC when it names no zone.
 * A time without a date is a fraction of a day, as a time format gives it.
 */
function readIsoDate(text: string): Date | number {
    const match =
        /^(?:(\d{4})-(\d\d)-(\d\d))?(?:(?:^|T)(\d\d):(\d\d)(?::(\d\d(?:\.\d+)?))?(Z|[+-]\d\d:\d\d)?)?$/.exec(
            text,
        );
    if (match === null) throw new Refusal("damaged");

    const [, year, month, day, hours = 0, minutes = 0, seconds = 0, zone] =
        match;
    if (Number(hours) > 23 || Number(minutes) > 59 || Number(seconds) >= 60) {
        throw new Refusal("damaged");
    }

    const time =
        Number(hours) * 3_600_000 +
        Number(minutes) * 60_000 +
        Math.round(Number(seconds) * 1000);
    if (year === undefined) return time / millisecondsPerDay;

    const date = new Date(0);
    date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
    // A day that the month does not have rolls over.
    if (
        date.getUTCDate() !== Number(day) ||
        date.getUTCMonth() !== Number(month) - 1
    ) {
        throw new Refusal("damaged");
    }

    return new Date(date.getTime() + time - readOffset(zone));
}

/** The milliseconds a zone such as `+05:30` is ahead of UTC. */
function readOffset(zone: string | undefined): number {
    if (zone === undefined || zone === "Z") return 0;
    const hours = Number(zone.slice(1, 3));
    const rest = Number(zone.slice(4));
    if (hours > 23 || rest > 59) throw new Refusal("damaged");
    const minutes = hours * 60 + rest;

    return (zone.startsWith("-") ? -minutes : minutes) * 60_000;
}

/** A stored number, as a date when its format shows one. */
function readNumber(
    serial: number,
    kind: NumberFormatKindType | undefined,
    isDate1904: boolean,
): number | Date {
    if (kind !== "date" && kind !== "clock") return serial;
    if (serial < 0 || (kind === "clock" && serial < 1)) return serial;

    const milliseconds = Math.round(serial * millisecondsPerDay);
    const days = milliseconds / millisecondsPerDay;
    let epoch = Date.UTC(1904, 0, 1);
    if (!isDate1904) {
        // Excel counts a 29 February 1900, which never was, as serial 60.
        if (days < 1 || (days >= 60 && days < 61)) return serial;
        epoch = Date.UTC(1899, 11, days < 60 ? 31 : 30);
    }

    const time = epoch + milliseconds;

    return time < Date.UTC(10_000, 0, 1) ? new Date(time) : serial;
}

/**
 * Puts a value at its position and fills the gap before it, once the cells the
 * gap takes are known to be allowed: a few bytes can name the last cell of a
 * sheet.
 */
function placeValue(
    rows: SpreadsheetValueType[][],
    { row, column }: { row: number; column: number },
    value: SpreadsheetValueType,
    context: ContextType,
): void {
    const growth =
        Math.max(row + 1 - rows.length, 0) +
        Math.max(column + 1 - (rows[row]?.length ?? 0), 0);
    if (growth > context.remainingCells) throw new Refusal("tooLarge");
    context.remainingCells -= growth;

    while (rows.length <= row) rows.push([]);
    const cells = rows[row] as SpreadsheetValueType[];
    while (cells.length < column) cells.push(null);
    cells[column] = value;
}
