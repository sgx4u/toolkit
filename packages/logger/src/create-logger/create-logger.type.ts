import type { RedactObjectArgumentsType } from "@sgx4u/security";
import type { LogEntryType, LogLevelType } from "../types/log-entry.type.js";

/** What is hidden in a line besides the values under secret names. */
export type LogRedactionType = Pick<
    RedactObjectArgumentsType,
    "detectors" | "keys" | "kinds" | "nationalIdCountries" | "phoneCountries"
>;

/** Arguments of `createLogger`. */
export type CreateLoggerArgumentsType = {
    /**
     * The least serious level that is written, or `"silent"` for nothing. A
     * function is asked for each line, so the level can change while the
     * program runs. An unknown level that it gives is read as `"info"`.
     *
     * @defaultValue `"info"`
     */
    level?: LogLevelType | "silent" | (() => LogLevelType | "silent");
    /**
     * Values for every line, such as the name of the service.
     *
     * @defaultValue `{}`
     */
    fields?: object;
    /**
     * Gives more values for each line that is written, such as the id of the
     * request from an `AsyncLocalStorage`.
     */
    getFields?: () => object | undefined;
    /**
     * What is hidden. Values under names such as `password` or
     * `authorization` and secrets in texts, such as API keys and passwords in
     * URLs, always are. Add your own names in `keys`, or kinds of personal
     * data in `kinds`, such as `"email"`, or in `phoneCountries` and
     * `nationalIdCountries`, as for `redactObject` of
     * `@sgx4u/security`. `false` hides nothing, for lines that never hold a
     * secret and must be fast. The headers of a `Request` or `Response`, such
     * as `authorization`, are then written as they are.
     *
     * @defaultValue `{}`
     */
    redaction?: LogRedactionType | false;
    /**
     * Turns an entry into text.
     *
     * @defaultValue `formatLogJson`
     */
    format?: (entry: LogEntryType) => string;
    /**
     * Writes the text of a line, or sends the entry somewhere. A promise it
     * returns is not waited for.
     *
     * @defaultValue the `console` method of the level, which in Node writes
     * `warn`, `error` and `fatal` to `stderr` and the rest to `stdout`
     */
    write?: (line: string, entry: LogEntryType) => unknown;
    /**
     * Is told what `level`, `getFields`, `format`, `write` or a detector threw,
     * or why the promise of `write` rejected. The line is lost and the program
     * goes on. Do not log with the same logger here: while `write` fails, each
     * such line fails too and calls this again, without end.
     *
     * @defaultValue `console.error` of the error with its secrets hidden as
     * `redaction` says
     */
    onError?: (error: unknown) => unknown;
};

/**
 * Writes one line. The second argument is the values of the line, or an error,
 * which is written as the field `error`. An error can also be the message: its
 * own message is then the text, and it is written as the field `error` too. A
 * list, or an object that JSON holds as one value, such as a `URL`, is written
 * as the field `value`.
 */
export type LogMethodType = (message: string | Error, fields?: object) => void;

/** A logger. Its methods can be passed on without it. */
export type LoggerType = Record<LogLevelType, LogMethodType> & {
    /**
     * Makes a logger that adds these values to every line. A value of the
     * same name as one before it replaces that one. It throws what a detector
     * of `redaction` throws.
     */
    child: (fields: object) => LoggerType;
    /**
     * Whether a level is written, to skip work that only a line needs. It
     * throws what a `level` function throws.
     */
    isEnabled: (level: LogLevelType) => boolean;
};
