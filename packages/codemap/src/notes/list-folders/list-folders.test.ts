import { describe, expect, it } from "vitest";
import { listFolders } from "./list-folders.js";

describe("listFolders", () => {
    it("lists every folder above a file once, sorted, without the root", () => {
        expect(
            listFolders([
                "src/b/c.ts",
                "src/a.ts",
                "index.ts",
                "src/b/d/e.ts",
                "src/b/c2.ts",
            ]),
        ).toEqual(["src", "src/b", "src/b/d"]);
        expect(listFolders([])).toEqual([]);
    });

    it("leaves out a package's folder and the folders above it", () => {
        expect(
            listFolders(
                ["packages/api/src/a.ts", "tools/b.ts"],
                ["packages/api", "packages/web"],
            ),
        ).toEqual(["packages/api/src", "tools"]);
        expect(listFolders(["src/a.ts"], ["."])).toEqual(["src"]);
    });
});
