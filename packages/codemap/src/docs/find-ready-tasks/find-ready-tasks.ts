import type { TaskType } from "../collect-tasks/collect-tasks.type.js";

/** Finds the tasks that can start: `todo`, with every dependency `done`. */
export function findReadyTasks(tasks: readonly TaskType[]): TaskType[] {
    const done = new Set(
        tasks.filter(({ status }) => status === "done").map(({ id }) => id),
    );

    return tasks.filter(
        ({ status, dependsOn }) =>
            status === "todo" && dependsOn.every((id) => done.has(id)),
    );
}
