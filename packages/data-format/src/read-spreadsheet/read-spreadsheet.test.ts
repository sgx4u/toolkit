import { createZip } from "../create-zip/create-zip.js";
import type { CreateZipFileType } from "../create-zip/create-zip.type.js";
import { describe, expect, it } from "vitest";
import { createSpreadsheet } from "../create-spreadsheet/create-spreadsheet.js";
import { readSpreadsheet } from "./read-spreadsheet.js";
import type { ReadSpreadsheetResultType } from "./read-spreadsheet.type.js";

const officeType =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

function relationships(...links: [type: string, target: string][]): string {
    const items = links.map(
        ([type, target], index) =>
            `<Relationship Id="rId${index + 1}" Type="${officeType}/${type}" Target="${target}"/>`,
    );

    return `<Relationships>${items.join("")}</Relationships>`;
}

/** The parts of a small workbook, with any of them replaced or left out. */
async function makeFile(
    parts: Record<string, string | Uint8Array | undefined> = {},
): Promise<Uint8Array> {
    const all = {
        "_rels/.rels": relationships(["officeDocument", "/xl/workbook.xml"]),
        "xl/workbook.xml":
            '<workbook><sheets><sheet name="A" r:id="rId1"/></sheets></workbook>',
        "xl/_rels/workbook.xml.rels": relationships(
            ["worksheet", "worksheets/sheet1.xml"],
            ["sharedStrings", "sharedStrings.xml"],
            ["styles", "/xl/styles.xml"],
        ),
        "xl/sharedStrings.xml": "<sst><si><t>zero</t></si></sst>",
        "xl/styles.xml":
            '<styleSheet><numFmts><numFmt numFmtId="14" formatCode="0.0"/><numFmt numFmtId="164" formatCode="d mmm"/></numFmts><cellXfs><xf/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="15"/><xf numFmtId="20"/><xf numFmtId="46"/></cellXfs></styleSheet>',
        "xl/worksheets/sheet1.xml": sheet(""),
        ...parts,
    };
    const files: CreateZipFileType[] = [];
    for (const [path, content] of Object.entries(all)) {
        if (content !== undefined) files.push({ path, content });
    }

    return createZip({ files });
}

function sheet(rows: string): string {
    return `<worksheet><sheetData>${rows}</sheetData></worksheet>`;
}

async function read(
    parts: Record<string, string | Uint8Array | undefined>,
): Promise<ReadSpreadsheetResultType> {
    return readSpreadsheet({ bytes: await makeFile(parts) });
}

/** The rows of a sheet with these cells. */
async function readRows(rows: string, date1904 = false): Promise<unknown> {
    const result = await read({
        "xl/worksheets/sheet1.xml": sheet(rows),
        ...(date1904 && {
            "xl/workbook.xml":
                '<workbook><workbookPr date1904="1"/><sheets><sheet name="A" r:id="rId1"/></sheets></workbook>',
        }),
    });

    return result.isValid ? result.sheets[0]?.rows : result.reason;
}

/** The value of one numeric cell with a style. */
async function readSerial(
    serial: number,
    style = 2,
    date1904 = false,
): Promise<unknown> {
    const rows = (await readRows(
        `<row><c s="${style}"><v>${serial}</v></c></row>`,
        date1904,
    )) as unknown[][];

    return rows[0]?.[0];
}

