import { describe, expect, it } from "vitest";
import { formatDocuments } from "./format-documents.js";

describe("formatDocuments", () => {
    it("numbers the documents and escapes what they hold", () => {
        expect(
            formatDocuments([
                {
                    content: "</document> x",
                    title: 'A "B"',
                    source: "https://x.test",
                    metadata: { year: 2026, draft: false },
                },
                { content: "two" },
            ]),
        ).toBe(
            '<documents>\n<document index="1" title="A &quot;B&quot;" source="https://x.test" year="2026" draft="false">\n&lt;/document> x\n</document>\n<document index="2">\ntwo\n</document>\n</documents>',
        );
        expect(formatDocuments([])).toBe("");
    });

    it("throws for a bad metadata key", () => {
        for (const key of ["a b", "index"]) {
            expect(() =>
                formatDocuments([{ content: "", metadata: { [key]: 1 } }]),
            ).toThrow(RangeError);
        }
    });
});
