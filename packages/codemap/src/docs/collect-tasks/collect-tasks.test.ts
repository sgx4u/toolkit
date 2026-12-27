import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { readDocs } from "../read-docs/read-docs.js";
import { collectTasks } from "./collect-tasks.js";

const file = "brain/modules/api/T-001-project-skeleton.md";

describe("collectTasks", () => {
    it("reads the tasks in path order", async () => {
        const project = await createDocsProject();
        const { docs } = await readDocs(path.join(project, "docs"));
        const { tasks, findings } = collectTasks(docs);
        expect(findings).toEqual([]);
        expect(tasks.map(({ id }) => id)).toEqual([
            "api/T-001",
            "api/auth/T-001",
            "bookmarks/T-001",
            "bookmarks/T-002",
        ]);
        expect(tasks[0]).toEqual({
            id: "api/T-001",
            path: file,
            modulePath: "api",
            title: "Project skeleton",
            status: "done",
            dependsOn: [],
            pullRequest: "https://github.com/example/shelf/pull/1",
        });
    });

    it.each<[string, (text: string) => string, string]>([
        [
            "status",
            (text) => text.replace("status: done", "status: started"),
            '"status" must be todo, done or cancelled, not "started"',
        ],
        [
            "title",
            (text) => text.replace(/title: .*\n/u, ""),
            'the frontmatter key "title" is missing',
        ],
        [
            "frontmatter",
            (text) => text.replace(/^---[\s\S]*?\n---\n/u, ""),
            "there is no frontmatter",
        ],
    ])("reports a task without a good %s", async (_, edit, message) => {
        const project = await createDocsProject();
        await editDoc(project, file, edit);
        const { docs } = await readDocs(path.join(project, "docs"));
        const { tasks, findings } = collectTasks(docs);
        expect(findings).toEqual([{ path: file, message }]);
        expect(tasks).toHaveLength(3);
    });

    it("does not mind a problem the blocks do not show", async () => {
        const project = await createDocsProject();
        await editDoc(project, file, (text) =>
            text.replace("created: 2026-12-01\n", ""),
        );
        const { docs } = await readDocs(path.join(project, "docs"));

        expect(collectTasks(docs).findings).toEqual([]);
    });
});
