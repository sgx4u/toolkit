import type { LOG_LEVELS } from "../constants/log-levels.constant.js";

/** How serious a line is. */
export type LogLevelType = (typeof LOG_LEVELS)[number];

/** Named values of a line. */
export type LogFieldsType = Record<string, unknown>;

/** One line, as plain data, with its secrets hidden. */
export type LogEntryType = {
    /** When it was logged. */
    time: Date;
    /** How serious it is. */
    level: LogLevelType;
    /** What happened, as one text. */
    message: string;
    /** The values, as JSON holds them. An error is an object. */
    fields: LogFieldsType;
};
