import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { CodemapConfigType } from "../../index.js";
import { loadConfig } from "../../index.js";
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
});
