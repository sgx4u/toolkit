/** The process to stop. */
export type KillProcessTreeArgumentsType = {
    /** The id of the process: an integer above 1 and not this process. */
    processId: number;
    /**
     * How long the processes have to end by themselves before they are forced,
     * in milliseconds: 0 to 2147483647. It has no effect on Windows, which
     * forces at once.
     *
     * @defaultValue `5000`
     */
    gracePeriod?: number;
};

/** Whether the tree was stopped, and if not, why. */
export type KillProcessTreeResultType =
    | { success: true }
    | {
          success: false;
          reason: "notFound" | "notPermitted" | "stillRunning";
      };
