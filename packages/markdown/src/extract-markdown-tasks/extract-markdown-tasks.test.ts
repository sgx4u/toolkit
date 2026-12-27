import { describe, expect, it } from "vitest";
import { extractMarkdownTasks } from "./extract-markdown-tasks.js";

describe("extractMarkdownTasks", () => {
    it("returns the tasks in document order", () => {
        const markdown =
            "# Plan\n\n- [ ] Write\n- [x] Test\n- [X] Ship\n- Rest";
        expect(extractMarkdownTasks(markdown)).toEqual([
            { text: "Write", isDone: false, depth: 0, markIndex: 11 },
            { text: "Test", isDone: true, depth: 0, markIndex: 23 },
            { text: "Ship", isDone: true, depth: 0, markIndex: 34 },
        ]);
    });

    it.each(["-", "*", "+", "1.", "2)"])("reads a %s item", (marker) => {
        expect(extractMarkdownTasks(`${marker} [x] a`)).toHaveLength(1);
    });

    it("counts the list items around a task, not the quotes", () => {
        const markdown =
            "- [ ] a\n  - [x] b\n    1. [ ] c\n- d\n  - [ ] e\n\n> - [ ] f\n> > - [ ] g\n- - [ ] h";
        expect(
            extractMarkdownTasks(markdown).map(({ text, depth }) => [
                text,
                depth,
            ]),
        ).toEqual([
            ["a", 0],
            ["b", 1],
            ["c", 2],
            ["e", 1],
            ["f", 0],
            ["g", 0],
            ["h", 1],
        ]);
    });

    it("gives the first paragraph of the item without its markup", () => {
        const markdown =
            "- [ ] Read **the** [guide][g]\n  and `run` it\n\n  Later.\n  - child\n\n[g]: /g";
        expect(extractMarkdownTasks(markdown)[0]?.text).toBe(
            "Read the guide\nand run it",
        );
    });

    it("reads a text that starts on the line under the box", () => {
        expect(extractMarkdownTasks("- [ ]\n  a")[0]?.text).toBe("a");
    });

    it.each([
        ["a fence", "```\n- [ ] a\n```"],
        ["a fence in an item", "- b\n\n  ```\n  - [ ] a\n  ```"],
        ["indented code", "    - [ ] a"],
        ["an HTML block", "<div>\n- [ ] a\n</div>"],
        ["a comment", "<!--\n- [ ] a\n-->"],
        ["front matter", "---\ntags:\n- [ ] a\n---"],
        ["a paragraph", "[ ] a"],
        ["a quote inside an item", "- > [ ] a"],
        ["a later paragraph of an item", "- b\n\n  [ ] a"],
        ["a heading in an item", "- # [ ] a"],
        ["a box without a space after it", "- [ ]a"],
        ["a box without text", "- [ ]\n- [x] "],
        ["a box of another mark", "- [-] a\n- [] b"],
        ["a link", "- [x](/a) b"],
        ["a box after the start of the text", "- a [ ] b"],
        ["a numbered line in a paragraph", "b\n2) [ ] a"],
        ["empty text", ""],
    ])("finds no task in %s", (_, markdown) => {
        expect(extractMarkdownTasks(markdown)).toEqual([]);
    });

    it.each([
        "- [ ] a\n- [ ] b",
        "- [ ] a\r\n- [ ] b\r\n",
        "- [ ] a\r- [ ] b",
        "\uFEFF- [ ] a\n\n\t- [ ] b",
        "-\t[ ]\ta\n>\t-\t[ ]\tb",
        "👨‍👩‍👧 text\n\n- [ ] é 👍\n- [ ] b",
    ])("gives the place of the mark in %j", (markdown) => {
        const tasks = extractMarkdownTasks(markdown);
        expect(tasks).toHaveLength(2);
        for (const { markIndex } of tasks) {
            expect(markdown.slice(markIndex - 1, markIndex + 2)).toBe("[ ]");
        }
    });
});
