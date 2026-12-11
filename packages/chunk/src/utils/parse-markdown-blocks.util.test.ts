import { describe, expect, it } from "vitest";
import {
    closeFence,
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
