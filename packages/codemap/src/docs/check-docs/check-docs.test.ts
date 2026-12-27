import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { checkDocs } from "./check-docs.js";

describe("checkDocs", () => {
    it("sorts findings by path and line", async () => {
        const project = await createDocsProject();
        await editDoc(project, "brain/product.md", (text) =>
            text
                .replace("type: product", "type: page")
                .replace('id="d-003"', 'id="d-3"')
                .replace('id="d-001"', 'id="d-1"'),
        );
        await editDoc(project, "brain/README.md", (text) =>
            text.replace("type: brain-entry\n", ""),
        );
        const { findings } = await checkDocs({
            docsDirectory: path.join(project, "docs"),
            configPath: path.join(project, "none.json"),
        });

        expect(findings.map(({ path: file, line }) => [file, line])).toEqual([
            ["brain/README.md", undefined],
            ["brain/product.md", undefined],
            ["brain/product.md", 11],
            ["brain/product.md", 13],
            ["brain/product.md", 17],
            ["brain/product.md", 19],
        ]);
    });
});
