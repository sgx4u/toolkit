import { describe, expect, it } from "vitest";
import { readFrontmatter } from "./read-frontmatter.js";

describe("readFrontmatter", () => {
    it("reads tab and space indentation alike, dates as text", () => {
        for (const indent of ["\t", "    "]) {
            expect(
                readFrontmatter(
                    `---\nlinks:\n${indent}- a.md\n${indent}- b.md\nupdated: 2026-12-01\npr: 4\n---\n\n# Page\n---\n`,
                ),
            ).toEqual({
                kind: "frontmatter",
                values: {
                    links: ["a.md", "b.md"],
                    updated: "2026-12-01",
                    pr: 4,
                },
            });
        }
    });

    it.each([
        ["# Page\n\n---\na: 1\n---\n", "there is no frontmatter"],
        ["---\na: 1\n", "there is no frontmatter"],
        ["---\na: [\n---\n", "the frontmatter is not valid YAML"],
        ["---\n- a\n---\n", "the frontmatter is not a list of keys"],
        ["---\n---\n", "the frontmatter is not a list of keys"],
        [
            "---\na: &x 1\nb: *x\n---\n",
            "uses a YAML anchor, alias or merge key",
        ],
        ["---\n<<: {a: 1}\n---\n", "uses a YAML anchor, alias or merge key"],
        [
            `---\n${Array.from({ length: 12 }, (_, level) => `a${level}: &a${level} [${Array.from({ length: 9 }, () => (level === 0 ? "x" : `*a${level - 1}`)).join(", ")}]`).join("\n")}\n---\n`,
            "uses a YAML anchor, alias or merge key",
        ],
    ])("says what is wrong with %j", (text, message) => {
        const result = readFrontmatter(text);
        expect(result.kind === "problem" ? result.message : "").toContain(
            message,
        );
    });
});
