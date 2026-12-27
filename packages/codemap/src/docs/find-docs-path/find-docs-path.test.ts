import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { findDocsPath } from "./find-docs-path.js";

describe("findDocsPath", () => {
    it("starts at the nearest folder with a .git folder or file", async () => {
        const project = await createTemporaryDirectory();
        const docs = path.join(project, "packages", "web", "docs");
        await writeFiles(project, { ".git/HEAD": "" });
        expect(await findDocsPath(docs)).toBe("packages/web/docs");

        await writeFiles(project, { "packages/web/.git": "gitdir: x\n" });
        expect(await findDocsPath(docs)).toBe("docs");

        await writeFiles(docs, { ".git": "gitdir: x\n" });
        expect(await findDocsPath(docs)).toBe("");
    });

    it("starts at the folder that holds the docs folder when there is no .git", async () => {
        const project = await createTemporaryDirectory();
        expect(await findDocsPath(path.join(project, "web", "handbook"))).toBe(
            "handbook",
        );
    });
});
