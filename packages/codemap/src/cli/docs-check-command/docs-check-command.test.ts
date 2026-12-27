import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { readTree, runCommand, writeFiles } from "../../../test/cli-project.js";
import {
    checkProjectDocs,
    createDocsProject,
    editDoc,
} from "../../../test/docs-project.js";
import { listImportedPackages } from "../../../test/list-imported-packages.js";

const modules = "brain/modules";
const doneTask = `${modules}/api/T-001-project-skeleton.md`;
const noFacts = "graph ids were not checked, because there are no facts yet";
const todoTask = `${modules}/api/auth/T-001-api-keys.md`;

describe("codemap docs-check", () => {
    it("exits 0 on the valid docs folder and writes nothing", async () => {
        const project = await createDocsProject();
        const before = await readTree(project);
        expect(await runCommand(project, ["docs-check"])).toEqual({
            exitCode: 0,
            stdout: `codemap docs-check: 0 findings.\n    Notice: ${noFacts}.\n`,
            stderr: "",
        });
        expect(await readTree(project)).toEqual(before);
    });

    it.each<[string, string, (text: string) => string, string]>([
        [
            "a missing key",
            todoTask,
            (text) => text.replace("created: 2026-12-01\n", ""),
            'the frontmatter key "created" is missing',
        ],
        [
            "an unknown status",
            todoTask,
            (text) => text.replace("status: todo", "status: in-progress"),
            '"status" must be todo, done or cancelled, not "in-progress"',
        ],
        [
            "a done task without a pull request",
            doneTask,
            (text) => text.replace(/pr: .*/u, "pr: null"),
            'a "done" task must name its pull request in "pr"',
        ],
        [
            "an id whose number is not the file's",
            todoTask,
            (text) => text.replace("id: api/auth/T-001", "id: api/auth/T-002"),
            '"id" must be "api/auth/T-001", not "api/auth/T-002"',
        ],
        [
            "an id that does not match the folder",
            `${modules}/api/auth/README.md`,
            (text) => text.replace("id: api/auth", "id: auth"),
            '"id" must be "api/auth", not "auth"',
        ],
        [
            "a bad date",
            todoTask,
            (text) =>
                text.replace("created: 2026-12-01", "created: 2026-02-30"),
            '"created" must be a date written YYYY-MM-DD, not "2026-02-30"',
        ],
        [
            "no frontmatter",
            "brain/product.md",
            (text) => text.replace(/^---[\s\S]*?\n---\n/u, ""),
            "there is no frontmatter",
        ],
    ])(
        "names the file and the problem for %s",
        async (_, file, edit, message) => {
            const project = await createDocsProject();
            await editDoc(project, file, edit);
            const { exitCode, findings } = await checkProjectDocs(project);
            expect(exitCode).toBe(1);
            expect(findings).toContain(`${file}: ${message}`);
        },
    );

    it.each<[string, string, (text: string) => string, string]>([
        [
            "a malformed decision id",
            "brain/product.md",
            (text) => text.replace('id="d-003"', 'id="d-3"'),
            'the decision heading is not <h3 id="d-<nnn>"> with three digits and the same D-<nnn> in its text',
        ],
        [
            "a repeated decision number",
            "brain/product.md",
            (text) =>
                text
                    .replace('id="d-003"', 'id="d-001"')
                    .replace("D-003 ·", "D-001 ·"),
            "the number D-001 is used twice",
        ],
        [
            "a question without a marker",
            `${modules}/api/auth/README.md`,
            (text) => text.replace("- 🟠 **Q-001", "- **Q-001"),
            "the open question does not start with 🟠 or ✅ and a bold Q-<nnn> with three digits",
        ],
        [
            "a repeated question number",
            `${modules}/api/auth/README.md`,
            (text) => text.replace("Q-002", "Q-001"),
            "the number Q-001 is used twice",
        ],
    ])("names the line too for %s", async (_, file, edit, message) => {
        const project = await createDocsProject();
        await editDoc(project, file, edit);
        const { exitCode, findings } = await checkProjectDocs(project);
        expect(exitCode).toBe(1);
        expect(
            findings.map((finding) => finding.replace(/:\d+:/u, ":<line>:")),
        ).toContain(`${file}:<line>: ${message}`);
    });

    it.each<[string, string, (text: string) => string, string]>([
        [
            "a missing dependency",
            todoTask,
            (text) => text.replace("[api/T-001]", "[api/T-009]"),
            '"depends_on" names api/T-009, and there is no such task',
        ],
        [
            "a link to nothing",
            todoTask,
            (text) => text.replace("- brain/product.md", "- brain/Product.md"),
            '"links" names brain/Product.md, which does not exist in the docs folder',
        ],
        [
            "a status badge that does not match",
            todoTask,
            (text) =>
                text.replace("STATUS_-_TODO-6b7280", "STATUS_-_DONE-16a34a"),
            'the status badge must be "STATUS_-_TODO", not "STATUS_-_DONE"',
        ],
        [
            "a module badge that names another module",
            todoTask,
            (text) => text.replace("API_AUTH", "BOOKMARKS"),
            'the module badge must be "API_AUTH", not "BOOKMARKS"',
        ],
        [
            "an id badge with another number",
            todoTask,
            (text) => text.replace("T--001", "T--002"),
            'the id badge must be "T--001", not "T--002"',
        ],
        [
            "a decision badge that differs from its line",
            `${modules}/bookmarks/README.md`,
            (text) => text.replace("STATUS_-_PROPOSED", "STATUS_-_ACCEPTED"),
            'D-001 has the status badge "accepted", and its status line says "proposed"',
        ],
        [
            "a superseded decision its successor does not name",
            "brain/product.md",
            (text) => text.replace(" · supersedes [D-001](#d-001)", ""),
            "D-001 is superseded by brain/product.md#d-003, which does not say it supersedes D-001",
        ],
    ])("checks references and badges: %s", async (_, file, edit, message) => {
        const project = await createDocsProject();
        await editDoc(project, file, edit);
        // Without this, a changed task also makes the generated blocks out of date.
        await runCommand(project, ["tasks"]);
        const { exitCode, findings } = await checkProjectDocs(project);

        expect(exitCode).toBe(1);
        expect(
            findings.map((finding) => finding.replace(/:\d+:/u, ":")),
        ).toEqual([`${file}: ${message}`]);
    });

    it("repeats --docs in the command it suggests", async () => {
        const project = await createDocsProject();
        await editDoc(project, `${modules}/bookmarks/README.md`, (text) =>
            text.replace(": Import a file ", ": Import files  "),
        );

        const { stdout } = await runCommand(project, [
            "docs-check",
            "--docs",
            "docs",
        ]);

        expect(stdout).toContain("; run codemap tasks --docs docs\n");
    });

    it("fails on an out-of-date block with a diff, an unlisted module and an unlisted chapter", async () => {
        const project = await createDocsProject();
        await editDoc(project, `${modules}/bookmarks/README.md`, (text) =>
            text.replace(": Import a file ", ": Import files  "),
        );
        await editDoc(project, `${modules}/api/README.md`, (text) =>
            text.replace("./auth/README.md", "./auth/"),
        );
        await editDoc(project, "project/README.md", (text) =>
            text.replace("./02-how-it-works.md", "./02.md"),
        );
        const { exitCode, findings, result } = await checkProjectDocs(project);

        expect(exitCode).toBe(1);
        expect(findings).toEqual([
            `${modules}/api/README.md: the Sub-modules list does not link the module api/auth`,
            `${modules}/bookmarks/README.md:21: the generated block "tasks" is out of date at bookmarks/T-002; run codemap tasks`,
            "project/README.md: the reading order does not link the chapter 02-how-it-works.md",
            "project/README.md:6: the link ./02.md points to a file that does not exist",
        ]);
        expect(result.stdout).toContain(
            "\n        -| [bookmarks/T-002](./T-002-import-a-file.md): Import files |",
        );
    });

    it("does not look at badge colours", async () => {
        const project = await createDocsProject();
        await editDoc(project, todoTask, (text) =>
            text.replace("STATUS_-_TODO-6b7280", "STATUS_-_TODO-ff0000"),
        );
        expect((await checkProjectDocs(project)).findings).toEqual([]);
    });

    it("checks graph ids against the facts and notes once there are any", async () => {
        const project = await createDocsProject();
        const facts = {
            schema: 1,
            file: "src/api/api.ts",
            generatedBy: "@sgx4u/codemap",
            nodes: [],
            edges: [],
        };
        await writeFiles(project, {
            "docs/graph/facts/src/api/api.ts.json": JSON.stringify(facts),
        });
        const missing = `${modules}/bookmarks/README.md: "graph" names dir:src/bookmarks, which is in neither the facts nor the notes`;
        const { findings, result } = await checkProjectDocs(project);

        expect(findings).toEqual([missing]);
        expect(result.stdout).not.toContain("Notice");

        await writeFiles(project, {
            "docs/graph/notes/_folders/src/bookmarks.yml":
                "schema: 1\nsummary: Keeps the bookmarks.\n",
        });
        expect((await checkProjectDocs(project)).findings).toEqual([]);
    });

    it("uses the code map beside the folder --docs names, not the project's config", async () => {
        const project = await createDocsProject();
        await writeFiles(project, { "docs/graph/codemap.config.json": "{" });
        expect((await runCommand(project, ["docs-check"])).exitCode).toBe(2);

        await rename(path.join(project, "docs"), path.join(project, "manual"));
        await writeFiles(project, { "docs/graph/codemap.config.json": "{" });
        await rm(path.join(project, "manual", "graph", "codemap.config.json"));
        expect(
            (await runCommand(project, ["docs-check", "--docs", "manual"]))
                .exitCode,
        ).toBe(0);
    });

    it("uses the config --config names, also with --docs", async () => {
        const project = await createDocsProject();
        await writeFiles(project, { "map/codemap.config.json": "{" });
        const { exitCode, stderr } = await runCommand(project, [
            "docs-check",
            "--docs",
            "docs",
            "--config",
            "map/codemap.config.json",
        ]);

        expect(exitCode).toBe(2);
        expect(stderr).toContain(path.join("map", "codemap.config.json"));
    });

    it("reads links that start with / from the repository root, for a docs folder inside a package", async () => {
        const project = await createDocsProject();
        await editDoc(project, "brain/README.md", (text) =>
            // The hand-written list only: the block below it is generated.
            text.replace(
                /^(\d\. .*?\]\()\.\/modules\//gmu,
                "$1/packages/web/docs/brain/modules/",
            ),
        );
        await editDoc(
            project,
            "brain/product.md",
            (text) => `${text}\n[code](/src/a.ts) [no](/src/b.ts)\n`,
        );
        await writeFiles(project, { ".git/HEAD": "", "src/a.ts": "" });
        await mkdir(path.join(project, "packages", "web"), { recursive: true });
        await rename(
            path.join(project, "docs"),
            path.join(project, "packages", "web", "docs"),
        );
        const { stdout } = await runCommand(project, [
            "docs-check",
            "--docs",
            "packages/web/docs",
        ]);

        expect(stdout).toContain("codemap docs-check: 1 finding.\n");
        expect(stdout).toContain(
            "the link /src/b.ts points to a file that does not exist",
        );
    });

    it("reports two files with one id, a file name that is no task, and a folder without a README", async () => {
        const project = await createDocsProject();
        const folder = path.join(project, "docs", "brain", "modules");
        const task = path.join(folder, "bookmarks", "T-001-save-a-bookmark.md");
        await writeFile(
            path.join(folder, "bookmarks", "T-001-second.md"),
            await readFile(task, "utf8"),
        );
        await rename(
            path.join(folder, "bookmarks", "T-002-import-a-file.md"),
            path.join(folder, "bookmarks", "T-2-Import.md"),
        );
        await mkdir(path.join(folder, "Empty_One"));
        await rm(path.join(project, "docs", "brain", "product.md"));
        const { findings } = await checkProjectDocs(project);

        expect(findings).toEqual(
            expect.arrayContaining([
                "brain/product.md: the file is missing",
                `${modules}/Empty_One: the module folder "Empty_One" is not lowercase kebab-case`,
                `${modules}/Empty_One: the module folder has no README.md`,
                `${modules}/bookmarks/T-001-second.md: the id "bookmarks/T-001" is already used by ${modules}/bookmarks/T-001-save-a-bookmark.md`,
                `${modules}/bookmarks/T-2-Import.md: the file name is not T-<nnn>-<slug>.md, with three digits and a lowercase kebab-case slug`,
            ]),
        );
    });

    it("reads the folder --docs names, and exits 2 when it holds no docs", async () => {
        const project = await createDocsProject();
        await rename(path.join(project, "docs"), path.join(project, "manual"));
        for (const argv of [["--docs", "manual"], ["--docs=manual"]]) {
            expect(
                (await runCommand(project, ["docs-check", ...argv])).exitCode,
            ).toBe(0);
        }

        expect(
            await runCommand(project, ["docs-check", "--docs", "nowhere"]),
        ).toEqual({
            exitCode: 2,
            stdout: "",
            stderr: "codemap docs-check: nowhere has no brain/ folder, so it holds no docs. Name the docs folder with --docs <folder>.\n",
        });

        for (const argv of [
            ["--docs"],
            ["--docs="],
            ["x"],
            ["--docs", "a", "b"],
        ]) {
            const result = await runCommand(project, ["docs-check", ...argv]);
            expect(result.exitCode).toBe(2);
            expect(result.stderr).toContain("unexpected arguments");
        }
    });

    it("never loads ts-morph or Cytoscape", async () => {
        const entry = fileURLToPath(
            new URL("docs-check-command.ts", import.meta.url),
        );
        expect(await listImportedPackages(entry)).toEqual([
            "yaml",
            "zod",
            "@sgx4u/object",
            "@sgx4u/markdown",
            "@sgx4u/code",
            "@sgx4u/string",
        ]);
        // The same walk does find ts-morph where it is used.
        expect(
            await listImportedPackages(
                fileURLToPath(
                    new URL(
                        "../load-commands/load-commands.ts",
                        import.meta.url,
                    ),
                ),
            ),
        ).toContain("ts-morph");
    });
});
