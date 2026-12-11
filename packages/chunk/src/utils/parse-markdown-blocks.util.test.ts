import { describe, expect, it } from "vitest";
import {
    closeFence,
    fenceOpening,
    isFenceClosingLine,
    parseMarkdownBlocks,
} from "./parse-markdown-blocks.util.js";

describe("fence helpers", () => {
    it("rejects an empty closing marker", () => {
        expect(isFenceClosingLine("```", "")).toBe(false);
    });

    it("inserts the document line break when the prefix has none", () => {
        const markdown = "```js\nconst value = 1;\n```\n";
        const fence = parseMarkdownBlocks(markdown).find(
            (block) => block.kind === "code-fence",
        );
        expect(fence?.kind).toBe("code-fence");
        if (fence?.kind !== "code-fence") return;
        expect(closeFence(markdown, fence, "const value = 1;")).toBe(
            "const value = 1;\n```\n",
        );
    });
});

function kindsAndText(markdown: string): [string, string][] {
    return parseMarkdownBlocks(markdown).map((block) => [
        block.kind,
        markdown.slice(block.start, block.end),
    ]);
}

describe("parseMarkdownBlocks list items", () => {
    it("ends a list item at an unindented block after a blank line", () => {
        const markdown =
            "- item\n\nNext paragraph.\n\n> quote\n\n| a | b |\n| - | - |\n| 1 | 2 |\n";
        expect(kindsAndText(markdown)).toEqual([
            ["list-item", "- item\n\n"],
            ["paragraph", "Next paragraph.\n\n"],
            ["blockquote", "> quote\n\n"],
            ["table", "| a | b |\n| - | - |\n| 1 | 2 |\n"],
        ]);
    });

    it("keeps text indented to the item's content after a blank line", () => {
        const markdown = "1. item\n\n   more of it\n\n - sibling\n";
        expect(kindsAndText(markdown)).toEqual([
            ["list-item", "1. item\n\n   more of it\n\n"],
            ["list-item", " - sibling\n"],
        ]);
    });

    it("measures a tab as reaching the next column stop of 4", () => {
        expect(kindsAndText("- item\n\n\tmore of it\n")).toEqual([
            ["list-item", "- item\n\n\tmore of it\n"],
        ]);
    });

    it("starts the content one column after a marker with 5+ spaces", () => {
        expect(kindsAndText("-      code\n\n  more of it\n")).toEqual([
            ["list-item", "-      code\n\n  more of it\n"],
        ]);
    });

    it("does not read a marker after a tab indent", () => {
        expect(kindsAndText("\t- not an item\n")).toEqual([
            ["paragraph", "\t- not an item\n"],
        ]);
    });

    it("ends a list item at a quote line with no blank line before it", () => {
        expect(kindsAndText("- item\n> quote\n")).toEqual([
            ["list-item", "- item\n"],
            ["blockquote", "> quote\n"],
        ]);
    });
});

describe("parseMarkdownBlocks tables", () => {
    it("reads a GFM delimiter row with one hyphen per cell", () => {
        expect(kindsAndText("| a | b |\n|-|:-:|\n| 1 | 2 |\n")).toEqual([
            ["table", "| a | b |\n|-|:-:|\n| 1 | 2 |\n"],
        ]);
    });

    it("needs as many delimiter cells as header cells", () => {
        expect(kindsAndText("| a | b |\n| --- |\n| 1 | 2 |\n")).toEqual([
            ["paragraph", "| a | b |\n| --- |\n| 1 | 2 |\n"],
        ]);
    });

    it("does not split a header cell on an escaped pipe", () => {
        expect(kindsAndText("| a \\| b | c |\n| --- | --- |\n")).toEqual([
            ["table", "| a \\| b | c |\n| --- | --- |\n"],
        ]);
    });

    it("splits a cell after an escaped backslash", () => {
        expect(kindsAndText("| a \\\\| b |\n| --- | --- |\n")).toEqual([
            ["table", "| a \\\\| b |\n| --- | --- |\n"],
        ]);
    });
});

describe("parseMarkdownBlocks fences in containers", () => {
    it("records a fence in a list item with the item's indent", () => {
        const markdown = "- item\n\n  ```js\n  code();\n  ```\n\n  after\n";
        const [item] = parseMarkdownBlocks(markdown);
        expect(item?.kind).toBe("list-item");
        if (item?.kind !== "list-item") return;
        expect(
            item.fences.map((fence) => [
                markdown.slice(fence.start, fence.end),
                fence.linePrefix,
                fence.hasClosingFence,
            ]),
        ).toEqual([["  ```js\n  code();\n  ```\n", "  ", true]]);
    });

    it("records an unclosed fence in a quote up to the end of the quote", () => {
        const markdown = "> ~~~\n> code\n>\n";
        const [quote] = parseMarkdownBlocks(markdown);
        expect(quote?.kind).toBe("blockquote");
        if (quote?.kind !== "blockquote") return;
        expect(
            quote.fences.map((fence) => [
                fence.start,
                fence.end,
                fence.linePrefix,
                fence.fenceMarker,
                fence.hasClosingFence,
            ]),
        ).toEqual([[0, markdown.length, "> ", "~~~", false]]);
    });

    it("reads a fence that opens on the list marker line", () => {
        const markdown = "- ```js\n  code();\n  ```\n";
        const [item] = parseMarkdownBlocks(markdown);
        expect(item?.kind).toBe("list-item");
        if (item?.kind !== "list-item") return;
        expect(
            item.fences.map((fence) => [
                fence.start,
                fence.end,
                fence.linePrefix,
                fence.hasClosingFence,
            ]),
        ).toEqual([[0, markdown.length, "  ", true]]);
        const [fence] = item.fences;
        if (fence === undefined) return;
        expect(fenceOpening(markdown, fence)).toBe("  ```js\n");
    });

    it("keeps the indent of a top-level fence for reopening", () => {
        const markdown = "  ```\n  code\n  ```\n";
        const [fence] = parseMarkdownBlocks(markdown);
        expect(fence?.kind).toBe("code-fence");
        if (fence?.kind !== "code-fence") return;
        expect(fence.linePrefix).toBe("  ");
        expect(fenceOpening(markdown, fence)).toBe("  ```\n");
        expect(closeFence(markdown, fence, "  code\n")).toBe("  code\n  ```\n");
    });

    it.each([
        [
            "a quote in a list item",
            "- item\n\n  > ```\n  > code\n  > ```\n",
            [["  > ```\n  > code\n  > ```\n", "  > ", true]],
        ],
        [
            "a quote on the list marker line",
            "- > ```\n  > code\n",
            [["- > ```\n  > code\n", "  > ", false]],
        ],
        [
            "a nested quote",
            "> > ```\n> > code\n> > ```\n",
            [["> > ```\n> > code\n> > ```\n", "> > ", true]],
        ],
        [
            "a tab-indented list item",
            "- item\n\n\t```\n\tcode\n\t```\n",
            [["\t```\n\tcode\n\t```\n", "\t", true]],
        ],
    ])("records a fence in %s", (_scenario, markdown, expected) => {
        const [block] = parseMarkdownBlocks(markdown);
        if (block?.kind !== "list-item" && block?.kind !== "blockquote") {
            expect.fail(`expected a container, got ${String(block?.kind)}`);
        }
        expect(
            block.fences.map((fence) => [
                markdown.slice(fence.start, fence.end),
                fence.linePrefix,
                fence.hasClosingFence,
            ]),
        ).toEqual(expected);
    });
});
