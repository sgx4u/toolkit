import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { readDocs } from "../read-docs/read-docs.js";
import { collectReferences } from "./collect-references.js";

describe("collectReferences", () => {
    it("lists what tasks and module READMEs point at, and reads a bad value as empty", async () => {
        const project = await createDocsProject();
        await editDoc(
            project,
            "brain/modules/api/T-001-project-skeleton.md",
            (text) => text.replace(/depends_on: .*/u, "depends_on: x"),
        );
        const { docs } = await readDocs(path.join(project, "docs"));
        const references = collectReferences(docs);

        expect(
            references.find(({ taskId }) => taskId === "api/auth/T-001"),
        ).toEqual({
            path: "brain/modules/api/auth/T-001-api-keys.md",
            taskId: "api/auth/T-001",
            dependsOn: ["api/T-001"],
            links: ["brain/modules/api/auth/README.md", "brain/product.md"],
            graph: [],
        });
        expect(
            references.find(({ taskId }) => taskId === "api/T-001")?.dependsOn,
        ).toEqual([]);
        expect(
            references.find(
                ({ path: file }) =>
                    file === "brain/modules/bookmarks/README.md",
            ),
        ).toEqual({
            path: "brain/modules/bookmarks/README.md",
            dependsOn: [],
            links: [],
            graph: ["dir:src/bookmarks"],
        });
        expect(
            references.some(({ path: file }) => file === "brain/product.md"),
        ).toBe(false);
    });
});
