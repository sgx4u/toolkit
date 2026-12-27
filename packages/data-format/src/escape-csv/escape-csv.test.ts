import { describe, expect, it } from "vitest";
import { escapeCsv } from "./escape-csv.js";

describe("escapeCsv", () => {
    it("quotes a field that would otherwise split", () => {
        expect(escapeCsv('say "hello"')).toBe('"say ""hello"""');
        expect(escapeCsv("a,b")).toBe('"a,b"');
        expect(escapeCsv("plain")).toBe("plain");
        expect(escapeCsv({ text: "a|", delimiter: "||" })).toBe('"a|"');
        expect(escapeCsv({ text: "a", delimiter: "||" })).toBe("a");
        expect(escapeCsv({ text: "a,b", delimiter: "" })).toBe('"a,b"');
    });

    it("keeps unicode text and quotes a line break", () => {
        expect(escapeCsv("")).toBe("");
        expect(escapeCsv("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(escapeCsv("e\u0301")).toBe("e\u0301");
        expect(escapeCsv("a\r\nb")).toBe('"a\r\nb"');
        expect(escapeCsv("\uD800")).toBe("\uD800");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a;b", delimiter: ";" });
        expect(escapeCsv(input)).toBe('"a;b"');
        expect(input).toEqual({ text: "a;b", delimiter: ";" });
    });

    it("finishes a long field quickly", () => {
        const started = Date.now();
        expect(escapeCsv(`${"a".repeat(100_000)},`)).toHaveLength(100_003);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
