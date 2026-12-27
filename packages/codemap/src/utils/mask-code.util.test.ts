import { describe, expect, it } from "vitest";
import { maskCode } from "./mask-code.util.js";

describe("maskCode", () => {
    it("blanks fences, spans and their emoji, at the same length and lines", () => {
        const text =
            "a `x 🟠` b\n```md\n[l](x)\n````\nc\n   ~~~\n```\n   ~~~\r\nd ``a ` b`` e\n";
        const masked = maskCode(text);
        expect(masked).toHaveLength(text.length);
        expect(masked.replaceAll(/ +/gu, " ")).toBe(
            "a b\n \n \n \nc\n \n \n \r\nd e\n",
        );
    });

    /** The lines of the masked text that still show something. */
    const shown = (text: string): string[] =>
        maskCode(text)
            .split("\n")
            .filter((line) => line.trim() !== "");

    it("does not take a backtick fence with a backtick in its info string", () => {
        // The line is a paragraph with a code span; the page goes on.
        expect(shown("```js``` see [a](gone.md)\n\n[b](b.md)\n")).toEqual([
            "         see [a](gone.md)",
            "[b](b.md)",
        ]);
        expect(shown("```js``` x\n[a](a.md)\n")).toEqual([
            "         x",
            "[a](a.md)",
        ]);
    });

    it("takes a tilde fence with a backtick in its info string", () => {
        expect(shown("~~~ a`b\nx\n~~~\ny")).toEqual(["y"]);
    });

    it("closes a fence only with its own character, long enough, and nothing after", () => {
        expect(shown("````\n```\n~~~~\n```` x\n   ````  \nz")).toEqual(["z"]);
        expect(shown("~~~\n```\n~~~\nz")).toEqual(["z"]);
    });

    it("keeps a lone backtick, and a span never crosses a blank line", () => {
        expect(maskCode("a ` b\n\nc ` d")).toBe("a ` b\n\nc ` d");
        expect(maskCode("a `b\nc` d")).toBe("a   \n   d");
    });

    it("blanks to the end when a fence is never closed", () => {
        expect(maskCode("```\na\n").trim()).toBe("");
    });

    it("blanks an indented block after a blank line or a heading", () => {
        expect(shown("a\n\n    [x](x.md)\n\n\t[y](y.md)\nb")).toEqual([
            "a",
            "b",
        ]);
        expect(shown("## H\n    [x](x.md)")).toEqual(["## H"]);
    });

    it("keeps indented text of a paragraph, a list item or a footnote", () => {
        for (const text of [
            "a\n    [x](x.md)",
            "- a\n\n    [x](x.md)",
            "1. a\n\n    - b\n\n        [x](x.md)",
            "[^1]: a\n\n    [x](x.md)",
        ]) {
            expect(maskCode(text)).toBe(text);
        }
        expect(shown("- a\n\nb\n\n    [x](x.md)")).toEqual(["- a", "b"]);
    });

    // Each document, and whether the link to x in it is text (CommonMark).
    it.each<[string, string, boolean]>([
        ["a span over two list items", "- a ` b\n- [x](x) `c`", true],
        ["a span over a heading", "a ` b\n# [x](x) ` c", true],
        ["a span out of a heading", "# a ` b\n[x](x) ` c", true],
        ["a span into a quote", "a ` b\n> [x](x) ` c", true],
        ["a span out of a quote by a bare >", "> a `\n>\n> [x](x) `", true],
        ["a span over a blank line", "a `\n\n[x](x) `", true],
        ["a span over two table rows", "|h|\n|-|\n| ` |\n| [x](x) ` |", true],
        ["a span over two table cells", "|a|b|\n|-|-|\n| ` | [x](x) ` |", true],
        ["a span over a setext underline", "a `\n---\n[x](x) `", true],
        ["a span over a thematic break", "a `\n***\n[x](x) `", true],
        ["a span over two lines of a paragraph", "a `\n[x](x) `", false],
        ["a span over a lazy quote line", "> a `\n[x](x) `", false],
        ["a span over lines of one item", "- a `\n  [x](x) `", false],
        ["a number that cannot end a paragraph", "a `\n2. [x](x) `", false],
        ["an escaped backtick", "\\` [x](x) `", true],
        ["a fence on an item line", "- ```\n  a\n  ```\n\n[x](x)", true],
        ["a fence on a numbered line", "1. ```sh\n   a\n   ```\n[x](x)", true],
        ["inside a fence on an item line", "- ```\n  [x](x)\n  ```", false],
        ["a fence on a quote line", "> ```\n> a\n> ```\n[x](x)", true],
        ["inside a fence on a quote line", "> ```\n> [x](x)\n> ```", false],
        ["a fence that ends with its quote", "> ```\n> a\n\n[x](x)", true],
        ["a fence that ends with its item", "- ```\n  a\n[x](x)", true],
        ["a fence under a quoted item", "> - ~~~\n>   [x](x)", false],
        ["a fence indented four spaces", "a\n\n    ```\n\n[x](x)", true],
        ["a fence in an HTML comment", "<!--\n```\n-->\n[x](x)", true],
        ["a fence right under an HTML tag", "<div>\n```\n\n[x](x)", true],
        ["indented code in an item", "- a\n\n      [x](x)", false],
        ["code as the first text of an item", "-     [x](x)", false],
        ["indented code in a quote", "> a\n>\n>     [x](x)", false],
        ["a paragraph of an item", "- a\n\n  [x](x)", true],
        ["a tab under an item", "- a\n\n\t[x](x)", true],
    ])("reads %s", (_name, page, isText) => {
        expect(maskCode(page).includes("[x](x)")).toBe(isText);
    });

    it("reads many unmatched backtick runs without a hang", () => {
        const page = Array.from({ length: 3000 }, (_, at) =>
            "`".repeat((at % 80) + 1),
        ).join(" a ");
        expect(maskCode(page)).toHaveLength(page.length);
    });
});
