export type CreateQueueArgumentsType = {
    /**
     * How many tasks run at once at most.
     *
     * @defaultValue 1
     */
    concurrency?: number;
};

/** One task for a queue. */
export type QueueTaskType<Value> = {
    /** The work, called when it is the task's turn. */
    run: () => Promise<Value> | Value;
    /**
     * A task with a higher number starts first. Equal ones start in the order
     * they were added.
     *
     * @defaultValue 0
     */
    priority?: number;
    /** Drops the task while it waits: its promise rejects with the reason. */
    signal?: AbortSignal | undefined;
};

/** A queue of tasks that can be paused, cleared and watched. */
export type QueueType = {
    /** Adds a task and settles as its `run` does. */
    add: <Value>(task: QueueTaskType<Value>) => Promise<Value>;
    /** Starts no further task until `resume`. Running tasks go on. */
    pause: () => void;
    /** Starts tasks again after `pause`. */
    resume: () => void;
    /** Drops every waiting task: their promises reject with an `AbortError`. */
    clear: () => void;
    /** How many tasks wait. */
    getSize: () => number;
    /** How many tasks run. */
    getActiveCount: () => number;
    /** Resolves when no task runs or waits, at once when that is so already. */
    onIdle: () => Promise<void>;
};