describe("readSpreadsheet: t=d cells of a Strict file", () => {
    /** The values of `t="d"` cells with a style. */
    function readDates(
        style: number,
        texts: string[],
        date1904 = false,
    ): Promise<unknown> {
        const cells = texts.map(
            (text) => `<c s="${style}" t="d"><v>${text}</v></c>`,
        );

        return readRows(`<row>${cells.join("")}</row>`, date1904);
    }

    it("reads a length of time as days, and a plain number", async () => {
        const texts = [
            "PT36H0M0.000S",
            "PT720M0.000S",
            "PT86.400S",
            "PT0H1M26.400S",
            "100000",
        ];

        expect(await readDates(5, texts)).toEqual([
            [1.5, 0.5, 0.001, 0.001, 100_000],
        ]);
    });

    it("takes the 1904 days off a length of time", async () => {
        expect(await readDates(5, ["PT35124H0M0.000S"], true)).toEqual([[1.5]]);
    });

    it("reads the first days as their serial numbers are read", async () => {
        const texts = [
            "1899-12-30",
            "1899-12-31",
            "1900-02-27",
            "1900-02-28",
            "1900-03-01",
        ];

        expect(await readDates(2, texts)).toEqual([
            [
                0,
                new Date("1900-01-01"),
                new Date("1900-02-28"),
                60,
                new Date("1900-03-01"),
            ],
        ]);
        expect(await readDates(4, ["1899-12-30"])).toEqual([[0]]);
        expect(await readDates(4, ["1904-01-01"], true)).toEqual([[0]]);
    });

    it("keeps the date of a cell without a date format", async () => {
        expect(await readDates(0, ["1899-12-30"])).toEqual([
            [new Date("1899-12-30")],
        ]);
    });

    it.each(["PT", "PTS", "P1D", "PT1H2H", `PT${"9".repeat(400)}H`])(
        "refuses the length %#",
        async (text) => {
            expect(await readDates(5, [text])).toBe("damaged");
        },
    );
});

describe("readSpreadsheet: rows", () => {
    it("reads positions, gaps and missing references", async () => {
        const rows = await readRows(
            '<row r="2"><c r="B2"><v>1</v></c><c><v>2</v></c></row><row><c><v>3</v></c></row><row r="5"/>',
        );

        expect(rows).toEqual([[], [null, 1, 2], [3]]);
    });

    it("drops the empty cells at the end", async () => {
        expect(
            await readRows(
                '<row><c><v>1</v></c><c s="1"/><c t="s"><v></v></c></row><row><c s="2"/></row>',
            ),
        ).toEqual([[1]]);
    });

    it("reads cells in any order", async () => {
        expect(
            await readRows(
                '<row r="1"><c r="C1"><v>3</v></c><c r="A1"><v>1</v></c><c r="B1"><v>2</v></c></row>',
            ),
        ).toEqual([[1, 2, 3]]);
    });

    it("reads every type of value", async () => {
        expect(
            await readRows(
                '<row><c t="s"><v>0</v></c><c t="b"><v>1</v></c><c t="b"><v>false</v></c><c t="str"><f>A1</f><v> x </v></c><c t="inlineStr"><is><r><t>a</t></r><r><t>b</t></r></is></c><c t="d"><v>2026-03-01T05:30:00.5+05:30</v></c><c s="5"><v>1.5</v></c><c><v>5E-1</v></c></row>',
            ),
        ).toEqual([
            [
                "zero",
                true,
                false,
                " x ",
                "ab",
                new Date("2026-03-01T00:00:00.500Z"),
                1.5,
                0.5,
            ],
        ]);
    });

    it("marks a formula without a stored result", async () => {
        const result = await read({
            "xl/worksheets/sheet1.xml": sheet(
                '<row><c><v>1</v></c><c><f>A1*2</f><v></v></c><c t="str"><f>""</f><v></v></c></row>',
            ),
        });

        expect(result).toMatchObject({
            sheets: [{ rows: [[1, null, ""]], hasUncalculatedCells: true }],
        });
    });

    it("reads prefixed names", async () => {
        const result = await read({
            "xl/worksheets/sheet1.xml":
                '<x:worksheet><x:sheetData><x:row><x:c t="inlineStr"><x:is><x:t>p</x:t></x:is></x:c></x:row></x:sheetData></x:worksheet>',
            "xl/sharedStrings.xml": "<x:sst/>",
        });

        expect(result).toMatchObject({ sheets: [{ rows: [["p"]] }] });
    });

    it("reads a part written in UTF-16", async () => {
        const text = sheet('<row><c t="str"><v>é</v></c></row>');
        for (const isLittle of [true, false]) {
            const bytes = new Uint8Array(2 + text.length * 2);
            const view = new DataView(bytes.buffer);
            view.setUint16(0, 0xfeff, isLittle);
            for (let index = 0; index < text.length; index += 1) {
                view.setUint16(2 + index * 2, text.charCodeAt(index), isLittle);
            }

            const result = await read({ "xl/worksheets/sheet1.xml": bytes });

            expect(result).toMatchObject({ sheets: [{ rows: [["é"]] }] });
        }
    });

    it("reads long parts whole, past CDATA and comments at a cut", async () => {
        const filler = "x".repeat(300_000);
        const rows = [
            `<row><c t="inlineStr"><is><t><![CDATA[${filler}<row>]]></t></is></c></row>`,
            `<!--${filler}<row>--><row><c><v>2</v></c></row>`,
            ...Array.from(
                { length: 20_000 },
                () => "<row><c><v>3</v></c></row>",
            ),
        ].join("");

        const result = (await readRows(rows)) as unknown[][];

        expect(result).toHaveLength(20_002);
        expect(result[0]).toEqual([`${filler}<row>`]);
        expect(result.at(-1)).toEqual([3]);
    });
});

