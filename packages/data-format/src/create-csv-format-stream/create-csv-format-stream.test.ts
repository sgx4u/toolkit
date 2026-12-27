import { describe, expect, it } from "vitest";
import { formatCsv } from "../format-csv/format-csv.js";
import type {
    CsvFieldValueType,
    CsvRecordType,
} from "../format-csv/format-csv.type.js";
import { createCsvFormatStream } from "./create-csv-format-stream.js";
import type { CreateCsvFormatStreamArgumentsType } from "./create-csv-format-stream.type.js";

/** The text the stream writes for `rows`. */
async function write(
    rows: (readonly CsvFieldValueType[] | CsvRecordType)[],
    options?: CreateCsvFormatStreamArgumentsType,
): Promise<string> {
    const stream = createCsvFormatStream(options);
    const writer = stream.writable.getWriter();
    const written = (async () => {
        for (const row of rows) await writer.write(row);
        await writer.close();
    })();
    let text = "";
    const reader = stream.readable.getReader();
    for (;;) {
        const step = await reader.read();
        if (step.done) break;
        text += step.value;
    }
    await written;

    return text;
}

describe("createCsvFormatStream", () => {
    it("writes rows of fields as formatCsv does", async () => {
        const rows = [["\uFEFFa", "x,y"], ["=1", null], []];
        const options = { guardFormulas: true, delimiter: ";" };

        expect(await write(rows, options)).toBe(
            formatCsv({ rows, ...options }),
        );
    });

    it("writes records under the first record's keys", async () => {
        expect(
            await write(
                [
                    { a: 1, b: 2 },
                    { b: 3, c: 4 },
                ],
                {
                    lineEnding: "\n",
                },
            ),
        ).toBe("a,b\n1,2\n,3\n");
    });

    it("takes columns, also with no input", async () => {
        expect(await write([{ a: 1 }], { columns: ["b", "a"] })).toBe(
            "b,a\r\n,1\r\n",
        );
        expect(await write([], { columns: ["\uFEFFa"] })).toBe('"\uFEFFa"\r\n');
        expect(await write([])).toBe("");
    });
});
