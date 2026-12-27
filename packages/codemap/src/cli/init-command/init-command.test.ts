import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { readTree, runCommand, writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { loadConfig } from "../../config/load-config/load-config.js";

const configFile = "docs/graph/codemap.config.json";
const source = "/** Adds one. */\nexport const next = (n: number) => n + 1;\n";

let root: string;

beforeEach(async () => {
    root = await createTemporaryDirectory();
});

async function createWorkspace(): Promise<void> {
    await writeFiles(root, {
        "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
        "package.json": `${JSON.stringify({ name: "shop", scripts: { build: "tsc" } }, null, 2)}\n`,
        "packages/api/package.json": '{ "name": "@shop/api" }',
        "packages/api/tsconfig.json": "{}",
        "packages/api/src/next.ts": source,
        "packages/web/package.json": '{ "name": "@shop/web" }',
        "packages/web/tsconfig.json": "{}",
        "packages/web/app/page.tsx":
            "export default function Page() { return null; }\n",
        "packages/styles/package.json": "{}",
    });
}

describe("codemap init", () => {
    it("writes a config that lists each package of a workspace once, and prints the scripts", async () => {
        await createWorkspace();
        await writeFiles(root, { "docs/brain/README.md": "# Brain\n" });
        const { exitCode, stdout } = await runCommand(root, ["init"]);
        expect(exitCode).toBe(0);

        const config = await loadConfig({ cwd: root });
        expect(config.root).toBe(root);
        expect(config.packages.map(({ id }) => id)).toEqual([
            "pkg:api",
            "pkg:web",
        ]);
        expect(stdout).toContain("skipped packages/styles: no tsconfig.json");
        expect(stdout).toContain(
            '    "codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"\n',
        );
        expect(
            await readFile(path.join(root, "package.json"), "utf8"),
        ).not.toContain("codemap");
    });

    it("writes one package at . for a repository without a workspace", async () => {
        await writeFiles(root, {
            "package.json": '{ "name": "solo" }',
            "tsconfig.json": "{}",
            "src/next.ts": source,
        });

        expect((await runCommand(root, ["init"])).exitCode).toBe(0);

        const { packages } = await loadConfig({ cwd: root });
        expect(packages).toMatchObject([
            { id: "pkg:solo", name: "solo", path: "." },
        ]);
    });

    it("includes a root lib or components folder that holds TypeScript", async () => {
        await createWorkspace();
        await writeFiles(root, {
            "packages/api/lib/math/add.ts": source,
            "packages/web/components/types.d.ts": "export {};\n",
            "packages/web/lib/node_modules/dep/index.ts": source,
        });

        await runCommand(root, ["init"]);

        const { include } = await loadConfig({ cwd: root });
        expect(include).toEqual([
            "src/**/*.ts",
            "src/**/*.tsx",
            "app/**/*.ts",
            "app/**/*.tsx",
            "lib/**/*.ts",
            "lib/**/*.tsx",
        ]);
    });

    it("reads and keeps a package.json saved with a byte order mark", async () => {
        await writeFiles(root, {
            "package.json": '\uFEFF{\n  "name": "solo"\n}\n',
            "tsconfig.json": "{}",
            "src/next.ts": source,
        });

        const result = await runCommand(root, ["init", "--write-scripts"]);

        expect(result.exitCode).toBe(0);
        const text = await readFile(path.join(root, "package.json"), "utf8");
        expect(text.startsWith('\uFEFF{\n  "name": "solo",')).toBe(true);
        const configPath = path.join(root, configFile);
        const config = await readFile(configPath, "utf8");
        await writeFiles(root, { [configFile]: `\uFEFF${config}` });
        expect((await loadConfig({ cwd: root })).packages).toMatchObject([
            { id: "pkg:solo" },
        ]);
    });

    it("lets update, build and check run without a config error", async () => {
        await createWorkspace();
        await runCommand(root, ["init"]);
        expect(await runCommand(root, ["update"])).toMatchObject({
            exitCode: 0,
            stderr: "",
        });
        expect((await runCommand(root, ["build"])).exitCode).toBe(0);
        // The notes are still empty, which is a finding and not a config error.
        expect(await runCommand(root, ["check"])).toMatchObject({
            exitCode: 1,
            stderr: "",
        });
    });

    it("leaves an existing config alone without --force", async () => {
        await createWorkspace();
        await writeFiles(root, { [configFile]: "mine" });
        const before = await readTree(root);
        const refused = await runCommand(root, ["init"]);
        expect(refused).toMatchObject({
            exitCode: 2,
            stderr: `codemap init: ${configFile} exists already. Run it with --force to replace it, or with --write-scripts to keep it and add the scripts.\n`,
        });
        expect(await readTree(root)).toEqual(before);
        expect((await runCommand(root, ["init", "--force"])).exitCode).toBe(0);
        expect((await loadConfig({ cwd: root })).packages).toHaveLength(2);
    });

    it("keeps an edited config with --write-scripts, also under --force", async () => {
        await createWorkspace();
        await runCommand(root, ["init"]);
        const configPath = path.join(root, configFile);
        const edited = (await readFile(configPath, "utf8")).replace(
            '"exclude": [',
            '"exclude": ["src/legacy/**", ',
        );
        expect(edited).toContain("src/legacy/**");
        await writeFiles(root, { [configFile]: edited });

        const added = await runCommand(root, ["init", "--write-scripts"]);
        expect(added).toEqual({
            exitCode: 0,
            stderr: "",
            stdout: [
                `codemap init: ${configFile} kept.`,
                "No docs/brain folder: tasks and docs-check are left out of the scripts.",
                "Scripts codemap and codemap:ci written to package.json.",
                "",
            ].join("\n"),
        });
        expect(await readFile(configPath, "utf8")).toBe(edited);

        await writeFiles(root, { "docs/brain/README.md": "# Brain\n" });
        const longer = ["init", "--write-scripts", "--force"];
        expect((await runCommand(root, longer)).exitCode).toBe(0);
        expect(await readFile(configPath, "utf8")).toBe(edited);
        expect(
            await readFile(path.join(root, "package.json"), "utf8"),
        ).toContain("codemap docs-check");
    });

    it("adds the two scripts for another docs folder", async () => {
        await createWorkspace();
        await writeFiles(root, { "handbook/brain/README.md": "# Brain\n" });
        const { exitCode } = await runCommand(root, [
            "init",
            "--docs",
            "handbook",
            "--write-scripts",
        ]);

        expect(exitCode).toBe(0);

        const text = await readFile(path.join(root, "package.json"), "utf8");
        const { scripts } = JSON.parse(text) as {
            scripts: Record<string, string>;
        };
        expect(Object.keys(scripts)).toEqual([
            "build",
            "codemap",
            "codemap:ci",
        ]);
        expect(scripts["codemap"]).toContain(
            "codemap tasks --docs handbook --config handbook/graph/codemap.config.json",
        );
        expect(text).toContain('\n  "scripts": {\n    "build": "tsc",\n');
    });

    it("says what is wrong", async () => {
        expect((await runCommand(root, ["init"])).stderr).toContain(
            "found no package to map",
        );

        await writeFiles(root, { "package.json": "{ name }" });
        expect(await runCommand(root, ["init"])).toMatchObject({
            exitCode: 2,
            stderr: expect.stringContaining("package.json cannot be read"),
        });

        for (const argv of [["--docs"], ["--docs="], ["now"]]) {
            const { exitCode, stderr } = await runCommand(root, [
                "init",
                ...argv,
            ]);
            expect(exitCode).toBe(2);
            expect(stderr).toContain("unexpected arguments");
        }
    });

    it("writes the shorter scripts, and says so, when the docs folder has no brain folder", async () => {
        await createWorkspace();
        const { exitCode, stdout } = await runCommand(root, ["init"]);

        expect(exitCode).toBe(0);
        expect(stdout).toContain(
            "No docs/brain folder: tasks and docs-check are left out of the scripts.\n",
        );
        expect(stdout).toContain(
            '    "codemap": "codemap update && codemap ack --all-edited && codemap build && codemap check",\n    "codemap:ci": "codemap check --strict && codemap build --check"\n',
        );

        await runCommand(root, ["init", "--force", "--write-scripts"]);
        const { scripts } = JSON.parse(
            await readFile(path.join(root, "package.json"), "utf8"),
        ) as { scripts: Record<string, string> };
        expect(scripts["codemap:ci"]).toBe(
            "codemap check --strict && codemap build --check",
        );
    });

    it("keeps the --config argument in the shorter scripts", async () => {
        await createWorkspace();
        const { stdout } = await runCommand(root, [
            "--config",
            "map/codemap.config.json",
            "init",
        ]);

        expect(stdout).toContain(
            '"codemap:ci": "codemap check --strict --config map/codemap.config.json && codemap build --check --config map/codemap.config.json"',
        );
    });

    it("refuses to replace a script it did not write, and changes nothing", async () => {
        await createWorkspace();
        const text = `${JSON.stringify({ name: "shop", scripts: { codemap: "mine", "codemap:ci": "also mine" } }, null, 2)}\n`;
        await writeFiles(root, { "package.json": text });
        const before = await readTree(root);

        const refused = await runCommand(root, ["init", "--write-scripts"]);

        expect(refused.exitCode).toBe(2);
        expect(refused.stderr).toContain("codemap and codemap:ci");
        expect(refused.stderr).toContain("--force");
        expect(await readTree(root)).toEqual(before);

        expect(
            (await runCommand(root, ["init", "--write-scripts", "--force"]))
                .exitCode,
        ).toBe(0);
        expect(
            await readFile(path.join(root, "package.json"), "utf8"),
        ).not.toContain("mine");
    });

    it("accepts scripts whose text is what init would write", async () => {
        await createWorkspace();
        expect(
            (await runCommand(root, ["init", "--write-scripts"])).exitCode,
        ).toBe(0);
        const before = await readFile(path.join(root, "package.json"), "utf8");

        expect(
            (await runCommand(root, ["init", "--write-scripts", "--force"]))
                .exitCode,
        ).toBe(0);
        expect(await readFile(path.join(root, "package.json"), "utf8")).toBe(
            before,
        );
    });

    it.each<[string, string[], string]>([
        ["--docs", ["init", "--docs", "hand book"], ' --docs "hand book"'],
        [
            "--config",
            ["--config", "map/c.json", "init"],
            " --config map/c.json",
        ],
        ["neither", ["init"], ""],
    ])("repeats %s in the command it suggests", async (_, argv, command) => {
        await createWorkspace();
        const { stdout } = await runCommand(root, argv);
        expect(stdout).toContain(
            `or run init with${command} --write-scripts:\n`,
        );
    });

    it("refuses --docs together with --config", async () => {
        await createWorkspace();
        const before = await readTree(root);

        const result = await runCommand(root, [
            "--config",
            "docs/graph/codemap.config.json",
            "init",
            "--docs",
            "wiki",
        ]);

        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain("--docs and --config");
        expect(await readTree(root)).toEqual(before);
    });

    it.each([
        ["is missing", undefined, "package.json"],
        ["is not JSON", "{ name", "package.json"],
        ["is not an object", "[]", "package.json"],
        ["has a string for scripts", '{"scripts":"tsc"}', "scripts"],
        ["has an array for scripts", '{"scripts":[]}', "scripts"],
    ])(
        "writes nothing when --write-scripts finds a package.json that %s",
        async (_label, text, named) => {
            await createWorkspace();
            await rm(path.join(root, "package.json"));
            if (text !== undefined) {
                await writeFiles(root, { "package.json": text });
            }
            const before = await readTree(root);

            const result = await runCommand(root, ["init", "--write-scripts"]);

            expect(result.exitCode).toBe(2);
            expect(result.stderr).toMatch(/^codemap(?: init)?: [^\n]*\n$/u);
            expect(result.stderr).toContain(named);
            expect(await readTree(root)).toEqual(before);
        },
    );
});
