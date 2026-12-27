import { describe, expect, it } from "vitest";
import { splitMarkdownBlocks } from "./split-markdown-blocks.js";

describe("splitMarkdownBlocks", () => {
    it.each([
        ["headings", ["# A\n", "B\n===\n", "## C\n"]],
        ["paragraphs", ["a\nb\n\n", "c\n\n\n", "d"]],
        ["a list with empty lines", ["- a\n\n  more\n\n- b\n  - c\n\n", "end"]],
        ["lists with other marks", ["- a\n", "* b\n", "1. c\n2. d\n", "1) e"]],
        ["code with empty lines", ["```js\na\n\n# b\n```\n", "text\n"]],
        ["indented code", ["a\n\n", "    b\n\n    c\n\n", "d"]],
        ["a table", ["| a | b |\n|---|---|\n| 1 | 2 |\n\n", "x"]],
        ["a table under text", ["text\n", "| a |\n|---|\n| 1 |\n"]],
        ["quotes", ["> a\nlazy\n> # b\n\n", "> c\n"]],
        ["a line between two lists", ["- a\n\n", "---\n", "- b\n"]],
        ["HTML", ["<div>\na\n\n", "b\n"]],
        ["front matter", ["---\na: 1\n---\n", "# T\n"]],
        ["definitions", ["[a]: /x\n\n", "text [a]\n"]],
        ["Windows line breaks", ["\r\n# A\r\n\r\n", "b\r\n"]],
        ["a cut-off block of code", ["a\n\n", "```\nb\n\nc"]],
        ["blank text", ["\n \n"]],
        ["nothing", []],
    ])("splits %s", (_name, blocks) => {
        expect(splitMarkdownBlocks(blocks.join(""))).toEqual(blocks);
    });

    it("keeps the finished blocks while text arrives", () => {
        const text = "# T\n\nOne two.\n\n- a\n- b\n\n```\nx\n\ny\n```\n\nEnd.";
        const whole = splitMarkdownBlocks(text);
        for (let end = 0; end <= text.length; end += 1) {
            const blocks = splitMarkdownBlocks(text.slice(0, end));
            expect(blocks.join("")).toBe(text.slice(0, end));
            const finished = Math.max(0, blocks.length - 2);
            expect(blocks.slice(0, finished)).toEqual(whole.slice(0, finished));
        }
    });
});
