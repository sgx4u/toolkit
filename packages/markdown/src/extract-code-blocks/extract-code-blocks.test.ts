import { describe, expect, it } from "vitest";
import { extractCodeBlocks } from "./extract-code-blocks.js";

describe("extractCodeBlocks", () => {
    it("reads a fenced block and its language", () => {
        expect(extractCodeBlocks("```js\nconsole.log(1)\n```")).toEqual([
            { language: "js", info: "", code: "console.log(1)" },
        ]);
    });

    it("keeps a nested shorter fence and a longer closer", () => {
        const text = "````\n```\ninner\n```\n````";
        expect(extractCodeBlocks(text)[0]?.code).toBe("```\ninner\n```");
    });

    it("reads an unclosed final fence", () => {
        expect(extractCodeBlocks("```ts\ncut off")).toEqual([
            { language: "ts", info: "", code: "cut off" },
        ]);
    });

    it("filters by language and keeps the rest of the info string", () => {
        const text = "```js title\na\n```\n\n```py\nb\n```";
        expect(extractCodeBlocks({ markdown: text, language: "JS" })).toEqual([
            { language: "js", info: "title", code: "a" },
        ]);
    });

    it("removes up to three spaces of indent", () => {
        expect(extractCodeBlocks("   ```\n   hi\n   ```")[0]?.code).toBe("hi");
    });

    it("returns an empty list when there is no fence", () => {
        expect(extractCodeBlocks("no fence")).toEqual([]);
        expect(extractCodeBlocks("")).toEqual([]);
    });

    it("reads a fence in a list item and removes its indent", () => {
        const text =
            "10. Run:\n    ```sh\n    if x\n      y\n\n    ```\n\n\t~~~\n\tz\n\t~~~";
        expect(extractCodeBlocks(text).map((block) => block.code)).toEqual([
            "if x\n  y\n",
            "z",
        ]);
    });

    it("keeps an indented fence inside a block as code", () => {
        const inner = "- a\n    ```\n    b\n    ```";
        expect(extractCodeBlocks(`\`\`\`md\n${inner}\n\`\`\``)[0]?.code).toBe(
            inner,
        );
    });

    it("keeps CRLF line breaks inside the code", () => {
        expect(extractCodeBlocks("```\r\na\r\nb\r\n```")[0]?.code).toBe(
            "a\r\nb",
        );
    });

    it("reads an empty block", () => {
        expect(extractCodeBlocks("```\n```")[0]?.code).toBe("");
    });
});

describe("extractCodeBlocks blocks", () => {
    it.each([
        ["1. ```sh\n   npm i\n   ```\n\nDone.\n"],
        ["- ```sh\n  npm i\n  ```\n\nDone.\n"],
    ])("reads a fence on the line of a list marker in %j", (text) => {
        expect(extractCodeBlocks(text)).toEqual([
            { language: "sh", info: "", code: "npm i" },
        ]);
    });

    it.each([
        "> ```\n> a\n> ```",
        "    ```\n    a\n    ```",
        "<!--\n```\na\n```\n-->",
        "+++\n```\n+++\n",
    ])("reads no block from %j", (text) => {
        expect(extractCodeBlocks(text)).toEqual([]);
    });

    it("keeps the tabs of the code in a list item", () => {
        const text = "- ```make\n  all:\n  \tcc a.c\n  ```";
        expect(extractCodeBlocks(text)[0]?.code).toBe("all:\n\tcc a.c");
    });

    it("ends the block of a list item with the item", () => {
        expect(extractCodeBlocks("- ```\n  a\nb")[0]?.code).toBe("a");
    });
});

describe("extractCodeBlocks of a list item", () => {
    it("keeps the spaces of a whitespace-only line of code in a list item", () => {
        const code = (markdown: string) => extractCodeBlocks(markdown)[0]!.code;

        expect(code("- ```\n  a\n      \n  b\n  ```")).toBe("a\n    \nb");
        expect(code("1. Apply:\n\n   ```diff\n    \n   +b\n   ```")).toBe(
            " \n+b",
        );
        expect(code("- ```\n  a\n\n  b\n  ```")).toBe("a\n\nb");
    });
});
