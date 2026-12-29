import { extendWordSet } from "../utils/word-set.util.js";
import { hiddenElements } from "../constants/html-elements.constant.js";
import { parseHtml } from "../parse-html/parse-html.js";
import type {
    HtmlElementNodeType,
    HtmlNodeType,
} from "../parse-html/parse-html.type.js";
import { readHtmlText } from "../utils/html-text.util.js";
import type { HtmlTableType } from "./extract-html-tables.type.js";

/** The most cells all tables of one call hold, spans and filling included. */
const maximumCells = 1_000_000;

/** The most columns one cell spans, as in the HTML standard. */
const maximumColumnSpan = 1000;

/** A cell of a table inside a cell is not part of the outer text. */
const skippedInCells: ReadonlySet<string> = /* @__PURE__ */ extendWordSet(
    hiddenElements,
    "table",
);

/** The `td` and `th` elements of one row. */
type RowType = HtmlElementNodeType[];

/** The rows of one `thead`, `tbody` or `tfoot`, which a `rowspan` stays in. */
type SectionType = {
    name: string;
    rows: RowType[];
    /** Whether a cell that follows belongs to the last row. */
    isRowOpen: boolean;
    /** Whether its end is passed, so that a later row starts a new section. */
    isClosed: boolean;
};

/** A cell that also fills the rows below it. */
type SpanType = { column: number; text: string; rowsLeft: number };

/** A row of the grid, with holes where it has no cell. */
type GridRowType = { cells: string[]; section: string; isHeading: boolean };

/**
 * Returns each table of HTML as a grid of cell text.
 *
 * The tables are in document order, with a table inside a cell after the one
 * around it; its text is not part of the outer cell. The text of a cell is
 * what {@link stripHtml} gives for it. A cell with a `colspan` or `rowspan` is
 * repeated in every place it covers, so each row stands on its own.
 * A `colspan` above 1,000 counts as 1,000.
 * `rowspan="0"` runs to the end of its section, and no span leaves its
 * section. Short rows are filled with `""`, and empty rows are left out.
 * Rows of `thead` come first and those of `tfoot` last. As in a browser, cells
 * that are outside a `tr` make a row, such as the `th` cells of a `thead`
 * written without one.
 *
 * The header is the `thead`, or else a first row made only of `th`, and `[]`
 * otherwise. Several header rows are joined by column with a space, a repeated
 * text once. A table without a cell is left out, and so is one in a
 * `template` or `noscript`. The tables of one call hold at most 1,000,000
 * cells together; a table that would pass that is left out. Nothing throws.
 *
 * @example
 * extractHtmlTables("<table><tr><th>Item<th>Price<tr><td>Tea<td>2</table>") // [{ header: ["Item", "Price"], rows: [["Tea", "2"]] }]
 * extractHtmlTables("<table><tr><td rowspan=2>Ann<td>1<tr><td>2</table>") // [{ header: [], rows: [["Ann", "1"], ["Ann", "2"]] }]
 * @see {@link stripHtml} Returns the text of HTML.
 * @see {@link findHtmlElements} Finds other elements.
 */
export function extractHtmlTables(html: string): HtmlTableType[] {
    const elements: HtmlElementNodeType[] = [];
    collectTables(parseHtml(html), elements);

    const tables: HtmlTableType[] = [];
    let cellsLeft = maximumCells;
    for (const element of elements) {
        const sections: SectionType[] = [];
        let caption = "";
        for (const child of element.children) {
            if (child.type !== "element") continue;
            if (child.name === "caption") caption ||= readCell(child);
            else collectRows(child, "tbody", sections);
        }

        const grid = buildGrid(sections, cellsLeft) ?? [];
        const width = grid.reduce(
            (most, row) => Math.max(most, row.cells.length),
            0,
        );
        const count = grid.length * width;
        if (count === 0 || count > cellsLeft) continue;
        cellsLeft -= count;
        tables.push(writeTable(caption, grid, width));
    }

    return tables;
}

/** Gathers every table a reader sees, in document order. */
function collectTables(
    nodes: readonly HtmlNodeType[],
    tables: HtmlElementNodeType[],
): void {
    for (const node of nodes) {
        if (node.type !== "element" || hiddenElements.has(node.name)) continue;
        if (node.name === "table") tables.push(node);
        collectTables(node.children, tables);
    }
}

/** The text of one cell or caption. */
function readCell(element: HtmlElementNodeType): string {
    return readHtmlText(element.children, skippedInCells);
}

/**
 * Adds the rows and cells under an element to their sections, without those of
 * a table inside it. As in a browser, cells outside a `tr` make a row.
 */
