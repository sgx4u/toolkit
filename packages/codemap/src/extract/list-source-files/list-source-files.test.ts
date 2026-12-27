import { mkdir, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CodemapConfigType } from "../../index.js";
import { loadConfig } from "../../index.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { createProject } from "../create-project/create-project.js";
import { listSourceFiles } from "./list-source-files.js";

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
);
const shelfConfigPath = path.join(
    shelf,
    "docs",
    "graph",
    "codemap.config.json",
);

async function listShelf(
    change: (config: CodemapConfigType) => CodemapConfigType = (config) =>
        config,
): Promise<string[]> {
    const config = change(await loadConfig({ configPath: shelfConfigPath }));
    const sourcePackage = config.packages[0];
    if (sourcePackage === undefined) {
        throw new Error("The Shelf config has one package.");
    }
    const project = createProject({ config, sourcePackage });
    return listSourceFiles({ config, sourcePackage, project }).map(
        (entry) => entry.path,
    );
}

afterEach(() => {
    vi.restoreAllMocks();
});

/** Writes the files, and lists the ones a package of the folder has. */
async function listNames(options: {
    root: string;
    packagePath?: string;
    files: readonly string[];
    include: string[];
    exclude: string[];
}): Promise<string[]> {
    const { root, packagePath = ".", files, include, exclude } = options;
    const directory = path.join(root, packagePath);
    for (const file of files) {
        await mkdir(path.dirname(path.join(root, file)), { recursive: true });
        await writeFile(path.join(root, file), "export {};");
    }
    await writeFile(path.join(directory, "tsconfig.json"), "{}");
    const config = {
        root,
        configPath: path.join(root, "codemap.config.json"),
        include,
        exclude,
    } as unknown as CodemapConfigType;
    const sourcePackage = {
        id: "pkg:x",
        name: "x",
        path: packagePath,
        directory,
        tsconfig: path.join(directory, "tsconfig.json"),
    };
    const project = createProject({ config, sourcePackage });
    return listSourceFiles({ config, sourcePackage, project }).map(
        (entry) => entry.path,
    );
}

