import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { createPathFinder } from "../check-docs/path-finder.js";
import { checkLinks } from "./check-links.js";

describe("checkLinks", () => {
    it("finds the anchor of a first heading in a page with a byte order mark", async () => {
        const project = await createTemporaryDirectory();
        await writeFiles(project, {
            "docs/a.md":
                "\uFEFF# Title\r\n\r\n[ok](./b.md#title) [ok](#title)\r\n",
            "docs/b.md": "\uFEFF# Title\n",
        });
        const docsDirectory = path.join(project, "docs");
        expect(
            await checkLinks({
                docsDirectory,
                docsPath: "docs",
                pathExists: createPathFinder(docsDirectory),
            }),
        ).toEqual([]);
    });

    it("checks files, folders and anchors of every page, and skips code, web addresses and _ folders", async () => {
        const project = await createTemporaryDirectory();
        await writeFiles(project, {
            "src/a.ts": "",
            "docs/GUIDE.md": '<h2 id="naming">Naming</h2>\r\n\r\n## Style\r\n',
            "docs/brain/README.md": [
                "[ok](../GUIDE.md#naming) [ok](../GUIDE.md#style) [ok](./) [ok](#here) [ok](#)",
                '<a id="here" href="../../src/a.ts#L3">ok</a>',
                "[no](../GUIDE.md#nowhere)",
                "[no](#nowhere)",
                "![no](./logo.png)",
                '<a href="./missing.md">no</a>',
                "[no](../guide.md)",
                "`[no](./quoted.md)` [web](https://example.com/x.md)",
                "```",
                "[no](./fenced.md)",
                "```",
            ].join("\n"),
            "docs/_drafts/x.md": "[no](./missing.md)",
        });
        const docsDirectory = path.join(project, "docs");
        const findings = await checkLinks({
            docsDirectory,
            docsPath: "docs",
            pathExists: createPathFinder(docsDirectory),
        });

        expect(
            findings.map(({ path: file, line, message }) => [
                `${file}:${line}`,
                message,
            ]),
        ).toEqual([
            [
                "brain/README.md:3",
                "the link ../GUIDE.md#nowhere points to an anchor that the page does not have",
            ],
            [
                "brain/README.md:4",
                "the link #nowhere points to an anchor that this page does not have",
            ],
            [
                "brain/README.md:5",
                "the link ./logo.png points to a file that does not exist",
            ],
            [
                "brain/README.md:6",
                "the link ./missing.md points to a file that does not exist",
            ],
            [
                "brain/README.md:7",
                "the link ../guide.md points to a file that does not exist",
            ],
        ]);
    });

    it("checks the links after a fence opened on a list item line", async () => {
        const project = await createTemporaryDirectory();
        await writeFiles(project, {
            "docs/a.md":
                "1. ```sh\n   pnpm build\n   ```\n\n2. [no](gone.md) [no](#nope)\n",
            "docs/b.md":
                "[ok](#later)\n\n- ```sh\n  pnpm build\n  ```\n\n## Later\n",
        });
        const docsDirectory = path.join(project, "docs");
        const findings = await checkLinks({
            docsDirectory,
            docsPath: "docs",
            pathExists: createPathFinder(docsDirectory),
        });

        expect(findings.map(({ path: file, line }) => [file, line])).toEqual([
            ["a.md", 5],
            ["a.md", 5],
        ]);
    });
});
