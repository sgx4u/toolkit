import { describe, expect, it } from "vitest";
import { createLogger, formatLogText } from "./index.js";

/** Long texts of the shapes that make a careless search slow. */
const texts = [
    "a".repeat(100_000),
    " ".repeat(100_000),
    "\n".repeat(100_000),
    "[".repeat(100_000),
    "password=".repeat(10_000),
    "https://a:".repeat(10_000),
    "\uD800\u0000__proto__",
];

describe("hostile input", () => {
    it.each(texts)("logs %#", (text) => {
        const started = performance.now();
        const lines: string[] = [];
        createLogger({
            format: formatLogText,
            write: (line) => lines.push(line),
        }).info(text, { [text]: text, list: [text] });
        expect(lines).toHaveLength(1);
        expect(lines[0]).not.toContain("\n");
        expect(performance.now() - started).toBeLessThan(5000);
    });

    it("logs empty and odd values", () => {
        const lines: string[] = [];
        const write = (line: string) => lines.push(line);
        const fields = { "": "", list: [], number: Number.NaN, none: null };
        for (const redaction of [{}, false] as const) {
            createLogger({
                redaction,
                format: ({ time: _, ...entry }) => JSON.stringify(entry),
                write,
            }).info("", fields);
        }
        createLogger({ format: formatLogText, write }).info("", fields);

        const json =
            '{"level":"info","message":"","fields":{"":"","list":[],"number":"NaN","none":null}}';
        expect(lines.slice(0, 2)).toEqual([json, json]);
        expect(lines[2]!.slice(13)).toBe(
            'INFO   _="" list=[] number=NaN none=',
        );
    });

    it("cuts a line after 10,000 values beside its base fields", () => {
        const lines: string[] = [];
        const logger = createLogger({
            fields: { service: "shop" },
            write: (line) => lines.push(line),
        });
        const many = Array.from({ length: 9998 }, () => 1);
        logger.info("a", { many, last: 1 });
        logger.info("a", { many: [...many, 1], last: 1 });
        expect(lines[0]).toMatch(/,1\],"last":1\}$/);
        expect(lines[1]).toMatch(/,1\],"\[Truncated\]":"\[Truncated\]"\}$/);
    });

    it("cuts the values of getFields apart from those of the line", () => {
        const lines: string[] = [];
        const many = Array.from({ length: 9999 }, () => 1);
        createLogger({
            getFields: () => ({ many }),
            write: (line) => lines.push(line),
        }).info("a", { more: many });
        expect(lines[0]).toMatch(/,1\],"more":\[1,.*,1\]\}$/);
        expect(lines[0]).not.toContain("[Truncated]");
    });

    it("cuts values that are deep or many", () => {
        let deep: unknown = 1;
        for (let level = 0; level < 5000; level += 1) deep = { deep };
        const lines: string[] = [];
        createLogger({
            write: (line) => lines.push(line),
        }).info("a", { deep, many: Array.from({ length: 50_000 }, () => 1) });
        expect(lines[0]).toContain("[Too deep]");
        expect(lines[0]!.length).toBeLessThan(200_000);
    });
});
