import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { createPathFinder } from "./path-finder.js";

describe("createPathFinder", () => {
    it("finds files and folders by their exact names, also above the base folder", async () => {
        const project = await createTemporaryDirectory();
        await writeFiles(project, {
            "docs/brain/README.md": "",
            "src/a.ts": "",
        });
        const exists = createPathFinder(path.join(project, "docs"));
        for (const found of [
            "brain",
            "brain/",
            "brain/README.md",
            "./brain/../brain/README.md",
            "../src/a.ts",
            "",
        ]) {
            expect([found, await exists(found)]).toEqual([found, true]);
        }
        for (const missing of [
            "brain/readme.md",
            "Brain/README.md",
            "brain/README.md/x",
            "../src/b.ts",
            "nowhere/x",
        ]) {
            expect([missing, await exists(missing)]).toEqual([missing, false]);
        }
    });
});
