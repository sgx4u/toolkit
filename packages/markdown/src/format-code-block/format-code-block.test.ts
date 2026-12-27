import { describe, expect, it } from "vitest";
import { extractCodeBlocks } from "../extract-code-blocks/extract-code-blocks.js";
import { formatCodeBlock } from "./format-code-block.js";

describe("formatCodeBlock", () => {
    it("fences bare code", () => {
        expect(formatCodeBlock("npm test")).toBe("```\nnpm test\n```");
    });

    it("writes the language", () => {
        expect(formatCodeBlock({ code: "a", language: "ts" })).toBe(
            "```ts\na\n```",
        );
    });

    it("uses a longer fence than any backtick run in the code", () => {
        expect(formatCodeBlock("````\nx\n````")).toBe(
            "`````\n````\nx\n````\n`````",
        );
    });

    it("gives an empty block for empty code", () => {
        expect(formatCodeBlock("")).toBe("```\n```");
    });

    it("drops backticks and line breaks from the language", () => {
        expect(formatCodeBlock({ code: "a", language: "t`s\n" })).toBe(
            "```ts\na\n```",
        );
    });

    it.each(["a", "a\n", "a\n\n", "\n", "```", "  x\n  ```\ny", ""])(
        "gives %j back through extractCodeBlocks",
        (code) => {
            expect(extractCodeBlocks(formatCodeBlock(code))[0]?.code).toBe(
                code,
            );
        },
    );
});

describe("formatCodeBlock of code that ends in a line break", () => {
    it.each(["a\n", "a\r", "a\r\n"])("gives %j back", (code) => {
        expect(extractCodeBlocks(formatCodeBlock(code))[0]?.code).toBe(code);
    });
});
