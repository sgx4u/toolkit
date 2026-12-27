import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { readTree, runCommand, writeFiles } from "../../../test/cli-project.js";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { listImportedPackages } from "../../../test/list-imported-packages.js";

const modules = "brain/modules";
const brain = "docs/brain/README.md";
const bookmarks = `docs/${modules}/bookmarks/README.md`;
const auth = `docs/${modules}/api/auth/README.md`;

const readPage = (project: string, file: string): Promise<string> =>
    readFile(path.join(project, ...file.split("/")), "utf8");

/** The lines of a page that another version of it does not have. */
function newLines(before: string, after: string): string[] {
    const old = new Set(before.split("\n"));
    return after.split("\n").filter((line) => !old.has(line));
}

describe("codemap tasks", () => {
    it("changes nothing when the blocks are up to date", async () => {
        const project = await createDocsProject();
        const before = await readTree(project);
        expect(await runCommand(project, ["tasks"])).toEqual({
            exitCode: 0,
            stdout: "codemap tasks: 0 of 4 blocks updated.\n",
            stderr: "",
        });
        expect(await readTree(project)).toEqual(before);
    });

    it("moves the rows, the counts and the next marker when a task is done", async () => {
        const project = await createDocsProject();
        await editDoc(
            project,
            `${modules}/api/auth/T-001-api-keys.md`,
            (text) =>
                text
                    .replace("status: todo", "status: done")
                    .replace("pr: null", "pr: 2"),
        );
        await writeFile(
            path.join(project, "package.json"),
            '{"repository":"example/shelf"}',
        );
        const before = {
            brain: await readPage(project, brain),
            auth: await readPage(project, auth),
            bookmarks: await readPage(project, bookmarks),
        };

        expect((await runCommand(project, ["tasks"])).stdout).toBe(
            `codemap tasks: 3 of 4 blocks updated.\n    ${brain}\n    ${auth}\n    ${bookmarks}\n`,
        );

        const next = await readPage(project, brain);
        expect(
            newLines(before.brain, next).filter((line) => !line.includes("--")),
        ).toEqual([
            "`done 2 · todo 1 · cancelled 1 · ready 1`",
            expect.stringMatching(/^\| Task +\| Depends on/u),
            expect.stringMatching(
                /^\| \[bookmarks\/T-001\].*\| 🟢 ready · \*\*next\*\* \|$/u,
            ),
        ]);
        expect(
            newLines(before.bookmarks, await readPage(project, bookmarks)),
        ).toEqual([expect.stringMatching(/T-001.*🟢 ready +\|$/u)]);
        expect(await readPage(project, auth)).toContain(
            "✅ done · [#2](https://github.com/example/shelf/pull/2) |",
        );

        for (const file of [brain, auth, bookmarks]) {
            const text = await readPage(project, file);
            expect(text).not.toContain("\r");
            expect(
                await format(text, { parser: "markdown", tabWidth: 4 }),
            ).toBe(text);
        }

        expect((await runCommand(project, ["tasks"])).stdout).toBe(
            "codemap tasks: 0 of 4 blocks updated.\n",
        );
    });

    it("overwrites a hand edit inside a block and keeps every byte outside it", async () => {
        const project = await createDocsProject();
        const page = `${modules}/bookmarks/README.md`;
        await editDoc(project, page, (text) =>
            `${text}\n\nOdd   *spacing*\t\r\n`.replace("⬜ todo", "✅ done"),
        );
        const edited = await readPage(project, bookmarks);
        await runCommand(project, ["tasks"]);

        expect(await readPage(project, bookmarks)).toBe(
            edited.replace("✅ done", "⬜ todo"),
        );
    });

    it("names a page without markers and a task it cannot read, and writes nothing", async () => {
        const project = await createDocsProject();
        await editDoc(project, `${modules}/bookmarks/README.md`, (text) =>
            text.replace("<!-- END GENERATED tasks -->", ""),
        );
        await editDoc(
            project,
            `${modules}/api/auth/T-001-api-keys.md`,
            (text) => text.replace("status: todo", "status: started"),
        );
        const before = await readTree(project);

        expect(await runCommand(project, ["tasks"])).toEqual({
            exitCode: 1,
            stdout: "",
            stderr: [
                "codemap tasks: nothing was written, because the blocks cannot be made from these files:",
                `    docs/${modules}/api/auth/T-001-api-keys.md: "status" must be todo, done or cancelled, not "started"`,
                `    ${bookmarks}: there must be one <!-- BEGIN GENERATED tasks … --> marker and one <!-- END GENERATED tasks --> after it`,
                "",
            ].join("\n"),
        });
        expect(await readTree(project)).toEqual(before);
    });

    it.each<[string, Record<string, string>, string[]]>([
        [
            "a misnamed task file",
            { "bookmarks/T-2-Import.md": "# x\n" },
            [
                `docs/${modules}/bookmarks/T-2-Import.md: the file name is not T-<nnn>-<slug>.md, with three digits and a lowercase kebab-case slug`,
            ],
        ],
        [
            "a module folder without a README",
            { "bookmarks/notes/T-001-a.md": "# x\n" },
            [
                `docs/${modules}/bookmarks/notes: the module folder has no README.md`,
                `docs/${modules}/bookmarks/notes/T-001-a.md: there is no frontmatter`,
            ],
        ],
        [
            "a module under a folder without a README",
            { "loose/child/README.md": "# x\n" },
            [
                `docs/${modules}/loose: the module folder has no README.md`,
                `docs/${modules}/loose/child/README.md: there must be one <!-- BEGIN GENERATED tasks … --> marker and one <!-- END GENERATED tasks --> after it`,
            ],
        ],
    ])("writes nothing for %s", async (_, files, lines) => {
        const project = await createDocsProject();
        await writeFiles(path.join(project, "docs", "brain", "modules"), files);
        await editDoc(
            project,
            `${modules}/api/auth/T-001-api-keys.md`,
            (text) =>
                text
                    .replace("status: todo", "status: done")
                    .replace("pr: null", "pr: 2"),
        );
        const before = await readTree(project);

        expect(await runCommand(project, ["tasks"])).toEqual({
            exitCode: 1,
            stdout: "",
            stderr: `codemap tasks: nothing was written, because the blocks cannot be made from these files:\n${lines.map((line) => `    ${line}\n`).join("")}`,
        });
        expect(await readTree(project)).toEqual(before);
    });

    it("keeps a page with Windows line endings all Windows", async () => {
        const project = await createDocsProject();
        const page = `${modules}/bookmarks/README.md`;
        await editDoc(project, page, (text) =>
            text.replaceAll("\n", "\r\n").replace("⬜ todo", "✅ done"),
        );
        await runCommand(project, ["tasks"]);
        const first = await readPage(project, bookmarks);
        expect(first).toContain("⬜ todo");
        expect(first.replaceAll("\r\n", "")).not.toContain("\n");

        expect((await runCommand(project, ["tasks"])).stdout).toBe(
            "codemap tasks: 0 of 4 blocks updated.\n",
        );
        expect(await readPage(project, bookmarks)).toBe(first);
    });

    it("exits 2 for a bad argument or a folder without docs", async () => {
        const project = await createDocsProject();
        expect((await runCommand(project, ["tasks", "now"])).exitCode).toBe(2);

        const result = await runCommand(project, ["tasks", "--docs=nowhere"]);
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain(
            "codemap tasks: nowhere has no brain/ folder",
        );
        expect(
            (await runCommand(project, ["tasks", "--docs", "docs"])).exitCode,
        ).toBe(0);
    });

    it("never loads ts-morph", async () => {
        expect(
            await listImportedPackages(
                fileURLToPath(new URL("tasks-command.ts", import.meta.url)),
            ),
        ).toEqual(["@sgx4u/string", "yaml"]);
    });
});
