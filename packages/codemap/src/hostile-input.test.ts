import { describe, expect, it } from "vitest";
import { runCommand, writeFiles } from "../test/cli-project.js";
import { createTemporaryDirectory } from "../test/temporary-directory.js";

/**
 * Runs every command over a small project with one hostile file in it. A
 * command may succeed, report problems or refuse, but only with a documented
 * exit code, and a refusal is one `codemap` line on `stderr`. A rejected
 * promise, a hang or a Node stack is a defect: the input reached code that
 * never checked it.
 */
const config = {
    schema: 1,
    root: "../..",
    tsconfig: "tsconfig.json",
    packages: [{ id: "pkg:demo", name: "demo", path: "." }],
    include: ["src/**/*.ts"],
    exclude: [],
    out: { facts: "facts", notes: "notes", view: "view" },
};

const baseFiles: Readonly<Record<string, string>> = {
    "package.json": JSON.stringify({ name: "demo", scripts: {} }),
    "tsconfig.json": JSON.stringify({
        compilerOptions: {
            strict: true,
            target: "ES2022",
            lib: ["ES2022"],
            types: [],
        },
        include: ["src"],
    }),
    "docs/graph/codemap.config.json": JSON.stringify(config),
    "src/price.ts":
        "export function withTax(price: number): number {\n    return price * 1.2;\n}\n",
};

const aliasBomb = [
    "a0: &a0 [x, x, x, x, x, x, x, x, x]",
    ...Array.from(
        { length: 12 },
        (_, index) =>
            `a${index + 1}: &a${index + 1} [${Array.from({ length: 9 }, () => `*a${index}`).join(", ")}]`,
    ),
].join("\n");

const hostileFiles: readonly (readonly [
    string,
    Readonly<Record<string, string>>,
])[] = [
    ["a config that is not JSON", { "docs/graph/codemap.config.json": "{" }],
    [
        "notes with an alias bomb",
        { "docs/graph/notes/src/price.ts.yml": aliasBomb },
    ],
    [
        "a page with 100000 unclosed comments",
        { "docs/brain/README.md": "<!--".repeat(100_000) },
    ],
    ["a truncated tsconfig", { "tsconfig.json": '{ "compilerOptions": { ' }],
    ["a tsconfig that is a list", { "tsconfig.json": "[]" }],
    [
        "a source file with a syntax error",
        { "src/broken.ts": "export function (" },
    ],
];

const commands: readonly (readonly string[])[] = [
    ["update"],
    ["check"],
    ["outline"],
    ["outline", "src/price.ts", "--json"],
    ["show", "src/price.ts#withTax"],
    ["impact", "src/price.ts"],
    ["check", "--strict", "--format", "markdown"],
    ["ack", "src/price.ts#withTax"],
    ["build"],
    ["build", "--check"],
    ["tasks"],
    ["docs-check"],
    ["init", "--force", "--write-scripts"],
];

describe("every command over hostile project files", () => {
    it.each(hostileFiles)(
        "%s gives only documented exit codes",
        async (_name, files) => {
            const project = await createTemporaryDirectory();
            await writeFiles(project, { ...baseFiles, ...files });

            for (const argv of commands) {
                const started = Date.now();
                const result = await runCommand(project, argv);

                expect([0, 1, 2], argv.join(" ")).toContain(result.exitCode);
                expect(result.stderr, argv.join(" ")).not.toMatch(/^\s+at /mu);
                if (result.exitCode === 2) {
                    expect(result.stderr, argv.join(" ")).toMatch(/^codemap/u);
                }
                expect(Date.now() - started, argv.join(" ")).toBeLessThan(
                    20_000,
                );
            }
        },
    );
});
