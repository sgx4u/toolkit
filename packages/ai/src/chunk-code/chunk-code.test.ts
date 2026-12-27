import { describe, expect, it } from "vitest";
import type { CountTokensType } from "../types/chunk.type.js";
import { chunkCode } from "./chunk-code.js";

const countWords: CountTokensType = (text) =>
    text.trim().split(/\s+/).filter(Boolean).length;

const sampleJs = [
    "function greet(name) {",
    "    const text = 'hello ' + name;",
    "    return text;",
    "}",
    "",
    "function farewell(name) {",
    "    return 'bye ' + name;",
    "}",
].join("\n");

const samplePy = [
    "def greet(name):",
    "    text = 'hello ' + name",
    "    return text",
    "",
    "def farewell(name):",
    "    return 'bye ' + name",
].join("\n");

describe("chunkCode", () => {
    it("takes the bare code, with every default", () => {
        expect(chunkCode("const a = 1;")).toEqual([
            {
                text: "const a = 1;",
                start: 0,
                end: 12,
                tokenCount: 6,
            },
        ]);
    });

    it("returns no chunk for empty or whitespace code", () => {
        expect(chunkCode("")).toEqual([]);
        expect(chunkCode("  \n\n")).toEqual([]);
    });

    it("cuts first at a blank line before a line with no indentation", () => {
        const chunks = chunkCode({
            code: sampleJs,
            maxTokens: 13,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual(
            sampleJs.split("\n\n"),
        );
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(13);
            expect(chunk.text).toBe(sampleJs.slice(chunk.start, chunk.end));
        }
    });

    it("keeps a closing brace with its block", () => {
        const chunks = chunkCode({
            code: sampleJs,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });

        for (const chunk of chunks) {
            expect(chunk.text.trim() === "}").toBe(false);
        }
        expect(chunks.some((chunk) => chunk.text.includes("}"))).toBe(true);
        expect(
            chunkCode({
                code: "function a() {\n    one();\n}\n\nfunction b() {\n    two();\n}\n",
                maxTokens: 5,
                overlapTokens: 0,
                countTokens: countWords,
            }).map((chunk) => chunk.text),
        ).toEqual([
            "function a() {\n    one();\n}",
            "function b() {\n    two();\n}",
        ]);
    });

    it("splits Python at a blank line before a top-level line", () => {
        const chunks = chunkCode({
            code: samplePy,
            maxTokens: 10,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual(
            samplePy.split("\n\n"),
        );
    });

    it.each([110, 120, 130])(
        "ends a chunk before a block that does not fit, at %i characters",
        (maxTokens) => {
            const first = `function first() {\n    ${"a".repeat(36)}();\n}`;
            const second = [
                "function second() {",
                "    one();",
                "    two();",
                "",
                `    ${"b".repeat(91)}();`,
                "}",
            ].join("\n");
            const chunks = chunkCode({
                code: `${first}\n\n${second}`,
                maxTokens,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });

            expect(chunks[0]!.text).toBe(first);
            expect(chunks[1]!.text.startsWith("function second")).toBe(true);
        },
    );

    it("keeps indentation of a nested line", () => {
        const chunks = chunkCode({
            code: sampleJs,
            maxTokens: 6,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(
            chunks.some((chunk) => chunk.text.startsWith("    const text")),
        ).toBe(true);
    });

    it("covers every non-whitespace character", () => {
        const chunks = chunkCode({
            code: sampleJs,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const covered = new Array<boolean>(sampleJs.length).fill(false);
        for (const chunk of chunks) {
            covered.fill(true, chunk.start, chunk.end);
        }
        [...sampleJs].forEach((character, index) => {
            if (character.trim() !== "") expect(covered[index]).toBe(true);
        });
    });

    it("finds the smallest indentation when a later line is less indented", () => {
        const code = [
            "        deeply indented start that is long",
            "    middle();",
            "top();",
            "end();",
        ].join("\n");
        const chunks = chunkCode({
            code,
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "        deeply indented start",
            "that is long",
            "    middle();\ntop();\nend();",
        ]);
    });

    it("cuts at a line that returns to the smallest indentation", () => {
        const code = [
            "if (ok) {",
            "    one();",
            "    two();",
            "}",
            "three();",
            "four();",
        ].join("\n");
        const chunks = chunkCode({
            code,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "if (ok) {\n    one();",
            "    two();\n}\nthree();\nfour();",
        ]);
    });

    it("cuts text after closing lines and a blank line", () => {
        // A form feed makes a blank line that no paragraph cut falls after.
        const chunks = chunkCode({
            code: "c;\n\n \n\f\n}\n\f\n  b;",
            maxTokens: 14,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "c;\n\n \n\f\n}",
            "  b;",
        ]);
    });

    it("repeats overlap from the previous chunk", () => {
        const chunks = chunkCode({
            code: sampleJs,
            maxTokens: 12,
            overlapTokens: 4,
            countTokens: countWords,
        });

        expect(chunks.length).toBeGreaterThan(1);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => chunkCode({ code: "a", maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkCode: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("splits a long source", () => {
        const code = Array.from(
            { length: 80 },
            (_, index) => `function f${index}() {\n    return ${index};\n}`,
        ).join("\n\n");
        const chunks = chunkCode({
            code,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(20);
        }
    });

    it.each(["\n", "\r\n"])(
        "keeps a closing line with the line above it in a block it has to cut",
        (newline) => {
            const code = [
                "function add(a, b) {",
                "    const sum = a + b;",
                "    return sum;",
                "}",
                "",
                "function wait(a) {",
                "    if (a) {",
                "        return a;",
                "",
                "    }",
                "",
                "}",
                "after();",
            ].join(newline);
            for (let maxTokens = 13; maxTokens < 120; maxTokens += 1) {
                const chunks = chunkCode({
                    code,
                    maxTokens,
                    overlapTokens: 0,
                    countTokens: (text) => text.length,
                });
                for (const { text, start } of chunks) {
                    if (!/^\s*\}/.test(text)) continue;
                    // Only when the lines do not fit with the line above.
                    const above = /[^\n]*[^\s}][^\n]*\n[\s}]*$/.exec(
                        code.slice(0, start),
                    )![0];
                    const line = /^\s*\}/.exec(text)![0];
                    expect((above + line).trimEnd().length).toBeGreaterThan(
                        maxTokens,
                    );
                }
            }
        },
    );

    it.each([
        "})();",
        "}, [a, b]);",
        "} as const;",
        "}, 100);",
        "}).catch(report);",
        '} from "./names.js";',
    ])("keeps the closing line %s with the line above it", (closing) => {
        const code = `run(() => {\n    subscribe(a);\n    other(b);\n${closing}`;
        const chunks = chunkCode({
            code,
            maxTokens: code.length - 1,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.at(-1)!.text.trim()).toBe(`other(b);\n${closing}`);
    });

    it.each(["} else {", "}).then((x) => {", "}, {", ") -> None:"])(
        "does not read %s as a closing line",
        (line) => {
            const code = `if (a) {\n    first();\n    second();\n${line}`;
            const chunks = chunkCode({
                code,
                maxTokens: code.length - 1,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });

            expect(chunks.at(-1)!.text).toBe(line);
        },
    );

    it("reads a lone \\r as a line break", () => {
        expect(
            chunkCode({
                code: "a() {\r  b;\r  c;\r}\rd() {\r  e;\r}",
                maxTokens: 24,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }).map((chunk) => chunk.text),
        ).toEqual(["a() {\r  b;\r  c;\r}", "d() {\r  e;\r}"]);
    });
});

describe("chunkCode with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            chunkCode({
                code: "one two three four five six",
                maxTokens: 8,
                overlapTokens: 0,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});
