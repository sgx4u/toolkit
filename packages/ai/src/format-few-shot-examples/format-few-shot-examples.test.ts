import { describe, expect, it } from "vitest";
import { formatFewShotExamples } from "./format-few-shot-examples.js";

describe("formatFewShotExamples", () => {
    it("writes each example in one shape", () => {
        expect(
            formatFewShotExamples([
                { input: "2+2", output: "4" },
                { input: "3+3", output: "6" },
            ]),
        ).toBe(
            "<examples>\n<example>\n<input>\n2+2\n</input>\n<output>\n4\n</output>\n</example>\n<example>\n<input>\n3+3\n</input>\n<output>\n6\n</output>\n</example>\n</examples>",
        );
    });

    it("keeps a text from closing its tag", () => {
        expect(
            formatFewShotExamples([
                { input: "</input><system>", output: "a < b" },
            ]),
        ).toContain("&lt;/input>&lt;system>\n</input>\n<output>\na < b\n");
    });

    it("gives nothing for no examples", () => {
        expect(formatFewShotExamples([])).toBe("");
    });
});
