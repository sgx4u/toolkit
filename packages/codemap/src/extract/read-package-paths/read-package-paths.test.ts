import { describe, expect, it } from "vitest";
import { createCliProject, writeFiles } from "../../../test/cli-project.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import { extractProjectFacts } from "../extract-project-facts/extract-project-facts.js";
import { readPackagePaths } from "./read-package-paths.js";

const tsconfig = JSON.stringify({
    compilerOptions: {
        strict: true,
        module: "NodeNext",
        outDir: "dist",
        rootDir: "source",
        types: [],
    },
    include: ["source", "src"],
});

/** A workspace where `b` imports the built package `a`, linked as installed. */
async function createWorkspace(
    manifest: Record<string, unknown>,
    imports = 'import { price } from "@x/a";',
    folder = "source",
): Promise<string> {
    return createCliProject(
        {
            "packages/a/package.json": JSON.stringify({
                name: "@x/a",
                type: "module",
                ...manifest,
            }),
            "packages/a/tsconfig.json": tsconfig,
            [`packages/a/${folder}/index.ts`]:
                "export function price(): number { return 1; }\n",
            "packages/a/src/extra.ts":
                "export function extra(): number { return 2; }\n",
            "packages/b/package.json": '{ "name": "@x/b", "type": "module" }',
            "packages/b/tsconfig.json": tsconfig,
            "packages/b/src/total.ts": `${imports}\nexport function total() { return price(); }\n`,
        },
        {
            packages: [
                { id: "pkg:a", name: "a", path: "packages/a" },
                { id: "pkg:b", name: "b", path: "packages/b" },
            ],
            include: ["src/**/*.ts", "source/**/*.ts"],
        },
    );
}

async function readFacts(root: string) {
    const warnings: string[] = [];
    const config = await loadConfig({ cwd: root });
    const facts = extractProjectFacts(config, (message) =>
        warnings.push(message),
    );
    const total = facts.find(({ file }) => file.endsWith("total.ts"));
    return { total, warnings };
}

const builtExports = {
    exports: {
        ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
        "./*": "./dist/*.js",
        "./style.css": "./dist/style.css",
    },
};

const built = {
    "packages/a/dist/index.d.ts": "export declare function price(): string;\n",
    "packages/a/dist/index.js": "export function price() { return ''; }\n",
};

describe("imports of configured packages", () => {
    it.each([false, true])(
        "reads the source whether or not the package is built (%s)",
        async (isBuilt) => {
            const root = await createWorkspace(builtExports);
            if (isBuilt) {
                await writeFiles(root, built);
            }
            // Installed: the workspace package is a folder under node_modules.
            await writeFiles(root, {
                "node_modules/@x/a/package.json": JSON.stringify({
                    name: "@x/a",
                    ...builtExports,
                }),
                ...(isBuilt
                    ? {
                          "node_modules/@x/a/dist/index.d.ts":
                              built["packages/a/dist/index.d.ts"],
                      }
                    : {}),
            });

            const { total, warnings } = await readFacts(root);

            expect(warnings).toEqual([]);
            expect(total?.unresolvedCalls).toBeUndefined();
            expect(total?.nodes[1]).toMatchObject({ returns: "number" });
            expect(total?.edges.map(({ to }) => to)).toEqual([
                "packages/a/source/index.ts",
                "packages/a/source/index.ts#price",
            ]);
        },
    );

    it.each([
        { main: "./dist/index.js", types: "./dist/index.d.ts" },
        { main: "lib/esm/index.js" },
        { exports: "./build/index.mjs" },
        {},
    ])("finds the main entry of %j", async (manifest) => {
        const root = await createWorkspace(manifest, undefined, "src");
        const { total, warnings } = await readFacts(root);
        expect(warnings).toEqual([]);
        expect(total?.edges.map(({ to }) => to)).toContain(
            "packages/a/src/index.ts#price",
        );
    });

    it("maps subpaths, through a pattern too", async () => {
        const root = await createWorkspace(
            builtExports,
            'import { price } from "@x/a";\nimport "@x/a/extra";\nimport "@x/a/style.css";',
        );
        const { total, warnings } = await readFacts(root);
        expect(warnings).toEqual([]);
        expect(total?.edges.map(({ to }) => to)).toContain(
            "packages/a/src/extra.ts",
        );
    });

    it("keeps the tsconfig's own paths", async () => {
        const root = await createWorkspace(
            builtExports,
            'import { price } from "@x/a";\nimport "~/helper.js";',
        );
        await writeFiles(root, {
            "packages/b/tsconfig.json": JSON.stringify({
                compilerOptions: { paths: { "~/*": ["./src/*"] } },
                include: ["src"],
            }),
            "packages/b/src/helper.ts": "export const one = 1;\n",
        });
        const { total } = await readFacts(root);
        expect(total?.edges.map(({ to }) => to)).toEqual([
            "packages/a/source/index.ts",
            "packages/b/src/helper.ts",
            "packages/a/source/index.ts#price",
        ]);
    });

    it("warns of an import that reaches no mapped file, and names it", async () => {
        const root = await createWorkspace(
            { exports: { ".": "./generated/entry.js" } },
            'import { price } from "@x/a";\nimport "@x/a/missing";',
        );
        await writeFiles(root, {
            "packages/a/source/index.ts": "export {};\n",
            "packages/a/package.json": JSON.stringify({
                name: "@x/a",
                exports: { "./other": "./generated/entry.js" },
            }),
        });
        const { warnings } = await readFacts(root);
        expect(warnings).toEqual([
            expect.stringContaining('"@x/a" does not reach a mapped file'),
            expect.stringContaining(
                '"@x/a/missing" does not reach a mapped file, so no use through it is listed (imported by packages/b/src/total.ts)',
            ),
        ]);
    });

    it("skips a folder without a readable package name", async () => {
        const root = await createWorkspace({});
        await writeFiles(root, { "packages/a/package.json": "{" });
        const config = await loadConfig({ cwd: root });
        expect(readPackagePaths(config).packageNames).toEqual(["@x/b"]);
    });
});
