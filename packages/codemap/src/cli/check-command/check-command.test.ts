import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { runCli } from "../run-cli/run-cli.js";

type RunResultType = { exitCode: number; stdout: string; stderr: string };

async function run(
    cwd: string,
    argv: readonly string[],
): Promise<RunResultType> {
    const output = { stdout: "", stderr: "" };
    const exitCode = await runCli({
        argv: [...argv],
        stdout: { write: (text: string) => (output.stdout += text) },
        stderr: { write: (text: string) => (output.stderr += text) },
        cwd,
    });
    return { exitCode, ...output };
}

async function writeFiles(
    directory: string,
    files: Readonly<Record<string, string>>,
): Promise<void> {
    for (const [file, text] of Object.entries(files)) {
        const filePath = path.join(directory, ...file.split("/"));
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, text);
    }
}

/** Every file under a folder by relative path, with its text. */
async function readTree(directory: string): Promise<Record<string, string>> {
    const files: Record<string, string> = {};
    for (const entry of await readdir(directory, {
        recursive: true,
        withFileTypes: true,
    })) {
        if (entry.isFile()) {
            const filePath = path.join(entry.parentPath, entry.name);
            files[path.relative(directory, filePath)] = await readFile(
                filePath,
                "utf8",
            );
        }
    }
    return files;
}

const priceSource =
    "export function withTax(price: number): number {\n    return price * 1.2;\n}\n";

