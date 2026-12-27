import type { TaskType } from "../src/docs/collect-tasks/collect-tasks.type.js";

/**
 * Makes a `todo` task for a test.
 *
 * @param id - The task's id, such as `api/T-001`.
 * @param options - The fields to set.
 * @returns The task.
 */
export function createTask(
    id: string,
    options: Partial<TaskType> = {},
): TaskType {
    const modulePath = id.split("/").slice(0, -1).join("/");
    return {
        id,
        path: `brain/modules/${id}-title.md`,
        modulePath,
        title: "Title",
        status: "todo",
        dependsOn: [],
        pullRequest: undefined,
        ...options,
    };
}
