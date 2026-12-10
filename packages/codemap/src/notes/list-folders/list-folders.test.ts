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
});
