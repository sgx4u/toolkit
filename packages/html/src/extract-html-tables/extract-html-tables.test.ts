import { describe, expect, it } from "vitest";
import { extractHtmlTables } from "./extract-html-tables.js";

describe("extractHtmlTables", () => {
    it("reads a caption, a header and rows", () => {
        expect(
            extractHtmlTables(
                "<table>\n<caption> Prices </caption>\n<thead><tr><td>Item</td><td>Price</td></tr></thead>\n<tbody><tr><th>Chai &amp; <b>tea</b></th><td>₹&nbsp;20</td></tr></tbody>\n</table>",
            ),
        ).toStrictEqual([
            {
                caption: "Prices",
                header: ["Item", "Price"],
                rows: [["Chai & tea", "₹ 20"]],
            },
        ]);
    });

    it("has no header without thead or a row of th", () => {
        expect(
            extractHtmlTables("<table><tr><th>a<td>b<tr><td>c</table>"),
        ).toStrictEqual([
            {
                header: [],
                rows: [
                    ["a", "b"],
                    ["c", ""],
                ],
            },
        ]);
    });

    it("repeats spanned cells", () => {
        expect(
            extractHtmlTables(
                "<table><tr><td rowspan=2 colspan=2>a<td>b<tr><td>c<tr><td>d<td>e<td rowspan=9>f<tr><td>g</table>",
            )[0]!.rows,
        ).toEqual([
            ["a", "a", "b"],
            ["a", "a", "c"],
            ["d", "e", "f"],
            ["g", "", "f"],
        ]);
    });

    it("places a cell beside one from the row above", () => {
        expect(
            extractHtmlTables(
                "<table><tr><td>a<td rowspan=2>b<tr><td colspan=2>c</table>",
            )[0]!.rows,
        ).toEqual([
            ["a", "b", ""],
            ["c", "b", "c"],
        ]);
    });

    it("ends rowspan 0 with its section", () => {
        expect(
            extractHtmlTables(
                "<table><tbody><tr><td rowspan=0>a<td>1<tr><td>2</tbody><tbody><tr><td>b<td>3</table>",
            )[0]!.rows,
        ).toEqual([
            ["a", "1"],
            ["a", "2"],
            ["b", "3"],
        ]);
    });

    it("joins several header rows by column", () => {
        expect(
            extractHtmlTables(
                "<table><thead><tr><th rowspan=2>Name<th colspan=2>Sales<tr><th>2025<th>2026</thead><tr><td>a<td>1<td>2</table>",
            )[0]!.header,
        ).toEqual(["Name", "Sales 2025", "Sales 2026"]);
    });

    it.each([
        [
            "<table><thead><th>Item</th><th>Price</th></thead><tbody><tr><td>Tea</td><td>2</td></tr></tbody></table>",
            [{ header: ["Item", "Price"], rows: [["Tea", "2"]] }],
        ],
        [
            "<table><td>a</td><td>b</td></table>",
            [{ header: [], rows: [["a", "b"]] }],
        ],
        [
            "<table><tbody><td>a<td>b</table>",
            [{ header: [], rows: [["a", "b"]] }],
        ],
        [
            "<table><tr><th>A</th></tr><td>1</td></table>",
            [{ header: ["A"], rows: [["1"]] }],
        ],
        ["<table><th>A<tr><td>1</table>", [{ header: ["A"], rows: [["1"]] }]],
        [
            "<table><tbody><td>a</tbody><td>b</table>",
            [{ header: [], rows: [["a"], ["b"]] }],
        ],
    ])("makes a row of cells that are outside a tr in %j", (html, tables) => {
        expect(extractHtmlTables(html)).toStrictEqual(tables);
    });

    it("reads a cell that another element is around", () => {
        expect(
            extractHtmlTables(
                "<table><tr><form><td>a</td></form><td>b</td></tr></table>",
            )[0]!.rows,
        ).toEqual([["a", "b"]]);
    });

    it("orders thead first and tfoot last", () => {
        expect(
            extractHtmlTables(
                "<table><tfoot><tr><td>f</tfoot><tr><td>b</tr><thead><tr><td>h</table>",
            ),
        ).toEqual([{ header: ["h"], rows: [["b"], ["f"]] }]);
    });

    it("reads a nested table on its own", () => {
        expect(
            extractHtmlTables(
                "<table><tr><td>a<table><tr><td>in</table></td><td>b</table>",
            ),
        ).toEqual([
            { header: [], rows: [["a", "b"]] },
            { header: [], rows: [["in"]] },
        ]);
    });

    it.each([
        "",
        "plain",
        "<table></table>",
        "<table><caption>c</caption><tr></tr></table>",
        "<template><table><tr><td>a</table></template>",
    ])("gives nothing for %j", (html) => {
        expect(extractHtmlTables(html)).toEqual([]);
    });

    it("starts a new body for rows after a closed section", () => {
        const html =
            "<table><tbody><tr><td rowspan=2>a<td>b</tbody><tr><td>c</table>";
        expect(extractHtmlTables(html)[0]!.rows).toEqual([
            ["a", "b"],
            ["c", ""],
        ]);
    });

    it("reads odd spans as a browser does", () => {
        expect(
            extractHtmlTables(
                "<table><tr><td colspan=0>a<td colspan=x>b<td colspan=' 2px'>c<tr><td rowspan=-1>d<tr><td>e</table>",
            )[0]!.rows,
        ).toEqual([
            ["a", "b", "c", "c"],
            ["d", "", "", ""],
            ["e", "", "", ""],
        ]);
        expect(
            extractHtmlTables("<table><tr><td colspan=5000>a</table>")[0]!
                .rows[0],
        ).toHaveLength(1000);
    });

    it("leaves out a table past the cell limit", () => {
        const wide = `<table><tr><td colspan=1000>w${"<tr><td>".repeat(1000)}</table>`;
        const tall = `<table><tr><td colspan=1000 rowspan=0>w${"<tr><td>".repeat(1100)}</table>`;
        const small = "<table><tr><td>s</table>";

        expect(extractHtmlTables(wide + small)).toEqual([
            { header: [], rows: [["s"]] },
        ]);
        expect(extractHtmlTables(tall + small)).toHaveLength(1);
        expect(
            extractHtmlTables(
                `<table><tr>${"<td colspan=1000>".repeat(1001)}</table>${small}`,
            ),
        ).toHaveLength(1);
    });

    it("keeps tables that hold exactly the cell limit together", () => {
        const half = `<table><tr><td colspan=1000 rowspan=0>w${"<tr>".repeat(499)}</table>`;
        const tables = extractHtmlTables(half + half);

        expect(tables.map(({ rows }) => rows.length)).toEqual([500, 500]);
        expect(tables[1]!.rows[499]).toHaveLength(1000);
    });

    it("refuses tables whose spans pass the limit without building them", () => {
        const table = `<table><tr><td colspan=1000 rowspan=0>${"<tr>".repeat(1000)}</table>`;
        const started = performance.now();

        expect(extractHtmlTables(table.repeat(200))).toEqual([]);
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("reads a table whose caption has no end tag", () => {
        expect(
            extractHtmlTables(
                "<table><caption>Sales<tr><th>A<tr><td>1</table>",
            ),
        ).toEqual([{ caption: "Sales", header: ["A"], rows: [["1"]] }]);
    });
});
