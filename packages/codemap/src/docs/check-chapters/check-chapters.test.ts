import { mkdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { checkChapters } from "./check-chapters.js";

async function check(files: Record<string, string>): Promise<string[]> {
    const docs = await createTemporaryDirectory();
    await writeFiles(docs, files);
    return (await checkChapters({ docsDirectory: docs, docsPath: "docs" })).map(
        ({ path: file, message }) => `${file}: ${message}`,
    );
}

function manual(...chapters: string[]): string {
    return [
        '<h2 id="reading-order">Reading order</h2>',
        ...chapters.map((name) => `1. [${name}](./${name})`),
        '<h2 id="after">After</h2>',
        "[glossary](../glossary.md)",
    ].join("\n");
}

describe("checkChapters", () => {
    it("is fine without a manual, and with a complete one", async () => {
        expect(await check({ "brain/README.md": "" })).toEqual([]);
        expect(
            await check({
                "project/README.md": `${manual("01-a.md")}\n[shelf](./shelf/README.md)`,
                "project/01-a.md": "",
                "project/shelf/README.md": manual("01-a.md", "02-b.md"),
                "project/shelf/01-a.md": "",
                "project/shelf/02-b.md": "",
                "project/images/a.svg": "",
                "project/_drafts/x.md": "",
            }),
        ).toEqual([]);
    });

    it("reads a README that starts with a byte order mark", async () => {
        expect(
            await check({
                "project/README.md": `\uFEFF${manual("01-a.md")}`,
                "project/01-a.md": "",
            }),
        ).toEqual([]);
    });

    it("reports a gap once, and a name that is no chapter", async () => {
        expect(
            await check({
                "project/README.md": manual(
                    "01-a.md",
                    "02-b.md",
                    "04-d.md",
                    "05-e.md",
                ),
                "project/01-a.md": "",
                "project/02-b.md": "",
                "project/04-d.md": "",
                "project/05-e.md": "",
                "project/notes.md": "",
            }),
        ).toEqual([
            "project/notes.md: the chapter's file name is not <nn>-<title>.md",
            "project/04-d.md: the chapter must be number 03; chapters are numbered from 01, without gaps or repeats",
        ]);
    });

    it("reports a chapter missing from the reading order, and a wrong order", async () => {
        const chapters = { "project/01-a.md": "", "project/02-b.md": "" };
        expect(
            await check({
                ...chapters,
                "project/README.md": `${manual("01-a.md")}\n[b](./02-b.md)`,
            }),
        ).toEqual([
            "project/README.md: the reading order does not link the chapter 02-b.md",
        ]);
        expect(
            await check({
                ...chapters,
                "project/README.md": manual("02-b.md", "01-a.md"),
            }),
        ).toEqual([
            "project/README.md: the reading order links the chapters out of order",
        ]);
        expect(
            await check({ "project/README.md": "", "project/01-a.md": "" }),
        ).toEqual([
            "project/README.md: the reading order does not link the chapter 01-a.md",
        ]);
    });

    it("reports a package manual that is not linked, and a missing README", async () => {
        expect(
            await check({
                "project/README.md": manual(),
                "project/shelf/01-a.md": "",
            }),
        ).toEqual([
            "project/shelf/README.md: the file is missing",
            "project/README.md: the manual project/shelf/ is not linked; link its README.md",
        ]);

        const docs = await createTemporaryDirectory();
        await mkdir(path.join(docs, "project"));
        expect(
            await checkChapters({ docsDirectory: docs, docsPath: "docs" }),
        ).toEqual([
            { path: "project/README.md", message: "the file is missing" },
        ]);
    });
});
