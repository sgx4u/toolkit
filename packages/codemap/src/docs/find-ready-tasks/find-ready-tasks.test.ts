import { describe, expect, it } from "vitest";
import { createTask } from "../../../test/create-task.js";
import { findReadyTasks } from "./find-ready-tasks.js";

describe("findReadyTasks", () => {
    it("takes todo tasks whose every dependency is done", () => {
        const ready = findReadyTasks([
            createTask("a/T-001", { status: "done" }),
            createTask("a/T-002", { status: "cancelled" }),
            createTask("a/T-003", { dependsOn: ["a/T-001"] }),
            createTask("a/T-004", { dependsOn: ["a/T-001", "a/T-003"] }),
            createTask("a/T-005", { dependsOn: ["a/T-002"] }),
            createTask("a/T-006", { dependsOn: ["x/T-001"] }),
            createTask("a/T-007"),
        ]);

        expect(ready.map(({ id }) => id)).toEqual(["a/T-003", "a/T-007"]);
    });
});
