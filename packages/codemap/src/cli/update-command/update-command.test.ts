import { createCliProject, runCommand } from "../../../test/cli-project.js";
import prettierConfig from "@sgx4u/prettier-config";
import {
    cp,
    mkdir,
    readdir,
    readFile,
    rename,
    rm,
    writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { runCli } from "../run-cli/run-cli.js";
import { runUpdateCommand } from "./update-command.js";

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
);
const shelfNotes = fileURLToPath(
    new URL("../../../test/fixtures/shelf-notes/", import.meta.url),
);

type CapturedOutputType = { text: string; write: (chunk: string) => void };

function captureOutput(): CapturedOutputType {
    const output = {
        text: "",
        write(chunk: string): void {
            output.text += chunk;
        },
    };
    return output;
}

async function runUpdate(
    cwd: string,
    argv: readonly string[] = ["update"],
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
    const stdout = captureOutput();
    const stderr = captureOutput();
    const exitCode = await runCli({ argv: [...argv], stdout, stderr, cwd });
    return { exitCode, stdout: stdout.text, stderr: stderr.text };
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

function configText(overrides: Record<string, unknown> = {}): string {
    return JSON.stringify({
        schema: 1,
        root: "../..",
        tsconfig: "tsconfig.json",
        packages: [{ id: "pkg:demo", name: "demo", path: "." }],
        include: ["src/**/*.ts"],
        exclude: [],
        out: { facts: "facts", notes: "notes", view: "view" },
        ...overrides,
    });
}

async function createDemoProject(): Promise<string> {
    const directory = await createTemporaryDirectory();
    await writeFiles(directory, {
        "tsconfig.json": JSON.stringify({
            compilerOptions: {
                strict: true,
                target: "ES2022",
                lib: ["ES2022"],
            },
            include: ["src"],
        }),
        "docs/graph/codemap.config.json": configText(),
        "src/price.ts":
            "export function withTax(price: number): number {\n    return price * 1.2;\n}\n",
        "src/cart/cart.ts":
            'import { withTax } from "../price";\n\nexport const total = (prices: number[]): number =>\n    prices.reduce((sum, price) => sum + withTax(price), 0);\n',
    });
    return directory;
}

async function readFactsFiles(
    factsDirectory: string,
): Promise<Record<string, string>> {
    const entries = await readdir(factsDirectory, {
        recursive: true,
        withFileTypes: true,
    });
    const files: Record<string, string> = {};
    for (const entry of entries.filter((candidate) => candidate.isFile())) {
        const filePath = path.join(entry.parentPath, entry.name);
        const relative = path
            .relative(factsDirectory, filePath)
            .split(path.sep)
            .join("/");
        files[relative] = await readFile(filePath, "utf8");
    }
    return Object.fromEntries(
        Object.entries(files).sort(([left], [right]) =>
            left < right ? -1 : 1,
        ),
    );
}

describe("codemap update", () => {
    it("exits 2 with a one-line message when a file cannot be written", async () => {
        const project = await createDemoProject();
        await writeFiles(project, { "package.json": "{}" });
        await writeFiles(project, {
            "docs/graph/codemap.config.json": configText({
                out: {
                    facts: "../../package.json",
                    notes: "notes",
                    view: "view",
                },
            }),
        });

        const result = await runUpdate(project);

        expect(result.exitCode).toBe(2);
        expect(result.stdout).toBe("");
        expect(result.stderr).toMatch(/^codemap: .+\n$/u);
        expect(result.stderr.trimEnd()).not.toContain("\n");
    });

    it("writes one facts file per source file, then leaves every byte alone on a second run", async () => {
        const project = await createDemoProject();
        const factsDirectory = path.join(project, "docs", "graph", "facts");

        const lists = [
            "missing (7):",
            "    dir:src (empty summary)",
            "    dir:src/cart (empty summary)",
            "    project:root (empty summary)",
            "    src/cart/cart.ts (empty summary)",
            "    src/cart/cart.ts#total (empty summary)",
            "    src/price.ts (empty summary)",
            "    src/price.ts#withTax (empty summary)",
            "stale (0):",
            "orphan (0):",
        ];

        expect(await runUpdate(project)).toEqual({
            exitCode: 0,
            stdout: [
                "codemap update: 2 facts files, 2 written, 0 kept, 0 removed.",
                "codemap update: 5 notes files, 5 written, 0 kept.",
                ...lists,
                "",
            ].join("\n"),
            stderr: "",
        });

        const first = await readFactsFiles(factsDirectory);
        expect(Object.keys(first)).toEqual([
            "src/cart/cart.ts.json",
            "src/price.ts.json",
        ]);
        expect(JSON.parse(first["src/price.ts.json"] ?? "")).toMatchObject({
            schema: 1,
            generatedBy: "@sgx4u/codemap",
            file: "src/price.ts",
            edges: [],
        });

        expect((await runUpdate(project)).stdout).toBe(
            [
                "codemap update: 2 facts files, 0 written, 2 kept, 0 removed.",
                "codemap update: 5 notes files, 0 written, 5 kept.",
                ...lists,
                "",
            ].join("\n"),
        );
        expect(await readFactsFiles(factsDirectory)).toEqual(first);
    });

    it("removes the facts file of a deleted source file on the next run", async () => {
        const project = await createDemoProject();
        const factsDirectory = path.join(project, "docs", "graph", "facts");
        await runUpdate(project);
        await rm(path.join(project, "src", "cart"), { recursive: true });

        expect((await runUpdate(project)).stdout.split("\n")[0]).toBe(
            "codemap update: 1 facts files, 0 written, 1 kept, 1 removed.",
        );
        expect(Object.keys(await readFactsFiles(factsDirectory))).toEqual([
            "src/price.ts.json",
        ]);
    });

    it("keeps a facts file when only comments and blank lines change, and rewrites it when code changes", async () => {
        const project = await createDemoProject();
        await runUpdate(project);
        await writeFiles(project, {
            "src/cart/cart.ts":
                '// Cart totals.\nimport { withTax } from "../price";\n\n\nexport const total = (prices: number[]): number =>\n    prices.reduce((sum, price) => sum + withTax(price), 0); // gross\n',
        });

        // The comment line moves `total` down a line, and `line` is a fact.
        expect((await runUpdate(project)).stdout.split("\n")[0]).toBe(
            "codemap update: 2 facts files, 1 written, 1 kept, 0 removed.",
        );

        await writeFiles(project, {
            "src/price.ts":
                "export function withTax(price: number): number {\n    // VAT\n    return price * 1.2;\n}\n",
        });
        expect((await runUpdate(project)).stdout.split("\n")[0]).toBe(
            "codemap update: 2 facts files, 0 written, 2 kept, 0 removed.",
        );
    });

    it("honours --config and writes the Shelf facts without absolute paths", async () => {
        const directory = await createTemporaryDirectory();
        const factsDirectory = path.join(directory, "facts");
        await writeFiles(directory, {
            "codemap.config.json": configText({
                root: shelf,
                packages: [{ id: "pkg:shelf", name: "shelf", path: "." }],
                include: ["src/**/*.ts", "src/**/*.tsx"],
                exclude: ["**/*.test.ts", "**/generated/**"],
                out: { facts: "facts", notes: "notes", view: "view" },
            }),
        });

        const result = await runUpdate(directory, [
            "--config",
            "codemap.config.json",
            "update",
        ]);

        expect(result.exitCode).toBe(0);
        expect(result.stdout.split("\n")[0]).toBe(
            "codemap update: 20 facts files, 20 written, 0 kept, 0 removed.",
        );

        const files = await readFactsFiles(factsDirectory);
        expect(Object.keys(files)).toContain(
            "src/app/bookmarks/[id]/page.tsx.json",
        );

        for (const text of Object.values(files)) {
            expect(text).not.toContain(directory);
            expect(text).not.toContain(shelf.slice(0, -1));
            expect(text).not.toContain("\\\\");
            expect(text).not.toContain("\r");
        }
    });

    it("writes a file two packages include only once", async () => {
        const project = await createDemoProject();
        await writeFiles(project, {
            "docs/graph/codemap.config.json": configText({
                packages: [
                    { id: "pkg:demo", name: "demo", path: "." },
                    { id: "pkg:again", name: "again", path: "." },
                ],
            }),
        });

        expect((await runUpdate(project)).stdout.split("\n")[0]).toBe(
            "codemap update: 2 facts files, 2 written, 0 kept, 0 removed.",
        );
    });

    it("lists a new node as missing and a removed one as an orphan, keeping its note", async () => {
        const project = await createDemoProject();
        await runUpdate(project);
        await writeFiles(project, {
            "src/price.ts":
                "export function withVat(price: number): number {\n    return price * 1.2;\n}\n",
            "src/cart/cart.ts":
                'import { withVat } from "../price";\n\nexport const total = (prices: number[]): number =>\n    prices.reduce((sum, price) => sum + withVat(price), 0);\n',
        });
        const result = await runUpdate(project);

        expect(result.stdout).toContain(
            "codemap update: 5 notes files, 1 written, 4 kept.\n",
        );
        expect(result.stdout).toContain(
            "    src/price.ts#withVat (empty summary)\n",
        );
        expect(result.stdout).toContain(
            "orphan (1):\n    src/price.ts#withTax (node removed)\n",
        );
        expect(
            await readFile(
                path.join(project, "docs/graph/notes/src/price.ts.yml"),
                "utf8",
            ),
        ).toContain('    "src/price.ts#withTax":\n');
    });

    it("adds stubs around an agent's Shelf notes without changing them, and reports stale and orphan notes", async () => {
        const directory = await createTemporaryDirectory();
        const notesDirectory = path.join(directory, "notes");
        await cp(shelfNotes, notesDirectory, { recursive: true });
        await rm(path.join(notesDirectory, "README.md"));
        await writeFiles(directory, {
            "codemap.config.json": configText({
                root: shelf,
                packages: [{ id: "pkg:shelf", name: "shelf", path: "." }],
                // One file is enough here, so a small program keeps this test cheap.
                tsconfig: "tsconfig.search.json",
                include: ["src/search/**/*.ts"],
                exclude: [],
                require: {
                    summary: [
                        "exported",
                        "nest-route",
                        "react-component",
                        "next-page",
                        "file",
                        "folder",
                    ],
                },
            }),
        });
        const before = await readFactsFiles(notesDirectory);
        const argv = ["--config", "codemap.config.json", "update"];

        const first = await runUpdate(directory, argv);
        expect(first.exitCode).toBe(0);

        const after = await readFactsFiles(notesDirectory);
        for (const file of [
            "_project.yml",
            "_folders/src/legacy.yml",
            "src/search/old-search.ts.yml",
        ]) {
            expect(after[file]).toBe(before[file]);
        }
        // Every line the agent wrote is still there, in its order.
        const search = after["src/search/search.ts.yml"] ?? "";
        let position = 0;
        for (const line of (before["src/search/search.ts.yml"] ?? "")
            .trimEnd()
            .split("\n")) {
            position = search.indexOf(`${line}\n`, position);
            expect(position, line).toBeGreaterThanOrEqual(0);
        }
        const ids = [...search.matchAll(/^ {4}"([^"]+)":$/gmu)].map(
            (match) => match[1],
        );

        expect(ids).toEqual([...ids].sort());
        expect(ids).toContain("src/search/search.ts#SearchIndex");

        for (const text of Object.values(after)) {
            expect(
                await format(text, { ...prettierConfig, parser: "yaml" }),
            ).toBe(text);
        }

        expect(first.stdout).not.toContain("project:root");
        expect(first.stdout).not.toContain("src/search/search.ts#toWords");
        expect(first.stdout).toContain(
            [
                "stale (1):",
                "    src/search/search.ts#rankBy (facts changed)",
                "orphan (3):",
                "    dir:src/legacy (node removed)",
                "    src/search/old-search.ts (source file deleted)",
                "    src/search/search.ts#removedHelper (node removed)",
                "",
            ].join("\n"),
        );

        const second = await runUpdate(directory, argv);
        expect(second.stdout.split("\n").slice(2)).toEqual(
            first.stdout.split("\n").slice(2),
        );
        expect(second.stdout).toMatch(/notes files, 0 written, \d+ kept\.\n/u);
        expect(await readFactsFiles(notesDirectory)).toEqual(after);
    });

    it("exits 2 naming a notes file that is not YAML, leaves it alone and keeps the new facts", async () => {
        const project = await createDemoProject();
        const notesFile = path.join(
            project,
            "docs/graph/notes/src/price.ts.yml",
        );
        await writeFiles(project, {
            "docs/graph/notes/src/price.ts.yml": "schema: [1\n",
        });
        const result = await runUpdate(project);

        expect(result.exitCode).toBe(2);
        expect(result.stderr).toMatch(
            /^codemap: .*price\.ts\.yml is not valid YAML/u,
        );
        expect(result.stdout).toMatch(/^codemap update: \d+ facts files, /u);
        expect(
            await readFactsFiles(path.join(project, "docs/graph/facts")),
        ).toHaveProperty(["src/price.ts.json"]);
        expect(await readFile(notesFile, "utf8")).toBe("schema: [1\n");
    });

    it("exits 2 when the config is missing or a tsconfig does not exist", async () => {
        const directory = await createTemporaryDirectory();
        const missing = await runUpdate(directory);
        expect(missing.exitCode).toBe(2);
        expect(missing.stderr).toMatch(/^codemap: Cannot read config /);

        const project = await createDemoProject();
        await rm(path.join(project, "tsconfig.json"));
        const noTsconfig = await runUpdate(project);
        expect(noTsconfig.exitCode).toBe(2);
        expect(noTsconfig.stderr).toContain("tsconfig");
        expect(noTsconfig.stdout).toBe("");
    });

    it("keeps the facts file of a source file renamed only in case", async () => {
        const directory = await createDemoProject();
        await writeFiles(directory, {
            "docs/graph/codemap.config.json": configText({
                require: { summary: [] },
            }),
        });
        await runUpdate(directory);
        await rename(
            path.join(directory, "src", "price.ts"),
            path.join(directory, "src", "Price.ts"),
        );
        await rm(path.join(directory, "src", "cart"), { recursive: true });

        const result = await runUpdate(directory);

        expect(result.exitCode).toBe(0);
        const facts = await readdir(
            path.join(directory, "docs", "graph", "facts", "src"),
        );
        expect(facts).toEqual(["Price.ts.json"]);
    });

    it("exits 2 for an unexpected argument without reading the config", async () => {
        const stdout = captureOutput();
        const stderr = captureOutput();
        expect(
            await runUpdateCommand({
                argv: ["src"],
                stdout,
                stderr,
                cwd: "/nowhere",
                env: {},
                configPath: "/nowhere/codemap.config.json",
                isConfigPathGiven: false,
            }),
        ).toBe(2);
        expect(stderr.text).toBe(
            'codemap update: unexpected argument "src". It takes no arguments besides --config.\n',
        );
        expect(stdout.text).toBe("");
    });
});

