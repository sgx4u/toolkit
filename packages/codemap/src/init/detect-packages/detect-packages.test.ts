import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { detectPackages } from "./detect-packages.js";

let root: string;

beforeEach(async () => {
    root = await createTemporaryDirectory();
});

/** The files of a package. */
function createPackage(folder: string, name?: string): Record<string, string> {
    return {
        [`${folder}/package.json`]: JSON.stringify({ name }),
        [`${folder}/tsconfig.json`]: "{}",
    };
}

describe("detectPackages", () => {
    it("lists each folder of a pnpm workspace once, without its scope", async () => {
        await writeFiles(root, {
            "pnpm-workspace.yaml":
                "packages:\n  - packages/*\n  - packages/web\n  - '!packages/old'\n",
            "package.json": "{}",
            ...createPackage("packages/web", "@shop/web"),
            ...createPackage("packages/api", "api"),
            ...createPackage("packages/old", "old"),
            ...createPackage("packages/web/node_modules/dep", "dep"),
            "packages/styles/package.json": "{}",
            "packages/notes/readme.md": "",
        });

        expect(await detectPackages(root)).toEqual({
            packages: [
                { id: "pkg:api", name: "api", path: "packages/api" },
                { id: "pkg:web", name: "web", path: "packages/web" },
            ],
            skipped: ["packages/styles"],
        });
    });

    it.each([[["apps/*"]], [{ packages: ["apps/*"] }]])(
        "reads workspaces %j from package.json",
        async (workspaces) => {
            await writeFiles(root, {
                "pnpm-workspace.yaml": "nodeLinker: hoisted\n",
                "package.json": JSON.stringify({ workspaces }),
                ...createPackage("apps/site"),
            });

            expect((await detectPackages(root)).packages).toEqual([
                { id: "pkg:site", name: "site", path: "apps/site" },
            ]);
        },
    );

    it("keeps the scope when two names differ only by it", async () => {
        await writeFiles(root, {
            "pnpm-workspace.yaml": "packages: ['.', 'a', 'b']",
            "package.json": '{ "name": "root" }',
            "tsconfig.json": "{}",
            ...createPackage("a", "@one/ui"),
            ...createPackage("b", "@two/ui"),
        });

        expect(
            (await detectPackages(root)).packages.map(({ id }) => id),
        ).toEqual(["pkg:root", "pkg:@one/ui", "pkg:@two/ui"]);
    });

    it("takes the root as the one package without a workspace", async () => {
        await writeFiles(root, {
            "package.json": "{}",
            "tsconfig.json": "{}",
        });
        const name = path.basename(root);

        expect((await detectPackages(root)).packages).toEqual([
            { id: `pkg:${name}`, name, path: "." },
        ]);
    });

    it("reads aliases in pnpm-workspace.yaml, and names the file when it cannot be parsed", async () => {
        await writeFiles(root, {
            "pnpm-workspace.yaml": "x: &g [packages/*]\npackages: *g\n",
            ...createPackage("packages/a", "a"),
        });
        expect((await detectPackages(root)).packages).toHaveLength(1);

        const bomb = Array.from(
            { length: 12 },
            (_, level) =>
                `a${level}: &a${level} [${Array.from({ length: 9 }, () => (level === 0 ? "x" : `*a${level - 1}`)).join(", ")}]`,
        ).join("\n");
        await writeFiles(root, { "pnpm-workspace.yaml": `${bomb}\n` });
        await expect(detectPackages(root)).rejects.toThrow(
            path.join(root, "pnpm-workspace.yaml"),
        );
        await expect(detectPackages(root)).rejects.toBeInstanceOf(
            CodemapConfigError,
        );
    });

    it("finds nothing in a folder without a package.json", async () => {
        expect(await detectPackages(root)).toEqual({
            packages: [],
            skipped: [],
        });
    });

    it("gives two packages with one name their own ids", async () => {
        await writeFiles(root, {
            "package.json": JSON.stringify({ workspaces: ["apps/*"] }),
            ...createPackage("apps/a", "web"),
            ...createPackage("apps/b", "web"),
        });

        expect((await detectPackages(root)).packages).toEqual([
            { id: "pkg:web", name: "web", path: "apps/a" },
            { id: "pkg:web-2", name: "web", path: "apps/b" },
        ]);
    });
});
