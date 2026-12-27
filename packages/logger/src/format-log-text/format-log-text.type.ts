import type { LogEntryType } from "../types/log-entry.type.js";

/** Arguments of `formatLogText`: an entry and how to write it. */
export type FormatLogTextArgumentsType = LogEntryType & {
    /**
     * Whether the level is colored with ANSI codes, for a terminal.
     *
     * @defaultValue `false`
     */
    isColored?: boolean;
};
