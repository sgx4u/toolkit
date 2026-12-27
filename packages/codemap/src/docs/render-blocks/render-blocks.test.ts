import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTask } from "../../../test/create-task.js";
import { createDocsProject } from "../../../test/docs-project.js";
import { readDocs } from "../read-docs/read-docs.js";
import { renderBlocks } from "./render-blocks.js";

describe("renderBlocks", () => {
    it("gives one block per module and the Next up list, in module order", async () => {
        const project = await createDocsProject();
        const { docs } = await readDocs(path.join(project, "docs"));
        const blocks = renderBlocks({
            docs,
            tasks: [
                createTask("bookmarks/T-001"),
                createTask("api/auth/T-001"),
            ],
            repositoryUrl: undefined,
        });

        expect(blocks.map(({ path: file, name }) => [file, name])).toEqual([
            ["brain/README.md", "next-up"],
            ["brain/modules/api/README.md", "tasks"],
            ["brain/modules/api/auth/README.md", "tasks"],
            ["brain/modules/bookmarks/README.md", "tasks"],
        ]);
        expect(blocks[0]?.content).toMatch(
            /\| \[api\/auth\/T-001\][\s\S]*\| \[bookmarks\/T-001\]/u,
        );
        expect(blocks[1]?.content).toBe("No tasks yet.");
    });
});
