import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { writeBlocks } from "./write-blocks.js";

describe("writeBlocks", () => {
    it("writes only the pages that change", async () => {
        const project = await createDocsProject();
        const docs = path.join(project, "docs");
        await editDoc(
            project,
            "brain/modules/bookmarks/T-002-import-a-file.md",
            (text) => text.replace("title: Import a file", "title: A | B"),
        );
        const changed = ["brain/modules/bookmarks/README.md"];

        expect(await writeBlocks(docs)).toEqual({
            kind: "written",
            changed,
            blocks: 4,
        });
        expect(await writeBlocks(docs)).toEqual({
            kind: "written",
            changed: [],
            blocks: 4,
        });
    });
});