function collectRows(
    element: HtmlElementNodeType,
    section: string,
    sections: SectionType[],
): void {
    const { name, children } = element;
    if (name === "table" || hiddenElements.has(name)) return;
    if (name === "td" || name === "th") {
        addCell(element, openSection(section, sections));
        return;
    }

    const isSection = name === "thead" || name === "tbody" || name === "tfoot";
    // Two sections of one kind side by side stay apart, so spans do not cross.
    if (isSection) sections.push(newSection(name));
    if (name === "tr") startRow(openSection(section, sections));
    for (const child of children) {
        if (child.type === "element") {
            collectRows(child, isSection ? name : section, sections);
        }
    }

    const last = sections.at(-1);
    if (last === undefined) return;
    if (isSection) last.isClosed = true;
    if (isSection || name === "tr") last.isRowOpen = false;
}

/** The last section when it has this name and is not closed, or else a new one. */
function openSection(name: string, sections: SectionType[]): SectionType {
    const last = sections.at(-1);
    if (last?.name === name && !last.isClosed) return last;

    const section = newSection(name);
    sections.push(section);

    return section;
}

/** Adds a cell to the open row, which it starts when there is none. */
function addCell(cell: HtmlElementNodeType, section: SectionType): void {
    if (!section.isRowOpen) startRow(section);
    section.rows.at(-1)!.push(cell);
}

/** A section without rows. */
function newSection(name: string): SectionType {
    return { name, rows: [], isRowOpen: false, isClosed: false };
}

/** Adds an empty row that takes the cells that follow. */
function startRow(section: SectionType): void {
    section.rows.push([]);
    section.isRowOpen = true;
}

/**
 * Lays the cells of every section out in columns, or gives `undefined` past
 * the limit.
 */
function buildGrid(
    sections: readonly SectionType[],
    cellLimit: number,
): GridRowType[] | undefined {
    const sorted = ["thead", "tbody", "tfoot"].flatMap((name) =>
        sections.filter((section) => section.name === name),
    );
    const grid: GridRowType[] = [];
    // The cells the spans ask for, known before the rows they cover are built.
    const claimed = { cells: 0 };
    for (const section of sorted) {
        let spans: SpanType[] = [];
        for (const [index, row] of section.rows.entries()) {
            const cells: string[] = [];
            for (const span of spans) {
                cells[span.column] = span.text;
                span.rowsLeft -= 1;
            }

            spans = spans.filter((span) => span.rowsLeft > 0);
            const isHeading = placeCells({
                row,
                cells,
                spans,
                rowsInSection: section.rows.length - index,
                claimed,
                cellLimit,
            });
            if (isHeading === undefined) return undefined;
            if (cells.length > 0) {
                grid.push({ cells, section: section.name, isHeading });
            }
        }
    }

    return grid;
}

/**
 * Puts the cells of one row into its free columns and says whether all of
 * them are `th`, or gives `undefined` when the cells claimed for the table
 * pass the limit.
 */
function placeCells({
    row,
    cells,
    spans,
    rowsInSection,
    claimed,
    cellLimit,
}: {
    row: RowType;
    cells: string[];
    spans: SpanType[];
    rowsInSection: number;
    claimed: { cells: number };
    cellLimit: number;
}): boolean | undefined {
    let column = 0;
    let isHeading = true;
    for (const cell of row) {
        isHeading &&= cell.name === "th";
        const text = readCell(cell);
        const columns = Math.min(
            readSpan(cell.attributes.colspan) || 1,
            maximumColumnSpan,
        );
        const rows = readSpan(cell.attributes.rowspan) ?? 1;
        const below = Math.min(rows || rowsInSection, rowsInSection) - 1;
        claimed.cells += columns * (below + 1);
        if (claimed.cells > cellLimit) return undefined;
        for (let index = 0; index < columns; index += 1) {
            while (cells[column] !== undefined) column += 1;
            cells[column] = text;
            if (below > 0) spans.push({ column, text, rowsLeft: below });
        }
    }

    return isHeading && row.length > 0;
}

/** The number a span attribute starts with, as a browser reads it. */
function readSpan(value: string | undefined): number | undefined {
    const digits = /^[\t\n\f\r ]*\+?(\d+)/.exec(value ?? "")?.[1];

    return digits === undefined ? undefined : Number(digits);
}

/** Splits the grid into header and rows, each of the full width. */
function writeTable(
    caption: string,
    grid: readonly GridRowType[],
    width: number,
): HtmlTableType {
    let headerRows = grid.filter((row) => row.section === "thead").length;
    if (headerRows === 0 && grid[0]!.isHeading) headerRows = 1;
    const fill = ({ cells }: GridRowType): string[] =>
        Array.from({ length: width }, (_, column) => cells[column] ?? "");
    const headings = grid.slice(0, headerRows).map(fill);
    const header =
        headerRows === 0
            ? []
            : Array.from({ length: width }, (_, column) =>
                  joinHeading(headings.map((row) => row[column]!)),
              );

    return {
        ...(caption === "" ? {} : { caption }),
        header,
        rows: grid.slice(headerRows).map(fill),
    };
}

/** The texts above one column, without the repeats a span makes. */
function joinHeading(texts: readonly string[]): string {
    return texts
        .filter((text, index) => text !== "" && text !== texts[index - 1])
        .join(" ");
}
