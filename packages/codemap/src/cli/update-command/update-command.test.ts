import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { runCli } from "../run-cli/run-cli.js";
import { runUpdateCommand } from "./update-command.js";

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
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
    it("writes one facts file per source file, then leaves every byte alone on a second run", async () => {
        const project = await createDemoProject();
        const factsDirectory = path.join(project, "docs", "graph", "facts");

        expect(await runUpdate(project)).toEqual({
            exitCode: 0,
            stdout: "codemap update: 2 facts files, 2 written, 0 kept, 0 removed.\n",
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
            "codemap update: 2 facts files, 0 written, 2 kept, 0 removed.\n",
        );
        expect(await readFactsFiles(factsDirectory)).toEqual(first);
    });

    it("removes the facts file of a deleted source file on the next run", async () => {
        const project = await createDemoProject();
        const factsDirectory = path.join(project, "docs", "graph", "facts");
        await runUpdate(project);
        await rm(path.join(project, "src", "cart"), { recursive: true });

        expect((await runUpdate(project)).stdout).toBe(
            "codemap update: 1 facts files, 0 written, 1 kept, 1 removed.\n",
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
        expect((await runUpdate(project)).stdout).toBe(
            "codemap update: 2 facts files, 1 written, 1 kept, 0 removed.\n",
        );
        await writeFiles(project, {
            "src/price.ts":
                "export function withTax(price: number): number {\n    // VAT\n    return price * 1.2;\n}\n",
        });
        expect((await runUpdate(project)).stdout).toBe(
            "codemap update: 2 facts files, 0 written, 2 kept, 0 removed.\n",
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
        expect(result.stdout).toBe(
            "codemap update: 13 facts files, 13 written, 0 kept, 0 removed.\n",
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
        expect((await runUpdate(project)).stdout).toBe(
            "codemap update: 2 facts files, 2 written, 0 kept, 0 removed.\n",
        );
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

    it("exits 2 for an unexpected argument without reading the config", async () => {
        const stdout = captureOutput();
        const stderr = captureOutput();
        expect(
            await runUpdateCommand({
                argv: ["src"],
                stdout,
                stderr,
                cwd: "/nowhere",
                configPath: "/nowhere/codemap.config.json",
            }),
        ).toBe(2);
        expect(stderr.text).toBe(
            'codemap update: unexpected argument "src". It takes no arguments besides --config.\n',
        );
        expect(stdout.text).toBe("");
    });
});
