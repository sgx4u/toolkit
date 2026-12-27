import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { readDocs } from "../read-docs/read-docs.js";
import { checkGeneratedBlocks } from "./check-generated-blocks.js";

const brain = "brain/README.md";
const bookmarks = "brain/modules/bookmarks/README.md";

async function check(
    file: string,
    edit: (text: string) => string,
): Promise<DocsFindingType[]> {
    const project = await createDocsProject();
    await editDoc(project, file, edit);
    const { docs } = await readDocs(path.join(project, "docs"));
    return checkGeneratedBlocks({ docs, repositoryUrl: undefined });
}

const rows = /(\| \[bookmarks\/T-001\].*\n)(\| \[bookmarks\/T-002\].*\n)/u;

describe("checkGeneratedBlocks", () => {
    it.each<[string, (text: string) => string, string]>([
        [
            "a status icon that differs",
            (text) => text.replace("⬜ todo     ", "✅ done     "),
            "bookmarks/T-001",
        ],
        [
            "a missing row",
            (text) => text.replace(rows, "$1"),
            "bookmarks/T-002",
        ],
        [
            "an extra row",
            (text) =>
                text.replace(
                    rows,
                    "$1$2| [bookmarks/T-003](./T-003-x.md): X | — | ⬜ todo |\n",
                ),
            "bookmarks/T-003",
        ],
        [
            "a wrong dependency",
            (text) => text.replace("| bookmarks/T-001 |", "| api/T-001 |"),
            "bookmarks/T-002",
        ],
        [
            "a row out of order",
            (text) => text.replace(rows, "$2$1"),
            "bookmarks/T-002",
        ],
    ])("names the task of %s", async (_, edit, id) => {
        const findings = await check(bookmarks, edit);
        expect(findings).toHaveLength(1);
        expect(findings[0]).toMatchObject({
            path: bookmarks,
            line: 21,
            message: `the generated block "tasks" is out of date at ${id}; run codemap tasks`,
        });
    });

    it("shows a unified diff of the file and the block", async () => {
        const [finding] = await check(bookmarks, (text) =>
            text.replace("⬜ todo     ", "✅ done     "),
        );
        expect(finding?.details).toEqual([
            `--- ${bookmarks} (tasks)`,
            "+++ codemap tasks",
            "@@ -4,3 +4,3 @@",
            " | --- | --- | --- |",
            "-| [bookmarks/T-001](./T-001-save-a-bookmark.md): Save a bookmark | api/auth/T-001 | ✅ done |",
            "+| [bookmarks/T-001](./T-001-save-a-bookmark.md): Save a bookmark | api/auth/T-001 | ⬜ todo |",
            " | [bookmarks/T-002](./T-002-import-a-file.md): Import a file | bookmarks/T-001 | ⛔️ cancelled |",
        ]);
    });

    it("reports a Next up list that names a blocked task or skips the first ready one", async () => {
        for (const edit of [
            (text: string) =>
                text.replace(
                    "| 🟢 ready · **next** |\n",
                    "| 🟢 ready · **next** |\n| [bookmarks/T-001](./modules/bookmarks/T-001-save-a-bookmark.md): Save a bookmark | api/auth/T-001 | 🟢 ready |\n",
                ),
            (text: string) => text.replace(/\| \[api\/auth\/T-001\].*\n/u, ""),
        ]) {
            const findings = await check(brain, edit);
            expect(findings.map(({ path: file }) => file)).toEqual([brain]);
            expect(findings[0]?.message).toContain('block "next-up"');
        }
    });

    it("says when only the spacing differs", async () => {
        const [finding] = await check(bookmarks, (text) =>
            text.replace(": Import a file     |", ": Import a file |"),
        );
        expect(finding).toEqual({
            path: bookmarks,
            line: 21,
            message:
                'the generated block "tasks" is out of date in its spacing only; run codemap tasks',
        });
    });

    it.each<[string, (text: string) => string]>([
        ["missing", (text) => text.replace("<!-- END GENERATED tasks -->", "")],
        ["repeated", (text) => `${text}<!-- END GENERATED tasks -->\n`],
    ])("names the file of a %s marker", async (_, edit) => {
        expect(await check(bookmarks, edit)).toEqual([
            {
                path: bookmarks,
                message:
                    "there must be one <!-- BEGIN GENERATED tasks … --> marker and one <!-- END GENERATED tasks --> after it",
            },
        ]);
    });

    it("does not look outside the markers", async () => {
        expect(
            await check(
                bookmarks,
                (text) => `${text}\n⬜ todo bookmarks/T-009\n`,
            ),
        ).toEqual([]);
    });

    it("compares no block while a task cannot be read", async () => {
        expect(
            await check(
                "brain/modules/bookmarks/T-001-save-a-bookmark.md",
                (text) => text.replace("status: todo", "status: started"),
            ),
        ).toEqual([]);
    });
});
