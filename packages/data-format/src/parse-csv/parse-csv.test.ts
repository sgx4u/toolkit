import { describe, expect, expectTypeOf, it } from "vitest";
import { escapeCsv } from "../escape-csv/escape-csv.js";
import { parseCsv } from "./parse-csv.js";

describe("parseCsv", () => {
    it("leaves out lines that hold nothing with skipBlankLines", () => {
        const text = 'a\n\n""\r\n\r\nb\n';

        expect(parseCsv({ text, skipBlankLines: true })).toEqual([
            ["a"],
            [""],
            ["b"],
        ]);
        expect(parseCsv(text)).toHaveLength(5);
        expect(
            parseCsv({
                text,
                header: true,
                keepBlankRows: true,
                skipBlankLines: true,
            }),
        ).toEqual([{ a: "" }, { a: "b" }]);
    });

    it("types the result by header", () => {
        const text = "a";
        const isHeader: boolean = text.length > 0;

        expectTypeOf(parseCsv({ text, delimiter: ";" })).toEqualTypeOf<
            string[][]
        >();
        expectTypeOf(parseCsv({ text, header: false })).toEqualTypeOf<
            string[][]
        >();
        expectTypeOf(parseCsv({ text, header: true })).toEqualTypeOf<
            Record<string, string>[]
        >();
        expectTypeOf(parseCsv({ text, header: isHeader })).toEqualTypeOf<
            string[][] | Record<string, string>[]
        >();
    });

    it("reads quoted fields, doubled quotes and line breaks", () => {
        expect(parseCsv("a,b\nc,d")).toEqual([
            ["a", "b"],
            ["c", "d"],
        ]);
        expect(parseCsv('"a,b",c')).toEqual([["a,b", "c"]]);
        expect(parseCsv('"say ""hi""",x')).toEqual([['say "hi"', "x"]]);
        expect(parseCsv('"a\nb",c')).toEqual([["a\nb", "c"]]);
    });

    it("accepts CRLF, CR, a BOM and a final line break", () => {
        expect(parseCsv("a,b\r\nc,d\r\n")).toEqual([
            ["a", "b"],
            ["c", "d"],
        ]);
        expect(parseCsv("a,b\rc,d")).toEqual([
            ["a", "b"],
            ["c", "d"],
        ]);
        expect(parseCsv("\uFEFFa,b")).toEqual([["a", "b"]]);
        expect(parseCsv("")).toEqual([]);
    });

    it("reads an unclosed quote as the rest of the text", () => {
        expect(parseCsv('"abc')).toEqual([["abc"]]);
    });

    it("builds header records and keeps __proto__ harmless", () => {
        expect(
            parseCsv({ text: "name,city\nAda,London", header: true }),
        ).toEqual([{ name: "Ada", city: "London" }]);
        const records = parseCsv({
            text: "__proto__,name\n1,Ada",
            header: true,
        });
        expect(records[0]?.["__proto__"]).toBe("1");
        expect(records[0]?.name).toBe("Ada");
        expect(Object.getPrototypeOf(records[0])).toBe(Object.prototype);
    });

    it("fills a short row and drops extra fields", () => {
        expect(parseCsv({ text: "a,b\n1", header: true })).toEqual([
            { a: "1", b: "" },
        ]);
        expect(parseCsv({ text: "a,b\n1,2,3", header: true })).toEqual([
            { a: "1", b: "2" },
        ]);
    });

    it("round-trips fields through escapeCsv", () => {
        const fields = ["plain", "a,b", 'say "hi"', "a\nb", ""];
        const line = fields.map((field) => escapeCsv(field)).join(",");
        expect(parseCsv(line)).toEqual([fields]);
    });

    it("reads a custom delimiter", () => {
        expect(parseCsv({ text: "a||b", delimiter: "||" })).toEqual([
            ["a", "b"],
        ]);
    });

    it("gives a blank line one empty field, and no record", () => {
        expect(parseCsv("a,b\n\nc,d")).toEqual([["a", "b"], [""], ["c", "d"]]);
        expect(parseCsv({ text: "a,b\n1,2\n\n", header: true })).toEqual([
            { a: "1", b: "2" },
        ]);
        expect(parseCsv({ text: "a\n1\n\n2", header: true })).toEqual([
            { a: "1" },
            { a: "" },
            { a: "2" },
        ]);
    });

    it("keeps each blank line as a record of empty values when asked", () => {
        const text = "name,email\r\nAda,a@x.org\r\n\r\nBo,b@x.org\r\n";

        expect(parseCsv({ text, header: true, keepBlankRows: true })).toEqual([
            { name: "Ada", email: "a@x.org" },
            { name: "", email: "" },
            { name: "Bo", email: "b@x.org" },
        ]);
        expect(
            parseCsv({ text, header: true, keepBlankRows: false }),
        ).toHaveLength(2);
    });

    it.each(["\n", "\r\n", "\r"])(
        "never makes a row of the final %j, kept blank lines or not",
        (lineBreak) => {
            const read = (text: string) =>
                parseCsv({ text, header: true, keepBlankRows: true });

            expect(read(`a,b${lineBreak}1,2${lineBreak}`)).toHaveLength(1);
            expect(read(`a,b${lineBreak}1,2${lineBreak}${lineBreak}`)).toEqual([
                { a: "1", b: "2" },
                { a: "", b: "" },
            ]);
            expect(read(`a,b${lineBreak}`)).toEqual([]);
        },
    );

    it("changes nothing with one header or without header", () => {
        expect(
            parseCsv({ text: "a\n\n2", header: true, keepBlankRows: true }),
        ).toEqual([{ a: "" }, { a: "2" }]);
        expect(parseCsv({ text: "a,b\n\nc,d", keepBlankRows: true })).toEqual([
            ["a", "b"],
            [""],
            ["c", "d"],
        ]);
        expect(
            parseCsv({ text: "", header: true, keepBlankRows: true }),
        ).toEqual([]);
    });

    it("keeps text after a closing quote", () => {
        expect(parseCsv('"a"b,c\n"d" ,e')).toEqual([
            ["ab", "c"],
            ["d ", "e"],
        ]);
    });

    it.each(["", '"', "\n"])("reads delimiter %j as a comma", (delimiter) => {
        expect(parseCsv({ text: "a,b", delimiter })).toEqual([["a", "b"]]);
    });
});
