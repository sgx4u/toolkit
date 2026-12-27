import { describe, expect, it } from "vitest";
import { replaceBlock } from "./replace-block.js";

const begin =
    "<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->";
const end = "<!-- END GENERATED tasks -->";
const block =
    "\n\n> 🤖 Generated from the task files by `codemap tasks`. Do not edit by hand.\n\nnew\n\n";
const replace = (text: string): string | undefined =>
    replaceBlock({ text, name: "tasks", content: "new" });

describe("replaceBlock", () => {
    it("replaces only what is between the markers", () => {
        expect(replace(`before\t\n${begin}old${end}after  `)).toBe(
            `before\t\n${begin}${block}${end}after  `,
        );
    });

    it("writes the block with the line ending of the page", () => {
        const crlf = block.replaceAll("\n", "\r\n");
        expect(replace(`a\r\n${begin}old${end}\r\n`)).toBe(
            `a\r\n${begin}${crlf}${end}\r\n`,
        );
        expect(replace(`${begin}old${end}`)).toBe(`${begin}${block}${end}`);
    });

    it("does not take another block's name for its own", () => {
        const other = begin.replace("tasks:", "tasks-extra:");
        expect(replace(`${other}${end}`)).toBeUndefined();
        expect(replace(`${begin}${end}`)).toBeDefined();
        expect(replace(`<!-- BEGIN GENERATED tasks -->${end}`)).toBeDefined();
    });

    it("leaves a current block alone, also with Windows line endings", () => {
        const page = `# A\n${begin}${block}${end}\n`;
        expect(replace(page)).toBe(page);

        const windows = page.replaceAll("\n", "\r\n");
        expect(replace(windows)).toBe(windows);
    });

    it("ignores markers quoted as code", () => {
        const quoted = `\`\`\`md\n${begin}\n${end}\n\`\`\`\n`;
        expect(replace(quoted)).toBeUndefined();
        expect(replace(`${quoted}${begin}${end}`)).toBe(
            `${quoted}${begin}${block}${end}`,
        );
    });

    it.each([
        ["no marker", "# A"],
        ["no end", begin],
        ["no begin", end],
        ["the wrong order", `${end}${begin}`],
        ["two begins", `${begin}${begin}${end}`],
        ["two ends", `${begin}${end}${end}`],
        ["another block", `${begin}${end}`.replaceAll("tasks", "next-up")],
    ])("gives nothing for %s", (_, text) => {
        expect(replace(text)).toBeUndefined();
    });

    it("finds the markers below a fence opened on a list item line", () => {
        const page =
            "1. ```sh\r\n   a\r\n   ```\r\n\r\n<!-- BEGIN GENERATED tasks: x -->old<!-- END GENERATED tasks -->\r\n";
        expect(replace(page)).toContain("new");
    });
});