describe("listSourceFiles", () => {
    it("returns exactly the Shelf sources, sorted, without test, generated or .d.ts files", async () => {
        expect(await listShelf()).toEqual([
            "src/accounts/account.ts",
            "src/accounts/account.types.ts",
            "src/app/(marketing)/about/page.tsx",
            "src/app/api/bookmarks/route.ts",
            "src/app/bookmarks/[id]/page.tsx",
            "src/app/layout.tsx",
            "src/bookmarks/bookmark-actions.ts",
            "src/bookmarks/bookmark-summary.ts",
            "src/bookmarks/bookmark.schema.ts",
            "src/bookmarks/bookmarks.controller.ts",
            "src/bookmarks/bookmarks.module.ts",
            "src/bookmarks/bookmarks.service.ts",
            "src/bookmarks/index.ts",
            "src/bookmarks/list-bookmarks-query.dto.ts",
            "src/common/nest.ts",
            "src/components/bookmark-card.tsx",
            "src/components/tag-list.tsx",
            "src/hooks/use-bookmarks.ts",
            "src/search/search.ts",
            "src/status/status.controller.ts",
        ]);
    });

    it("gives each path its ts-morph source file and its package folder", async () => {
        const config = await loadConfig({ configPath: shelfConfigPath });
        const sourcePackage = config.packages[0];
        if (sourcePackage === undefined) {
            throw new Error("The Shelf config has one package.");
        }
        const project = createProject({ config, sourcePackage });
        const entries = listSourceFiles({ config, sourcePackage, project });
        for (const entry of entries) {
            expect(entry.sourceFile.getFilePath().endsWith(entry.path)).toBe(
                true,
            );
            expect(entry.packagePath).toBe(".");
        }
    });

    it("lists a file once when two include globs match it", async () => {
        const paths = await listShelf((config) => ({
            ...config,
            include: ["src/**/*.ts", "src/bookmarks/*.ts", "src/**/*.tsx"],
        }));
        expect(
            paths.filter((entry) => entry === "src/bookmarks/index.ts"),
        ).toHaveLength(1);
    });

    it("applies exclude globs relative to the package folder", async () => {
        const paths = await listShelf((config) => ({
            ...config,
            exclude: [...config.exclude, "src/app/**"],
        }));
        expect(paths.some((entry) => entry.startsWith("src/app/"))).toBe(false);
        expect(paths).toContain("src/components/bookmark-card.tsx");
    });

    it("drops files outside the repository root", async () => {
        const paths = await listShelf((config) => ({
            ...config,
            root: path.join(shelf, "src", "bookmarks"),
        }));
        expect(paths).toEqual([
            "bookmark-actions.ts",
            "bookmark-summary.ts",
            "bookmark.schema.ts",
            "bookmarks.controller.ts",
            "bookmarks.module.ts",
            "bookmarks.service.ts",
            "index.ts",
            "list-bookmarks-query.dto.ts",
        ]);
    });

    it("sorts by code unit, not by locale", async () => {
        const paths = await listShelf();
        expect(paths).toEqual([...paths].sort());
    });

    it.each(["pkg (old)", "p+(x)", "a[b]{c}!d@e"])(
        "lists the files of a package folder named %s",
        async (folder) => {
            const root = await createTemporaryDirectory();
            const directory = path.join(root, "outer (x)", folder);
            await mkdir(path.join(directory, "src"), { recursive: true });
            await writeFile(path.join(directory, "tsconfig.json"), "{}");
            await writeFile(path.join(directory, "src", "a.ts"), "export {};");
            await writeFile(path.join(directory, "src", "b.ts"), "export {};");
            const config = {
                root,
                configPath: path.join(root, "codemap.config.json"),
                include: ["src/**/*.ts"],
                exclude: ["src/b.ts"],
            } as CodemapConfigType;
            const sourcePackage = {
                id: "pkg:x",
                name: "x",
                path: path.relative(root, directory).replaceAll("\\", "/"),
                directory,
                tsconfig: path.join(directory, "tsconfig.json"),
            };
            const project = createProject({ config, sourcePackage });
            const entries = listSourceFiles({ config, sourcePackage, project });
            expect(entries.map((entry) => entry.path)).toEqual([
                `${sourcePackage.path}/src/a.ts`,
            ]);
        },
    );

    it.each([
        ["shop (1)", "."],
        ["shop (1)", "src"],
        ["a[b]{c,d}", "."],
        ["shop", "src"],
        ["shop", ".."],
    ])(
        "lists the same files of the folder %s when the command runs in its %s",
        async (folder, workingFolder) => {
            const root = path.join(await createTemporaryDirectory(), folder);
            vi.spyOn(process, "cwd").mockReturnValue(
                path.join(root, workingFolder),
            );
            expect(
                await listNames({
                    root,
                    files: ["src/a.ts", "src/a.test.ts", "src/deep/b.ts"],
                    include: ["**/*.ts"],
                    exclude: ["**/*.test.ts"],
                }),
            ).toEqual(["src/a.ts", "src/deep/b.ts"]);
        },
    );

    it("reads the folder names of Next.js routes as they are written", async () => {
        const files = [
            "app/(shop)/page.tsx",
            "app/[id]/page.tsx",
            "app/i/page.tsx",
        ];
        const root = await createTemporaryDirectory();
        expect(
            await listNames({
                root,
                files,
                include: ["app/(shop)/*.tsx", "app/[id]/*.tsx", "lib/**/*.ts"],
                exclude: [],
            }),
        ).toEqual(files);
        expect(
            await listNames({
                root,
                files,
                include: ["app/**/*.tsx"],
                exclude: ["app/(shop)/**", "app/[id]/**"],
            }),
        ).toEqual([]);
    });

    it("reads a glob that escapes only some of its brackets", async () => {
        const root = await createTemporaryDirectory();
        const files = ["app/[id]/[slug]/page.tsx", "app/i/s/page.tsx"];
        expect(
            await listNames({
                root,
                files,
                include: ["app/\\[id\\]/[slug]/*.tsx"],
                exclude: [],
            }),
        ).toEqual(["app/[id]/[slug]/page.tsx"]);
    });

    it("lists a file its config names, and one outside the package folder", async () => {
        const root = await createTemporaryDirectory();
        expect(
            await listNames({
                root,
                packagePath: "web",
                files: ["web/a.ts", "web/b.ts", "shared/c.ts"],
                include: ["./a.ts", "../shared/*.ts"],
                exclude: [],
            }),
        ).toEqual(["shared/c.ts", "web/a.ts"]);
    });

    it("enters a linked folder, but not one that leads back", async () => {
        const root = await createTemporaryDirectory();
        await mkdir(path.join(root, "src"));
        await mkdir(path.join(root, "shared"));
        await symlink(
            path.join(root, "shared"),
            path.join(root, "src", "link"),
            "junction",
        );
        await symlink(
            path.join(root, "src"),
            path.join(root, "src", "loop"),
            "junction",
        );
        expect(
            await listNames({
                root,
                files: ["src/a.ts", "shared/b.ts"],
                include: ["src/**/*.ts"],
                exclude: [],
            }),
        ).toEqual(["src/a.ts", "src/link/b.ts"]);
    });

    it("never lists a file under a node_modules folder", async () => {
        const root = await createTemporaryDirectory();
        await mkdir(path.join(root, "src", "node_modules", "inner"), {
            recursive: true,
        });
        await writeFile(path.join(root, "tsconfig.json"), "{}");
        await writeFile(path.join(root, "src", "a.ts"), "export {};");
        await writeFile(
            path.join(root, "src", "node_modules", "inner", "i.ts"),
            "export {};",
        );
        const config = {
            root,
            configPath: path.join(root, "codemap.config.json"),
            include: ["src/**/*.ts"],
            exclude: [],
        } as unknown as CodemapConfigType;
        const sourcePackage = {
            id: "pkg:x",
            name: "x",
            path: ".",
            directory: root,
            tsconfig: path.join(root, "tsconfig.json"),
        };
        const project = createProject({ config, sourcePackage });
        const entries = listSourceFiles({ config, sourcePackage, project });
        expect(entries.map((entry) => entry.path)).toEqual(["src/a.ts"]);
    });

    it("lets TypeScript read JavaScript sources without `allowJs`", async () => {
        const directory = await createTemporaryDirectory();
        await mkdir(path.join(directory, "src"));
        await writeFile(
            path.join(directory, "tsconfig.json"),
            '{ "include": ["src"] }',
        );
        await writeFile(
            path.join(directory, "src", "a.js"),
            "export function add(a, b) { return a + b; }",
        );
        const config = {
            ...(await loadConfig({ configPath: shelfConfigPath })),
            root: directory,
            include: ["src/**/*.js"],
        };
        const sourcePackage = {
            ...config.packages[0]!,
            directory,
            tsconfig: path.join(directory, "tsconfig.json"),
        };
        const project = createProject({ config, sourcePackage });
        const [entry] = listSourceFiles({ config, sourcePackage, project });
        expect(entry!.sourceFile.getExportSymbols()).toHaveLength(1);
    });
});
