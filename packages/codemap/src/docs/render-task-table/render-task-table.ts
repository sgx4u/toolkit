import path from "node:path";
import type { TaskType } from "../collect-tasks/collect-tasks.type.js";
import { renderTable } from "../render-table/render-table.js";

/**
 * Writes the task table of one module README: a row per task with its
 * linked id and title, what it depends on and its status.
 */
export function renderTaskTable(options: {
    tasks: readonly TaskType[];
    readyIds: ReadonlySet<string>;
    repositoryUrl: string | undefined;
}): string {
    const { tasks, readyIds, repositoryUrl } = options;
    if (tasks.length === 0) {
        return "No tasks yet.";
    }

    return renderTable([
        ["Task", "Depends on", "Status"],
        ...tasks.map((task) => [
            formatTaskLink(task, `./${path.posix.basename(task.path)}`),
            formatDependencies(task),
            formatStatus(task, readyIds, repositoryUrl),
        ]),
    ]);
}

/** The **Task** cell of a task: its id, linked to `href`, and its title. */
export function formatTaskLink(task: TaskType, href: string): string {
    return `[${task.id}](${href}): ${task.title}`;
}

/** The **Depends on** cell of a task: the ids, or `—` for none. */
export function formatDependencies(task: TaskType): string {
    return task.dependsOn.length === 0 ? "—" : task.dependsOn.join(", ");
}

/** The **Status** cell of a task. */
function formatStatus(
    task: TaskType,
    readyIds: ReadonlySet<string>,
    repositoryUrl: string | undefined,
): string {
    switch (task.status) {
        case "todo":
            return readyIds.has(task.id) ? "🟢 ready" : "⬜ todo";
        case "cancelled":
            return "⛔️ cancelled";
        case "done":
            return task.pullRequest === undefined
                ? "✅ done"
                : `✅ done · ${formatPullRequest(task.pullRequest, repositoryUrl)}`;
    }
}

/** A pull request as a link, or as its number when the address is not known. */
function formatPullRequest(
    pullRequest: string,
    repositoryUrl: string | undefined,
): string {
    const number = `#${pullRequest.split("/").at(-1)}`;
    if (pullRequest.includes("/")) {
        return `[${number}](${pullRequest})`;
    }

    return repositoryUrl === undefined
        ? number
        : `[${number}](${repositoryUrl}/pull/${pullRequest})`;
}
