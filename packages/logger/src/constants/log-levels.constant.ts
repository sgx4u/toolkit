/**
 * The names of the levels, from the least to the most serious.
 *
 * - `trace`: each step, for finding one hard problem.
 * - `debug`: what helps a developer.
 * - `info`: what the program did, such as an order that was saved.
 * - `warn`: something odd that the program could deal with.
 * - `error`: something failed, and the program goes on.
 * - `fatal`: the program must stop.
 *
 * @example
 * LOG_LEVELS.find((level) => level === process.env.LOG_LEVEL) ?? "info"
 */
export const LOG_LEVELS = [
    "trace",
    "debug",
    "info",
    "warn",
    "error",
    "fatal",
] as const;