describe("codemap update across packages", () => {
    it("removes nothing when include matches no source file", async () => {
        const root = await createTemporaryDirectory();
        await writeFiles(root, {
            "tsconfig.json": "{}",
            "docs/graph/codemap.config.json": configText(),
            "src/a.ts": "export const a = 1;\n",
        });
        expect((await runUpdate(root)).exitCode).toBe(0);
        await rm(path.join(root, "src"), { recursive: true });

        const result = await runUpdate(root);

        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain(
            "include: matches no source file in any package",
        );
        expect(
            await readFile(
                path.join(root, "docs/graph/facts/src/a.ts.json"),
                "utf8",
            ),
        ).toContain("src/a.ts#a");
    });

    it.each(["update", "build", "check", "show", "impact", "ack"])(
        "%s warns of an import of a configured package that is not mapped",
        async (command) => {
            const root = await createTemporaryDirectory();
            await writeFiles(root, {
                "package.json": '{ "name": "solo" }',
                "tsconfig.json": "{}",
                "docs/graph/codemap.config.json": configText(),
                "src/a.ts": 'import "solo/gone";\nexport const a = 1;\n',
            });

            const argv = ["show", "impact", "ack"].includes(command)
                ? [command, "src/a.ts"]
                : [command];
            const result = await runUpdate(root, argv);

            expect(result.stderr).toContain(
                `codemap ${command}: warning: the import "solo/gone" does not reach a mapped file`,
            );
        },
    );
});