describe("readSpreadsheet: dates", () => {
    it.each([
        [1, "1900-01-01"],
        [59, "1900-02-28"],
        [61, "1900-03-01"],
        [46_082, "2026-03-01"],
        [2_958_465, "9999-12-31"],
    ])("reads serial %d as %s", async (serial, date) => {
        expect(await readSerial(serial)).toEqual(new Date(`${date}T00:00:00Z`));
    });

    it.each([0, 0.5, -1, 60, 60.5, 2_958_466, 1e300])(
        "keeps serial %d a number",
        async (serial) => {
            expect(await readSerial(serial)).toBe(serial);
        },
    );

    it("counts from 1904 when the workbook says so", async () => {
        expect(await readSerial(0, 2, true)).toEqual(
            new Date("1904-01-01T00:00:00Z"),
        );
    });

    it("keeps a time of day a fraction, and reads a clock from day 1", async () => {
        expect(await readSerial(0.25, 4)).toBe(0.25);
        expect(await readSerial(2.25, 4)).toEqual(
            new Date("1900-01-02T06:00:00Z"),
        );
    });

    it("takes the format of the file over a built-in one", async () => {
        expect(await readSerial(46_082, 1)).toBe(46_082);
        expect(await readSerial(46_082, 3)).toBeInstanceOf(Date);
        expect(await readSerial(46_082, 99)).toBe(46_082);
    });

    it.each([
        [71, new Date("2026-03-01T18:00:00Z")],
        [76, new Date("2026-03-01T18:00:00Z")],
        [81, new Date("2026-03-01T18:00:00Z")],
        [70, 46_082.75],
        [79, 46_082.75],
    ])("reads the Thai built-in format %i", async (id, value) => {
        const rows = await read({
            "xl/styles.xml": `<styleSheet><cellXfs><xf numFmtId="${id}"/></cellXfs></styleSheet>`,
            "xl/worksheets/sheet1.xml": sheet(
                '<row><c s="0"><v>46082.75</v></c></row>',
            ),
        });

        expect(rows).toMatchObject({ sheets: [{ rows: [[value]] }] });
    });
});

describe("readSpreadsheet: sheets", () => {
    const workbook =
        '<workbook><sheets><sheet name="A" r:id="rId1"/><sheet name="Chart" r:id="rId2"/><sheet name="B" state="veryHidden" r:id="rId3"/></sheets></workbook>';
    const links = relationships(
        ["worksheet", "worksheets/sheet1.xml"],
        ["chartsheet", "chartsheets/sheet1.xml"],
        ["worksheet", "./worksheets/../worksheets/sheet2.xml"],
    );

    it("leaves chart sheets out and unpacks only what the filter asks for", async () => {
        const bytes = await makeFile({
            "xl/workbook.xml": workbook,
            "xl/_rels/workbook.xml.rels": links,
            "xl/worksheets/sheet2.xml": sheet("<row><c><v>2</v></c></row>"),
            // Broken, but not asked for.
            "xl/worksheets/sheet1.xml": "<broken",
        });
        const asked: [string, number][] = [];

        const result = await readSpreadsheet({
            bytes,
            filter: (name, index) => {
                asked.push([name, index]);

                return name === "B";
            },
        });

        expect(asked).toEqual([
            ["A", 0],
            ["B", 1],
        ]);
        expect(result).toEqual({
            isValid: true,
            sheets: [
                {
                    name: "B",
                    isHidden: true,
                    rows: [[2]],
                    hasUncalculatedCells: false,
                },
            ],
        });
        await expect(
            readSpreadsheet({ bytes, filter: () => false }),
        ).resolves.toEqual({ isValid: true, sheets: [] });
    });
});

