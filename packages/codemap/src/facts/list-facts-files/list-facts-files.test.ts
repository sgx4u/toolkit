import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { isFactsFile, listFactsFiles } from "./list-facts-files.js";

describe("listFactsFiles", () => {
    it("lists only codemap facts files, by sorted relative path with /", async () => {
        const directory = await createTemporaryDirectory();
        const generatedBy = "@sgx4u/codemap";
        const facts = JSON.stringify({ generatedBy, file: "src/a.ts" });
        const graph = JSON.stringify({ generatedBy, layers: [] });
        await mkdir(path.join(directory, "src", "b"), { recursive: true });
        await writeFile(path.join(directory, "src", "b", "c.ts.json"), facts);
        await writeFile(path.join(directory, "src", "a.ts.json"), facts);
        await writeFile(path.join(directory, "package.json"), "{}");
        await writeFile(path.join(directory, "graph.json"), graph);
        await writeFile(path.join(directory, "broken.json"), "{");
        await writeFile(path.join(directory, "notes.yml"), facts);

        expect(await listFactsFiles(directory)).toEqual([
            "src/a.ts.json",
            "src/b/c.ts.json",
        ]);
        expect(await isFactsFile(path.join(directory, "package.json"))).toBe(
            false,
        );
        expect(await listFactsFiles(path.join(directory, "none"))).toEqual([]);
    });
});