/** A project whose facts and notes are up to date, every summary filled. */
async function createCleanProject(): Promise<string> {
    const project = await createTemporaryDirectory();
    await writeFiles(project, {
        "tsconfig.json": JSON.stringify({
            compilerOptions: { strict: true, target: "ES2022" },
            include: ["src"],
        }),
        "docs/graph/codemap.config.json": JSON.stringify({
            schema: 1,
            root: "../..",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:demo", name: "demo", path: "." }],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        }),
        "src/price.ts": priceSource,
    });
    await updateAndFillNotes(project);
    return project;
}

/** Runs `update`, then gives every empty summary a sentence, as an agent would. */
async function updateAndFillNotes(project: string): Promise<void> {
    expect((await run(project, ["update"])).exitCode).toBe(0);
    const notes = notesDirectory(project);
    for (const [file, text] of Object.entries(await readTree(notes))) {
        await writeFile(
            path.join(notes, file),
            text.replaceAll(/^( *)summary:$/gmu, "$1summary: Filled in."),
        );
    }
}

function notesDirectory(project: string): string {
    return path.join(project, "docs", "graph", "notes");
}

function factsDirectory(project: string): string {
    return path.join(project, "docs", "graph", "facts");
}

/** The current hashes of a node of `src/price.ts`, from its facts file. */
async function readHashes(
    project: string,
    id: string,
): Promise<{ factsHash: string; bodyHash: string }> {
    const facts = JSON.parse(
        await readFile(
            path.join(factsDirectory(project), "src", "price.ts.json"),
            "utf8",
        ),
    ) as { nodes: Array<{ id: string; factsHash: string; bodyHash: string }> };
    const node = facts.nodes.find((candidate) => candidate.id === id);
    if (node === undefined) {
        throw new Error(`no node ${id}`);
    }
    return node;
}

/** Writes `src/price.ts`'s notes with a reviewed note on one declaration. */
async function writePriceNotes(
    project: string,
    id: string,
    reviewed: string,
): Promise<void> {
    await writeFiles(notesDirectory(project), {
        "src/price.ts.yml": [
            "schema: 1",
            "file:",
            "    summary: Prices with tax.",
            "nodes:",
            `    "${id}":`,
            "        summary: Adds the tax to a price.",
            `        reviewed: { ${reviewed} }`,
            "",
        ].join("\n"),
    });
}

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("codemap check", () => {
    it("prints only a one-line summary and exits 0 for a clean map, writing nothing", async () => {
        const project = await createCleanProject();
        const before = await readTree(path.join(project, "docs"));
        expect(await run(project, ["check", "--strict"])).toEqual({
            exitCode: 0,
            stdout: "codemap check: 0 errors, 0 warnings.\n",
            stderr: "",
        });
        expect(await readTree(path.join(project, "docs"))).toEqual(before);
    });

    it("reports drift for a changed, a missing and a leftover facts file, without fixing it", async () => {
        const project = await createCleanProject();
        await writeFiles(project, {
            "src/price.ts": priceSource.replace("1.2", "1.25"),
            "src/cart.ts": "export const empty = 0;\n",
        });
        const priceFacts = path.join(
            factsDirectory(project),
            "src",
            "price.ts.json",
        );
        await writeFile(
            path.join(factsDirectory(project), "src", "gone.ts.json"),
            await readFile(priceFacts, "utf8"),
        );
        const before = await readTree(path.join(project, "docs"));

        const result = await run(project, ["check"]);
        expect(result.exitCode).toBe(1);
        expect(result.stdout.split("\n").slice(0, 4)).toEqual([
            "codemap check: 5 errors, 0 warnings.",
            "    error    drift    src/cart.ts (facts file missing)",
            "    error    drift    src/gone.ts (no source file)",
            "    error    drift    src/price.ts (facts file differs)",
        ]);
        expect(await readTree(path.join(project, "docs"))).toEqual(before);
    });

    it("reports a missing note and an orphan as errors", async () => {
        const project = await createCleanProject();
        await writeFiles(project, {
            "src/price.ts": `${priceSource}\nexport function discount(price: number): number {\n    return price / 2;\n}\n`,
        });
        await run(project, ["update"]);
        await writeFiles(notesDirectory(project), {
            "src/old.ts.yml": "schema: 1\nfile:\n    summary: Gone.\n",
        });
        expect(await run(project, ["check"])).toEqual({
            exitCode: 1,
            stdout: [
                "codemap check: 2 errors, 0 warnings.",
                "    error    missing  src/price.ts#discount (empty summary)",
                "    error    orphan   src/old.ts (source file deleted)",
                "",
            ].join("\n"),
            stderr: "",
        });
    });

    it("warns for a body-only change and exits 0, unless --strict", async () => {
        const project = await createCleanProject();
        const { factsHash, bodyHash } = await readHashes(
            project,
            "src/price.ts#withTax",
        );
        await writePriceNotes(
            project,
            "src/price.ts#withTax",
            `body: ${bodyHash}, facts: ${factsHash}`,
        );
        await writeFiles(project, {
            "src/price.ts": priceSource.replace("1.2", "1.25"),
        });
        await run(project, ["update"]);

        const lenient = await run(project, ["check"]);
        expect(lenient).toEqual({
            exitCode: 0,
            stdout: [
                "codemap check: 0 errors, 1 warning.",
                "    warning  stale    src/price.ts#withTax (body changed)",
                "",
            ].join("\n"),
            stderr: "",
        });
        const strict = await run(project, ["check", "--strict"]);
        expect(strict.exitCode).toBe(1);
        expect(strict.stdout).toContain(
            "codemap check: 1 error, 0 warnings.\n    error    stale    src/price.ts#withTax (body changed)\n",
        );
    });

    it("fails for a signature change, and follows the config's staleness settings", async () => {
        const project = await createCleanProject();
        const { factsHash, bodyHash } = await readHashes(
            project,
            "src/price.ts#withTax",
        );
        await writePriceNotes(
            project,
            "src/price.ts#withTax",
            `body: ${bodyHash}, facts: ${factsHash}`,
        );
        await writeFiles(project, {
            "src/price.ts": priceSource.replace(
                "price: number)",
                "price: bigint | number)",
            ),
        });
        await run(project, ["update"]);

        expect(await run(project, ["check"])).toEqual({
            exitCode: 1,
            stdout: [
                "codemap check: 1 error, 0 warnings.",
                "    error    stale    src/price.ts#withTax (facts changed)",
                "",
            ].join("\n"),
            stderr: "",
        });

        const configPath = path.join(
            project,
            "docs",
            "graph",
            "codemap.config.json",
        );
        const config = JSON.parse(await readFile(configPath, "utf8")) as object;
        await writeFile(
            configPath,
            JSON.stringify({ ...config, staleness: { facts: "warning" } }),
        );
        expect((await run(project, ["check"])).exitCode).toBe(0);
    });

    it("reports a renamed function as one likely rename instead of a missing note and an orphan", async () => {
        const project = await createCleanProject();
        const { bodyHash } = await readHashes(project, "src/price.ts#withTax");
        await writePriceNotes(
            project,
            "src/price.ts#withTax",
            `body: ${bodyHash}`,
        );
        await writeFiles(project, {
            "src/price.ts": priceSource.replace("withTax", "addTax"),
        });
        await run(project, ["update"]);

        expect(await run(project, ["check"])).toEqual({
            exitCode: 1,
            stdout: [
                "codemap check: 1 error, 0 warnings.",
                "    error    rename   src/price.ts#addTax (likely renamed from src/price.ts#withTax)",
                "",
            ].join("\n"),
            stderr: "",
        });
    });

    it("prints a Markdown table and appends it to GITHUB_STEP_SUMMARY", async () => {
        const project = await createCleanProject();
        await rm(path.join(notesDirectory(project), "_project.yml"));
        await writeFiles(notesDirectory(project), {
            "src/old.ts.yml": "schema: 1\n",
        });
        const summaryFile = path.join(project, "summary.md");
        await writeFile(summaryFile, "Earlier step.\n");
        vi.stubEnv("GITHUB_STEP_SUMMARY", summaryFile);

        const markdown = [
            "## codemap check",
            "",
            "2 errors, 0 warnings.",
            "",
            "| Severity | Finding | Id | Reason |",
            "| -------- | ------- | -- | ------ |",
            "| error | missing | `project:root` | no note |",
            "| error | orphan | `src/old.ts` | source file deleted |",
            "",
        ].join("\n");
        expect(await run(project, ["check", "--format", "markdown"])).toEqual({
            exitCode: 1,
            stdout: markdown,
            stderr: "",
        });
        expect(await readFile(summaryFile, "utf8")).toBe(
            `Earlier step.\n${markdown}`,
        );

        vi.stubEnv("GITHUB_STEP_SUMMARY", "");
        expect((await run(project, ["check", "--format=text"])).stdout).toBe(
            "codemap check: 2 errors, 0 warnings.\n    error    missing  project:root (no note)\n    error    orphan   src/old.ts (source file deleted)\n",
        );
        expect(await readFile(summaryFile, "utf8")).toBe(
            `Earlier step.\n${markdown}`,
        );
    });

    it("exits 2 for an unknown argument or format, and for a notes file that is not YAML", async () => {
        const project = await createCleanProject();
        for (const [argv, message] of [
            [["--fix"], 'unexpected argument "--fix"'],
            [["--format"], '--format must be "text" or "markdown".'],
            [["--format=json"], '--format must be "text" or "markdown".'],
        ] as const) {
            const result = await run(project, ["check", ...argv]);
            expect(result.exitCode).toBe(2);
            expect(result.stderr).toContain(`codemap check: ${message}`);
            expect(result.stdout).toBe("");
        }
        await writeFiles(notesDirectory(project), {
            "src/price.ts.yml": "schema: [1\n",
        });
        const broken = await run(project, ["check"]);
        expect(broken.exitCode).toBe(2);
        expect(broken.stderr).toMatch(/price\.ts\.yml is not valid YAML/u);
    });
});
