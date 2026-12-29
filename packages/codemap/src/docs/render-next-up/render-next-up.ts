import type { TaskType } from "../collect-tasks/collect-tasks.type.js";
import { renderTable } from "../render-table/render-table.js";
import {
    formatDependencies,
    formatTaskLink,
} from "../render-task-table/render-task-table.js";

/**
 * Writes the **Next up** block of `brain/README.md`: how many tasks have each
 * status, and a table of the tasks that can start, in the order to work them.
 */
export function renderNextUp(options: {
    tasks: readonly TaskType[];
    readyTasks: readonly TaskType[];
}): string {
    const { tasks, readyTasks } = options;
    const count = (status: TaskType["status"]): number =>
        tasks.filter((task) => task.status === status).length;
    const todo = count("todo");
    const counts = `\`done ${count("done")} · todo ${todo} · cancelled ${count("cancelled")} · ready ${readyTasks.length}\``;

    if (readyTasks.length === 0) {
        const reason =
            todo === 0
                ? "there is no task left to do"
                : "every `todo` task depends on one that is not `done`";
        return `${counts}\n\nNothing is ready: ${reason}.`;
    }

    const table = renderTable([
        ["Task", "Depends on", "Status"],
        ...readyTasks.map((task, index) => [
            formatTaskLink(task, task.path.replace(/^brain\//u, "./")),
            formatDependencies(task),
            index === 0 ? "🟢 ready · **next**" : "🟢 ready",
        ]),
    ]);

    return `${counts}\n\n${table}`;
}
