import { readZip } from "../read-zip/read-zip.js";
import { describe, expect, it } from "vitest";
import { readSpreadsheet } from "../read-spreadsheet/read-spreadsheet.js";
import type { SpreadsheetSheetType } from "../read-spreadsheet/read-spreadsheet.type.js";
import { createSpreadsheet } from "./create-spreadsheet.js";
import type { CreateSpreadsheetSheetType } from "./create-spreadsheet.type.js";

async function roundTrip(
    ...sheets: CreateSpreadsheetSheetType[]
): Promise<SpreadsheetSheetType[]> {
    const result = await readSpreadsheet({
        bytes: await createSpreadsheet({ sheets }),
    });
    if (!result.isValid) throw new Error(result.reason);

    return result.sheets;
}

async function readPart(
    sheets: CreateSpreadsheetSheetType[],
    path: string,
): Promise<string> {
    const result = await readZip({
        bytes: await createSpreadsheet({ sheets }),
        maximumSize: 10_000_000,
        maximumFiles: 100,
    });
    const file = result.isValid
        ? result.files.find((item) => item.path === path)
        : undefined;

    return new TextDecoder().decode(file?.content);
}

const sheetPath = "xl/worksheets/sheet1.xml";

describe("createSpreadsheet", () => {
    it("writes every type of value on several sheets", async () => {
        const rows = [
            ["text", 12.5, -3, true, false, new Date("2026-03-01T00:00:00Z")],
            [null, "", new Date("2026-03-01T13:14:15.123Z"), 1e21, 5e-7],
            ["👨‍👩‍👧 é", " outer ", "line\nbreak\ttab", "a\r\nb", "<&>\"'"],
        ];

        const sheets = await roundTrip(
            { name: "One", rows },
            { name: "Two & <three>", rows: [["text"]] },
        );

        expect(sheets.map(({ name, rows }) => ({ name, rows }))).toEqual([
            { name: "One", rows },
            { name: "Two & <three>", rows: [["text"]] },
        ]);
    });

    it.each([
        "1900-01-01",
        "1900-02-28T12:00:00",
        "1900-03-01",
        "2026-03-01T23:59:59.999",
        "9999-12-31T23:59:59.999",
    ])("keeps the clock reading of %s", async (text) => {
        const date = new Date(`${text}Z`);

        const [sheet] = await roundTrip({ name: "A", rows: [[date]] });

        expect(sheet?.rows).toEqual([[date]]);
    });

    it.each([
        "_x000D_",
        "_x005F_x000D_",
        "_x0041\r",
        "_x0041_x0042_",
        "a_x0041\u0000b",
        "\u0001\u000B\uFFFE",
    ])("keeps the text %j", async (text) => {
        const [sheet] = await roundTrip({ name: "A", rows: [[text]] });

        expect(sheet?.rows).toEqual([[text]]);
    });

    it("replaces a lone surrogate", async () => {
        const [sheet] = await roundTrip({ name: "A", rows: [["a\uD800"]] });

        expect(sheet?.rows).toEqual([["a\uFFFD"]]);
    });

    it("writes formula-like text as text and marks it", async () => {
        const rows = [["=cmd|' /C calc'!A0", "+1", "-1", "@a", "a="]];
        const sheets = [{ name: "A", rows }];

        expect((await roundTrip(...sheets))[0]?.rows).toEqual(rows);
        const xml = await readPart(sheets, sheetPath);
        expect(xml).not.toContain("<f");
        expect(xml.match(/ s="1"/g)).toHaveLength(4);
        expect(await readPart(sheets, "xl/styles.xml")).toContain(
            'quotePrefix="1"',
        );
    });

    it("writes records under their headers", async () => {
        const [sheet] = await roundTrip({
            name: "Sales",
            records: [{ item: "=1+1", total: 12.5 }],
            columns: [
                { key: "item", header: "Item" },
                { key: "total", header: "Total", numberFormat: "#,##0.00" },
            ],
        });

        expect(sheet?.rows).toEqual([
            ["Item", "Total"],
            ["=1+1", 12.5],
        ]);
    });

    it.each<[Record<string, number>[], string[]]>([
        [
            [{ a: 1 }, { 2024: 2 }],
            ["a", "2024"],
        ],
        [
            [{ 2025: 1 }, { 2024: 2 }],
            ["2025", "2024"],
        ],
        [[{ b: 1, 2025: 2, 2024: 3 }], ["2024", "2025", "b"]],
    ])("orders the keys of %j record by record", async (records, header) => {
        const [sheet] = await roundTrip({ name: "A", records });

        expect(sheet?.rows[0]).toEqual(header);
    });

    it("takes the keys of all records when no column is given", async () => {
        const [sheet] = await roundTrip({
            name: "A",
            records: [
                { b: 1 },
                Object.fromEntries([["__proto__", 2]]),
                { a: 3 },
            ],
        });

        expect(sheet?.rows).toEqual([
            ["b", "__proto__", "a"],
            [1],
            [null, 2],
            [null, null, 3],
        ]);
    });

    it("reads own keys only and uses the key as the header", async () => {
        const [sheet] = await roundTrip({
            name: "A",
            records: [{}],
            columns: [{ key: "toString" }],
        });

        expect(sheet?.rows).toEqual([["toString"]]);
    });

    it("writes a header for rows only when a column has one", async () => {
        const sheets = await roundTrip(
            { name: "A", rows: [[1, 2]], columns: [{}, { header: "Two" }] },
            { name: "B", rows: [[1]], columns: [{ width: 20 }] },
            { name: "C", records: [] },
            { name: "D", records: [], columns: [{ key: "a" }] },
        );

        expect(sheets.map(({ rows }) => rows)).toEqual([
            [
                [null, "Two"],
                [1, 2],
            ],
            [[1]],
            [],
            [["a"]],
        ]);
    });

    it("applies a number format to numbers, and to dates only if it is one for dates", async () => {
        const date = new Date("2026-03-01T00:00:00Z");
        const styles = await readPart(
            [
                {
                    name: "A",
                    rows: [[date, date, date, 2, "3"]],
                    columns: [
                        { numberFormat: "dd/mm/yy" },
                        { numberFormat: "0.00" },
                        {},
                        { numberFormat: "General" },
                        { numberFormat: '0 "a&b"' },
                    ],
                },
            ],
            "xl/styles.xml",
        );

        expect(styles).toContain('formatCode="dd/mm/yy"');
        expect(styles).toContain('formatCode="yyyy-mm-dd"');
        expect(styles).not.toContain('formatCode="0.00"');
        expect(styles).not.toContain("General");
    });

    it.each(["aaa", "aaaa", "bbbb", "e", "e-mm-dd", "ggg"])(
        "keeps the date format %j, which reads back as a date",
        async (numberFormat) => {
            const date = new Date("2026-03-01T12:00:00Z");
            const sheet = {
                name: "A",
                rows: [[date]],
                columns: [{ numberFormat }],
            };

            expect(await readPart([sheet], "xl/styles.xml")).toContain(
                `formatCode="${numberFormat}"`,
            );
            expect((await roundTrip(sheet))[0]?.rows).toEqual([[date]]);
        },
    );

    it("fits a number without a format to the 11 characters Excel shows", async () => {
        const xml = await readPart(
            [{ name: "A", rows: [[0.1 + 0.2, -1 / 3]] }],
            sheetPath,
        );

        expect(xml).toContain('<col min="1" max="1" width="13"');
        expect(xml).toContain('<col min="2" max="2" width="14"');
    });

    it("styles and freezes the header", async () => {
        const sheets = [
            {
                name: "A",
                headerStyle: {
                    isBold: false,
                    textColor: "#aabbcc",
                    backgroundColor: "#112233",
                    isFrozen: true,
                },
                records: [{ a: 1 }],
            },
        ];

        const styles = await readPart(sheets, "xl/styles.xml");

        expect(styles).toContain('<color rgb="FFAABBCC"/>');
        expect(styles).toContain('<fgColor rgb="FF112233"/>');
        expect(await readPart(sheets, sheetPath)).toContain('state="frozen"');
    });

    it("makes the header bold unless told otherwise", async () => {
        const styles = await readPart(
            [{ name: "A", records: [{ a: 1 }] }],
            "xl/styles.xml",
        );

        expect(styles).toContain("<b/>");
    });

    it("fits widths to what the cells show, from 8 to 60", async () => {
        const xml = await readPart(
            [
                {
                    name: "A",
                    rows: [
                        [
                            "a",
                            "x".repeat(20),
                            "y".repeat(100),
                            -1_234_567.5,
                            new Date("2026-03-01T10:00:00Z"),
                            "z",
                        ],
                    ],
                    columns: [
                        {},
                        {},
                        {},
                        { numberFormat: "$#,##0.00" },
                        {},
                        { width: 3.5 },
                    ],
                },
            ],
            sheetPath,
        );

        expect(
            [...xml.matchAll(/width="([\d.]+)"/g)].map((match) => match[1]),
        ).toEqual(["8", "22", "60", "16", "21", "3.5"]);
    });

    it("gives equal bytes for equal input and changes nothing", async () => {
        const sheets = [
            Object.freeze({
                name: "A",
                records: Object.freeze([Object.freeze({ a: 1 })]),
            }),
        ];

        expect(await createSpreadsheet({ sheets })).toEqual(
            await createSpreadsheet({ sheets }),
        );
    });

    it.each<[string, CreateSpreadsheetSheetType[], string]>([
        ["no sheets", [], "sheets must be at least one sheet"],
        ["an empty name", [{ name: "", rows: [] }], "1 to 31 characters"],
        ["a long name", [{ name: "a".repeat(32), rows: [] }], "1 to 31"],
        [
            "a slash",
            [{ name: "Q1/Q2", rows: [] }],
            "name must be free of / \\ ? * : [ ], received Q1/Q2",
        ],
        ["a line break", [{ name: "a\nb", rows: [] }], "control characters"],
        ["a quote at an end", [{ name: "a'", rows: [] }], "free of '"],
        ["History", [{ name: "history", rows: [] }], "History"],
        ["History", [{ name: "His\u00ADtory", rows: [] }], "History"],
        [
            "a repeated name",
            [
                { name: "a", rows: [] },
                { name: "A", rows: [] },
            ],
            "used by one sheet",
        ],
        ...[
            ["ß", "SS"],
            ["σ", "ς"],
            ["\u00E9", "e\u0301"],
            ["æ", "AE"],
            ["Œ", "oe"],
            ["þ", "th"],
            ["ǅ", "dž"],
            ["ǉ", "lj"],
            ["ǌ", "nj"],
            ["ǳ", "dz"],
            ["ĳ", "IJ"],
            ["ȸ", "db"],
            ["ȹ", "qp"],
            ["ẞ", "ss"],
        ].map(
            ([a = "", b = ""]): [
                string,
                CreateSpreadsheetSheetType[],
                string,
            ] => [
                `the names ${a} and ${b}`,
                [
                    { name: a, rows: [] },
                    { name: b, rows: [] },
                ],
                "used by one sheet",
            ],
        ),
        ...["\u00AD", "\u200D", "\uFE0F", "\uFEFF"].map(
            (hidden): [string, CreateSpreadsheetSheetType[], string] => [
                `names that differ by ${JSON.stringify(hidden)}`,
                [
                    { name: "ab", rows: [] },
                    { name: `a${hidden}b`, rows: [] },
                ],
                "used by one sheet",
            ],
        ),
        [
            "NaN",
            [{ name: "S", rows: [[1, Number.NaN]] }],
            "S!B1 must be a finite number, received NaN",
        ],
        [
            "an invalid date",
            [{ name: "S", rows: [[new Date("x")]] }],
            "S!A1 must be a date",
        ],
        [
            "a date before 1900",
            [{ name: "S", rows: [[new Date("1899-12-31T23:59:59Z")]] }],
            "from 1900 to 9999",
        ],
        [
            "a date after 9999",
            [{ name: "S", rows: [[new Date("+010000-01-01T00:00:00Z")]] }],
            "from 1900 to 9999",
        ],
        [
            "a long text",
            [{ name: "S", rows: [["a".repeat(32_768)]] }],
            "at most 32767 characters, received 32768",
        ],
        [
            "too many columns",
            [{ name: "S", rows: [new Array<null>(16_385)] }],
            "at most 16384",
        ],
        [
            "a zero width",
            [{ name: "S", rows: [], columns: [{ width: 0 }] }],
            "width must be",
        ],
        [
            "a wide width",
            [{ name: "S", rows: [], columns: [{ width: 256 }] }],
            "width must be",
        ],
        [
            "a bad colour",
            [{ name: "S", rows: [], headerStyle: { textColor: "red" } }],
            "textColor must be a colour",
        ],
        ...[
            "",
            "0".repeat(256),
            "0;0;0;0;0",
            "0;0;0;0",
            '0"',
            "[h",
            "0\u0000",
            "#,##0.00 INR",
            "0 kg",
            "0 aaa",
            "#,##0 AAA",
            "0aaaa",
            "0.00e+00",
            "USD #,##0",
            "0 m²",
            "[foo]0",
            "[[h]]0",
            "0\\",
            "0_",
            "0*",
            "E+",
            "0:0",
            "0 /",
            "@;0",
            "/yyyy",
            "[h] 0",
            "[h]:mm AM/PM",
            "General yyyy 0",
            "0 año",
            "0 té",
            "#,##0 piñata",
            "0 é",
            "0 Ñ",
            "[$-409]0 año",
            "0 x",
            "0°C",
            "0年",
            "yyyy-mm-ddThh:mm:ss",
            "hh:mm Z",
            "0 aa",
            "0 E",
            "0 B",
            "0]",
            "0|",
            "0 ½",
            "0\u00A0",
            "[<1]0;[<2]0;[<3]0",
            "[Red][Blue]0",
            "0.0/5",
            "0.0 ?/?",
            "00.000.000/0000-00",
            "#/##1",
            "0/#10",
            "0/100000",
            "0/000001",
            "#,##0/0",
            "0,0/0",
            "?,0/0",
            "?,?/?",
            "?,0/?",
            "?,0/0288",
            "82,0/0",
            "0,,0/0",
            '0,0"x"/0',
            "0,0,/0",
            "0/0,0",
            '?/"x"8,8',
            "?/,00,8",
            "0E+0E+0",
            "0E+0 ?/?",
            "[<1]@",
            "dd.?",
            "[mm].#",
            "h #",
            "mm:ss.#",
            "ss [s]",
            "[s]ss",
            ";;;.",
            ";;;%",
            ";;;%%",
            "0;-0;0;.",
            "sm[mm]",
            "ms[mm]",
            "m:s[mm]",
            "s:m[mm]",
            "s d m [mm]",
            'ss."x"0',
            "mmm .*x0",
        ].map(
            (numberFormat): [string, CreateSpreadsheetSheetType[], string] => [
                `the format ${JSON.stringify(numberFormat.slice(0, 12))}`,
                [{ name: "S", rows: [], columns: [{ numberFormat }] }],
                "numberFormat must be",
            ],
        ),
    ])("throws for %s", async (_case, sheets, message) => {
        const promise = createSpreadsheet({ sheets });

        await expect(promise).rejects.toThrow(RangeError);
        await expect(promise).rejects.toThrow(message);
    });

    it.each([
        "h \\h",
        '0" año"',
        "0\\é",
        "0\\°\\C",
        'yyyy-mm-dd"T"hh:mm:ss',
        "#,##0 €;-£#,##0;¥0",
        "0 $-+():!^&'~{}<>=",
        "$#,##0",
        "€ #,##0",
        'yyyy"年"m"月"d"日"',
        '0" kg"',
        "#,##0.00 [$INR]",
        "[<100]0;[>200]0.0;0",
        "[$-F800]dddd\\,\\ mmmm\\ dd\\,\\ yyyy",
        '_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)',
        "0.00E+00",
        "# ?/8",
        "[h]:mm:ss.000",
        "d [h]:mm",
        "h:mm A/P",
        '[Red]General" items";-General',
        "0/10",
        "0/65536",
        "#,##0 ?/?",
        "0,/0",
        ",0/0",
        "0, 0/0",
        "0/,0",
        '0,"x"0/0',
        "0,%0/0",
        "# ??/??",
        "# ?/16",
        "# ?/100",
        "mm:ss.0",
        "[mm]:ss",
        "[s].00",
        ';;;"."',
        ";;;\\.",
        "s[mm]m",
        "m[mm]s",
        "m d s [mm]",
        "s mmm [mm]",
        "s m [h]",
        "ss.[Red]0",
        'ss.0"x"',
        '# "a"/"b" 8',
    ])("takes the number format %j", async (numberFormat) => {
        const [sheet] = await roundTrip({
            name: "A",
            rows: [["a"]],
            columns: [{ numberFormat }],
        });

        expect(sheet?.rows).toEqual([["a"]]);
    });

    it.each<[string, number, string]>([
        ["h:mm:ss AM/PM", 0.5, "13"],
        ["[h]:mm:ss", 45, "12"],
        ['[h] "hours"', 1.5, "10"],
        ["yyyy-mm-dd", 46_082, "12"],
        ["#,##0.00 [$INR]", 12_345_678.5, "19"],
        ['yyyy"年"m"月"d"日"', 46_357, "16"],
        ["# ??/??", 12_345.5, "13"],
        ["dddd", 46_288, "12"],
        ["000000000000", 42, "14"],
        ["0000-0000-0000-0000", 42, "21"],
        ['"INV-"0000000', 7, "13"],
        ["00000000.00", 1.5, "13"],
        ["$0000000000", 1, "13"],
        ["000,000,000", 42, "13"],
        ['#,##0;"(minus) "#,##0 "owed"', -5, "16"],
        ['#,##0;-#,##0;"nothing to report here"', 0, "24"],
        ['General;"below zero by "General', -5, "17"],
        ["000000000000;@", -5, "15"],
        ["e-mm-dd", 46_082, "12"],
    ])(
        "fits the width of %j to what it shows",
        async (format, value, width) => {
            const xml = await readPart(
                [
                    {
                        name: "A",
                        rows: [[value]],
                        columns: [{ numberFormat: format }],
                    },
                ],
                sheetPath,
            );

            expect(xml).toContain(`width="${width}"`);
        },
    );

    it("takes names that differ by a zero width space", async () => {
        const sheets = await roundTrip(
            { name: "ab", rows: [] },
            { name: "a\u200Bb", rows: [] },
        );

        expect(sheets.map(({ name }) => name)).toEqual(["ab", "a\u200Bb"]);
    });

    it("fits widths to the first 1,000 rows only", async () => {
        const rows = Array.from({ length: 1001 }, (_, index) => [
            "x".repeat(index === 999 ? 20 : 1),
            "x".repeat(index === 1000 ? 20 : 1),
        ]);

        const xml = await readPart([{ name: "A", rows }], sheetPath);

        expect(xml).toContain('<col min="1" max="1" width="22"');
        expect(xml).toContain('<col min="2" max="2" width="8"');
    });

    it("takes at most 200 different number formats", async () => {
        const write = (count: number): Promise<Uint8Array> => {
            const columns = Array.from({ length: count }, (_, index) => ({
                numberFormat: `0" ${index}"`,
            }));

            return createSpreadsheet({
                sheets: [{ name: "A", rows: [columns.map(() => 1)], columns }],
            });
        };

        await expect(write(200)).resolves.toBeInstanceOf(Uint8Array);
        await expect(write(201)).rejects.toThrow("at most 200 different");
    });

    it("keeps a sheet name that looks like an escape", async () => {
        const sheets = [{ name: "a_x0041_", rows: [] }];

        expect((await roundTrip(...sheets))[0]?.name).toBe("a_x0041_");
        expect(await readPart(sheets, "xl/workbook.xml")).toContain(
            'name="a_x005F_x0041_"',
        );
    });

    it("throws for a header row past the last row of a sheet", async () => {
        const rows = new Array<never[]>(1_048_576).fill([]);

        await expect(
            createSpreadsheet({
                sheets: [{ name: "S", rows, columns: [{ header: "a" }] }],
            }),
        ).rejects.toThrow("at most 1048576 with the header, received 1048577");
    });

    it("writes the last column", async () => {
        const row = [...new Array<null>(16_383), 1];

        const xml = await readPart([{ name: "A", rows: [row] }], sheetPath);

        expect(xml).toContain('<c r="XFD1">');
    });
});
