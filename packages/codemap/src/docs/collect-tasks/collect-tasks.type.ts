/** The statuses a task file can have. */
export type TaskStatusType = "todo" | "done" | "cancelled";

/** One task, as the generated blocks show it. */
export type TaskType = {
    /** The task's id, such as `bookmarks/tags/T-002`. */
    id: string;

    /** The task file, relative to the docs folder, with `/`. */
    path: string;

    /** The module it belongs to, such as `bookmarks/tags`. */
    modulePath: string;
    title: string;
    status: TaskStatusType;
    dependsOn: string[];

    /** The pull request, as a number or a URL. */
    pullRequest: string | undefined;
};