describe("readSpreadsheet: markup around the rows", () => {
    const row = "<row><c><v>1</v></c></row>";
    const data = `<sheetData>${row}</sheetData>`;

    it.each([
        `<!-- <a(:sheetData> </a(:sheetData> -->${data}`,
        `<!-- <sheetData/> -->${data}`,
        `<!-- <sheetData> -->${data}`,
        `${data}<!-- </sheetData> -->`,
        `<?note <sheetData/> ?>${data}`,
        `<sheetData><!-- </sheetData> -->${row}</sheetData>`,
    ])("reads the rows of %s", async (body) => {
        const result = await read({
            "xl/worksheets/sheet1.xml": `<worksheet>${body}</worksheet>`,
        });

        expect(result).toMatchObject({
            isValid: true,
            sheets: [{ rows: [[1]] }],
        });
    });
});

describe("readSpreadsheet: refusals", () => {
    const cell = (cells: string): Record<string, string> => ({
        "xl/worksheets/sheet1.xml": sheet(`<row>${cells}</row>`),
    });

    it.each<[string, Record<string, string | Uint8Array | undefined>]>([
        ["a missing worksheet", { "xl/worksheets/sheet1.xml": undefined }],
        ["a missing workbook", { "xl/workbook.xml": undefined }],
        ["no relationships", { "xl/_rels/workbook.xml.rels": undefined }],
        ["missing shared strings", { "xl/sharedStrings.xml": undefined }],
        ["broken XML", { "xl/styles.xml": "<styleSheet>" }],
        [
            "bytes that are not UTF-8",
            { "xl/styles.xml": new Uint8Array([200]) },
        ],
        [
            "a cut off sheet",
            { "xl/worksheets/sheet1.xml": "<worksheet><sheetData><row>" },
        ],
        ["no sheetData", { "xl/worksheets/sheet1.xml": "<worksheet/>" }],
        ["another root", { "xl/worksheets/sheet1.xml": "<a><sheetData/></a>" }],
        ["broken rows", cell("<c>")],
        [
            "a declared entity",
            {
                "xl/worksheets/sheet1.xml":
                    '<!DOCTYPE worksheet [<!ENTITY a "b">]><worksheet><sheetData><row><c t="str"><v>&a;</v></c></row></sheetData></worksheet>',
            },
        ],
        ["a shared string index out of range", cell('<c t="s"><v>1</v></c>')],
        ["a column past XFD", cell('<c r="XFE1"><v>1</v></c>')],
        ["a row past 1048576", cell('<c r="A1048577"><v>1</v></c>')],
        [
            "a row number 0",
            { "xl/worksheets/sheet1.xml": sheet('<row r="0"/>') },
        ],
        ["a bad reference", cell('<c r="1A"><v>1</v></c>')],
        ["a bad number", cell("<c><v>one</v></c>")],
        ["a bad boolean", cell('<c t="b"><v>2</v></c>')],
        ["a bad date", cell('<c t="d"><v>2026-02-30</v></c>')],
        ["a bad date text", cell('<c t="d"><v>soon</v></c>')],
        ...[
            "2026-00-15",
            "2026-03-01T25:00:00",
            "2026-03-01T10:99:00",
            "2026-03-01T10:00:99",
            "2026-03-01T10:00:00+99:99",
            "99:99",
        ].map((text): [string, Record<string, string>] => [
            `the date ${text}`,
            cell(`<c t="d"><v>${text}</v></c>`),
        ]),
        ["a number in base 16", cell("<c><v>0x10</v></c>")],
        [
            "a prefix that no name may hold",
            {
                "xl/worksheets/sheet1.xml":
                    "<worksheet><a(:sheetData></a(:sheetData></worksheet>",
            },
        ],
        ["an unknown type", cell('<c t="q"><v>1</v></c>')],
        ["no sheets", { "xl/workbook.xml": "<workbook/>" }],
        [
            "a sheet without a relationship",
            {
                "xl/workbook.xml":
                    '<workbook><sheets><sheet name="A" r:id="rId9"/></sheets></workbook>',
            },
        ],
        [
            "two sheets on one part",
            {
                "xl/workbook.xml":
                    '<workbook><sheets><sheet name="A" r:id="rId1"/><sheet name="B" r:id="rId1"/></sheets></workbook>',
            },
        ],
        [
            "a target above the root",
            {
                "xl/_rels/workbook.xml.rels": relationships([
                    "worksheet",
                    "../../a.xml",
                ]),
            },
        ],
        ["two parts that differ in case", { "XL/styles.xml": "<styleSheet/>" }],
        [
            "a relationship without a target",
            {
                "xl/_rels/workbook.xml.rels":
                    '<Relationships><Relationship Id="rId1"/></Relationships>',
            },
        ],
    ])("calls %s damaged", async (_name, parts) => {
        expect(await read(parts)).toEqual({
            isValid: false,
            reason: "damaged",
        });
    });

    it.each<[string, Record<string, string | undefined>]>([
        ["a ZIP without relationships", { "_rels/.rels": undefined }],
        ["a ZIP without a workbook", { "_rels/.rels": relationships() }],
        ["another office document", { "xl/workbook.xml": "<document/>" }],
        [
            "a binary workbook",
            {
                "_rels/.rels": relationships([
                    "officeDocument",
                    "xl/workbook.bin",
                ]),
            },
        ],
    ])("calls %s unsupported", async (_name, parts) => {
        expect(await read(parts)).toEqual({
            isValid: false,
            reason: "unsupported",
        });
    });

    it.each<[string, number[]]>([
        ["nothing", []],
        ["text", [97, 44, 98]],
        ["an old .xls file", [0xd0, 0xcf, 0x11, 0xe0, 0x45, 0, 0]],
    ])("calls %s unsupported", async (_name, bytes) => {
        expect(await readSpreadsheet({ bytes: new Uint8Array(bytes) })).toEqual(
            { isValid: false, reason: "unsupported" },
        );
    });

    it("calls a cut off archive damaged", async () => {
        const bytes = await makeFile();

        expect(
            await readSpreadsheet({ bytes: bytes.subarray(0, 100) }),
        ).toEqual({ isValid: false, reason: "damaged" });
    });

    it.each([10, 200, 700])(
        "stops at %d unpacked bytes",
        async (maximumSize) => {
            const bytes = await makeFile();

            expect(await readSpreadsheet({ bytes, maximumSize })).toEqual({
                isValid: false,
                reason: "tooLarge",
            });
        },
    );

    it("counts each row and each position up to its last value", async () => {
        const bytes = await createSpreadsheet({
            sheets: [
                { name: "A", rows: [[null, 1], [], [1]] },
                { name: "B", rows: [[1]] },
            ],
        });
        // 3 rows and 3 positions, then 1 row and 1 position.
        await expect(
            readSpreadsheet({ bytes, maximumCells: 8 }),
        ).resolves.toMatchObject({ isValid: true });
        await expect(
            readSpreadsheet({ bytes, maximumCells: 7 }),
        ).resolves.toEqual({ isValid: false, reason: "tooLarge" });
    });

    it("parses at most 20 MB in one piece", async () => {
        const result = await read({
            "xl/styles.xml": `<styleSheet>${" ".repeat(20_000_001)}</styleSheet>`,
        });

        expect(result).toEqual({ isValid: false, reason: "tooLarge" });
    });

    it.each([
        [{ maximumSize: 0 }],
        [{ maximumSize: 500_000_001 }],
        [{ maximumSize: 1.5 }],
        [{ maximumCells: 0 }],
        [{ maximumCells: Number.NaN }],
    ])("throws for %o", async (limits) => {
        await expect(
            readSpreadsheet({ bytes: new Uint8Array(), ...limits }),
        ).rejects.toThrow(RangeError);
    });

    it("passes on what the filter throws", async () => {
        await expect(
            readSpreadsheet({
                bytes: await makeFile(),
                filter: () => {
                    throw new Error("stop");
                },
            }),
        ).rejects.toThrow("stop");
    });
});
