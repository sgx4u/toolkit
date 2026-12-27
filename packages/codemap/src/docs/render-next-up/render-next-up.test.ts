import { describe, expect, it } from "vitest";
import { createTask } from "../../../test/create-task.js";
import { renderNextUp } from "./render-next-up.js";

describe("renderNextUp", () => {
    it("counts the tasks, and marks only the first ready one as next", () => {
        const ready = [createTask("b/T-001"), createTask("a/T-002")];
        const text = renderNextUp({
            tasks: [createTask("a/T-001", { status: "done" }), ...ready],
            readyTasks: ready,
        });

        expect(text.split("\n")[0]).toBe(
            "`done 1 · todo 2 · cancelled 0 · ready 2`",
        );
        expect(text).toContain("| [b/T-001](./modules/b/T-001-title.md): ");
        expect(text).toContain("| [a/T-002](./modules/a/T-002-title.md): ");
        expect(text).toMatch(/^\| Task +\| Depends on \| Status +\|$/mu);
        expect(text.match(/\*\*next\*\*/gu)).toHaveLength(1);
        expect(text.split("\n")[4]).toContain("**next**");
    });

    it("says why nothing is ready", () => {
        expect(
            renderNextUp({ tasks: [createTask("a/T-001")], readyTasks: [] }),
        ).toBe(
            "`done 0 · todo 1 · cancelled 0 · ready 0`\n\nNothing is ready: every `todo` task depends on one that is not `done`.",
        );
        expect(renderNextUp({ tasks: [], readyTasks: [] })).toContain(
            "Nothing is ready: there is no task left to do.",
        );
    });
});
