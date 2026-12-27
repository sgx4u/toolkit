import type { LogEntryType } from "../types/log-entry.type.js";

const ownNames = new Set(["time", "level", "message"]);

/**
 * Writes a log entry as one line of JSON, which log services read.
 *
 * The line holds `time` as ISO text in UTC, `level`, `message` and the fields
 * beside them. A field with one of these three names gets a `_` before it, so it
 * cannot replace them.
 *
 * @example
 * formatLogJson({
 *     time: new Date("2026-01-31T09:30:00Z"),
 *     level: "info",
 *     message: "Order saved",
 *     fields: { orderId: 7 },
 * })
 * // '{"time":"2026-01-31T09:30:00.000Z","level":"info","message":"Order saved","orderId":7}'
 * @see {@link createLogger} Uses it unless you choose another.
 * @see {@link formatLogText} Writes a line for a person.
 */
export function formatLogJson({
    time,
    level,
    message,
    fields,
}: LogEntryType): string {
    const entries = Object.entries(fields).map(([name, value]) => [
        ownNames.has(name) ? `_${name}` : name,
        value,
    ]);

    return JSON.stringify({
        time,
        level,
        message,
        ...(Object.fromEntries(entries) as LogEntryType["fields"]),
    });
}