describe("a tsconfig that gives its paths through references", () => {
    const sources = {
        "tsconfig.json": JSON.stringify({
            files: [],
            references: [{ path: "./tsconfig.app.json" }],
        }),
        "tsconfig.app.json": `{
            // As Vite writes it.
            "compilerOptions": { "strict": true, "paths": { "@/*": ["./src/*"] } },
            "include": ["src"],
        }`,
        "src/lib/a.ts": "export function a(): number { return 1; }",
        "src/b.ts":
            'import { a } from "@/lib/a";\nexport function b(): number { return a(); }',
    };

    it("follows an alias import", async () => {
        const project = await createCliProject(sources);

        const result = await runCommand(project, ["show", "src/lib/a.ts#a"]);

        expect(result.stderr).toBe("");
        expect(result.stdout).toContain("src/b.ts#b (function, calls)");
    });

    it("follows a relative import when no tsconfig has paths", async () => {
        const project = await createCliProject({
            ...sources,
            "tsconfig.app.json": '{ "include": ["src"] }',
            "src/b.ts":
                'import { a } from "./lib/a";\nexport function b(): number { return a(); }',
        });

        const result = await runCommand(project, ["show", "src/lib/a.ts#a"]);

        expect(result.stderr).toBe("");
        expect(result.stdout).toContain("src/b.ts#b (function, calls)");
    });

    it("warns once of the alias imports that reach no file", async () => {
        const project = await createCliProject({
            ...sources,
            "src/c.ts": [
                'import "@/one";',
                'import "@/two";',
                'import "@/three";',
                'import "@/lib/a.service";',
                'import "@/styles.css";',
                'import "missing-package";',
            ].join("\n"),
        });

        const result = await runCommand(project, ["update"]);

        expect(result.stderr).toBe(
            'codemap update: warning: 4 imports match a tsconfig path alias but no file, so no use through an alias like this is listed: "@/lib/a.service", "@/one", "@/three" and 1 more\n',
        );
    });

    it.each([
        ["truncated", '{ "compilerOptions": { '],
        ["a list", "[]"],
    ])("says a tsconfig that is %s is not valid", async (_name, text) => {
        const project = await createCliProject({
            "src/a.ts": "",
            "package.json": '{ "name": "demo" }',
            "tsconfig.json": text,
        });

        const result = await runCommand(project, ["update"]);

        expect(result.exitCode).toBe(2);
        expect(result.stderr).toMatch(/tsconfig\.json is not valid: /u);
        expect(result.stderr).not.toContain("Debug Failure");
    });
});

describe("--help after a command name", () => {
    it.each([
        ["init", "--help"],
        ["update", "-h"],
        ["ack", "src/a.ts", "--help"],
    ])("prints the usage for %s %s and runs nothing", async (...argv) => {
        const project = await createCliProject({});

        const result = await runCommand(project, argv);

        expect(result).toMatchObject({ exitCode: 0, stderr: "" });
        expect(result.stdout).toMatch(/^Usage: codemap/u);
    });
});
