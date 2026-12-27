import { describe, expect, it } from "vitest";
import { createTask } from "../../../test/create-task.js";
import { renderTaskTable } from "./render-task-table.js";

describe("renderTaskTable", () => {
    it("links the id before the title, in three columns", () => {
        expect(
            renderTaskTable({
                tasks: [createTask("a/T-002", { dependsOn: ["a/T-001"] })],
                readyIds: new Set(),
                repositoryUrl: undefined,
            })
                .split("\n")
                .map((row) => row.replaceAll(/ +/gu, " ")),
        ).toEqual([
            "| Task | Depends on | Status |",
            expect.stringMatching(/^\|(?: -+ \|){3}$/u),
            `| [a/T-002](./T-002-title.md): ${createTask("a/T-002").title} | a/T-001 | ⬜ todo |`,
        ]);
    });

    it("shows each status, and links a pull request by URL or number", () => {
        const tasks = [
            createTask("a/T-001", {
                status: "done",
                pullRequest: "https://github.com/example/shelf/pull/7",
            }),
            createTask("a/T-002", { status: "done", pullRequest: "8" }),
            createTask("a/T-003", { status: "done" }),
            createTask("a/T-004", { status: "cancelled" }),
            createTask("a/T-005", { dependsOn: ["a/T-001", "a/T-003"] }),
            createTask("a/T-006", { dependsOn: ["a/T-005"] }),
        ];
        const statuses = (repositoryUrl: string | undefined): string[] =>
            renderTaskTable({
                tasks,
                readyIds: new Set(["a/T-005"]),
                repositoryUrl,
            })
                .split("\n")
                .slice(2)
                .map((row) => row.split("|").at(-2)?.trim() ?? "");

        expect(statuses("https://github.com/example/shelf")).toEqual([
            "✅ done · [#7](https://github.com/example/shelf/pull/7)",
            "✅ done · [#8](https://github.com/example/shelf/pull/8)",
            "✅ done",
            "⛔️ cancelled",
            "🟢 ready",
            "⬜ todo",
        ]);
        expect(statuses(undefined)[1]).toBe("✅ done · #8");
    });

    it("says when a module has no tasks", () => {
        expect(
            renderTaskTable({
                tasks: [],
                readyIds: new Set(),
                repositoryUrl: undefined,
            }),
        ).toBe("No tasks yet.");
    });
});
