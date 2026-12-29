import { toJsonValue } from "@sgx4u/json";
import { redactObject } from "@sgx4u/security";
import { LOG_LEVELS } from "../constants/log-levels.constant.js";
import { formatLogJson } from "../format-log-json/format-log-json.js";
import type {
    LogEntryType,
    LogFieldsType,
    LogLevelType,
} from "../types/log-entry.type.js";
import type {
    CreateLoggerArgumentsType,
    LoggerType,
    LogMethodType,
    LogRedactionType,
} from "./create-logger.type.js";

/** The levels in order, with the one that writes nothing at the end. */
const levelOrder: readonly string[] = /* @__PURE__ */ (() => [
    ...LOG_LEVELS,
    "silent",
])();

/** The settings of a logger that its children share. */
type SettingsType = Required<Omit<CreateLoggerArgumentsType, "fields">>;

/**
 * Makes a logger that writes one line for each event, as JSON or as text, with
 * its values as fields and its secrets hidden.
 *
 * JSON lines are what log services read and search. Any value can be a field:
 * an error keeps its name, message, stack and causes, a `Request` its method,
 * URL and headers, a `Map` with text keys becomes an object, and an object
 * inside itself `"[Circular]"`. An error with a `toJSON` of its own is written
 * from that. Values under secret names, such as `password`,
 * `token` or `authorization`, become `[REDACTED]`, and so do API keys, tokens
 * and passwords in URLs inside any text, the message included.
 *
 * The values of a child replace those of its parent, `getFields` those, and the
 * values of the line all of them. An `undefined` value is left out and replaces
 * nothing. The values of a line and those of `getFields` are each cut after
 * 10,000, those inside lists and objects included, and `"[Truncated]"` stands
 * for the rest. Data more than 100 levels deep, or 500 when `redaction` is
 * `false`, becomes `"[Too deep]"`. With `redaction` on, an object that holds
 * itself is copied once for the values of a line, and `"[Circular]"` stands for
 * it wherever else they hold it.
 *
 * A log method never throws, and a line below the level costs almost nothing. A
 * line that is written is searched for secrets, which takes under a tenth of
 * a millisecond for a small one. All of a value is searched before it is cut, so
 * a list of 100,000 records holds the program up for about a second.
 *
 * @throws {RangeError} When `level` is not one of {@link LOG_LEVELS} or `"silent"`. What a detector of `redaction` throws while `fields` are searched is thrown too.
 * @decision The default `onError` prints the error with its secrets hidden, as in a line, since a failed request can hold its `authorization` header. An `onError` of your own gets what was thrown.
 * @decision An error given as the message, as in `promise.catch(logger.error)`, gives the line its message and is written as the field `error`, unless the line has an `error` of its own. So is anything else that a promise rejects with and that is not text; an object without a `message` gives the line the message `Error`.
 * @decision Fields are typed as `object`, so that a value typed with an `interface` or made by a class is accepted.
 * @example
 * const lines: string[] = [];
 * const logger = createLogger({ fields: { service: "shop" }, write: (line) => { lines.push(line); } });
 * logger.info("Order saved", { orderId: 7, password: "hunter2" });
 * // {"time":"2026-01-31T09:30:00.000Z","level":"info","message":"Order saved","service":"shop","orderId":7,"password":"[REDACTED]"}
 * @example
 * const requestLogger = createLogger({ level: "warn" }).child({ requestId: "a1" });
 * requestLogger.isEnabled("info") // false
 * @see {@link formatLogJson} The JSON of a line.
 * @see {@link formatLogText} Lines for a person, while you develop.
 */
export function createLogger({
    fields = {},
    level = "info",
    getFields = () => undefined,
    redaction = {},
    format = formatLogJson,
    write = writeToConsole,
    onError = (error) => {
        printError(error, redaction);
    },
}: CreateLoggerArgumentsType = {}): LoggerType {
    if (typeof level !== "function" && !levelOrder.includes(level)) {
        throw new RangeError(
            `createLogger: level must be one of ${levelOrder.join(", ")}, received ${level}`,
        );
    }

    return makeLogger(
        { level, getFields, redaction, format, write, onError },
        toPlain(fields, redaction),
    );
}

/** Makes the logger of some plain base fields. */
function makeLogger(
    settings: SettingsType,
    baseFields: LogFieldsType,
): LoggerType {
    const { level, getFields, redaction, format, write, onError } = settings;

    const isEnabled = (candidate: LogLevelType): boolean => {
        const wanted = typeof level === "function" ? level() : level;
        const least = levelOrder.includes(wanted) ? wanted : "info";

        return levelOrder.indexOf(candidate) >= levelOrder.indexOf(least);
    };
    const createMethod =
        (own: LogLevelType): LogMethodType =>
        (message, fields) => {
            try {
                if (!isEnabled(own)) return;
                // The reason of a rejected promise can be anything.
                const isText = typeof message === "string";
                const text = isText ? message : getMessage(message);
                const entry: LogEntryType = {
                    time: new Date(),
                    level: own,
                    message: String(hide(text, redaction)),
                    fields: {
                        ...baseFields,
                        ...toPlain(getFields(), redaction),
                        ...(!isText && toPlain({ error: message }, redaction)),
                        ...toPlain(
                            fields instanceof Error
                                ? { error: fields }
                                : fields,
                            redaction,
                        ),
                    },
                };
                Promise.resolve(write(format(entry), entry)).catch(
                    (error: unknown) => tell(onError, error),
                );
            } catch (error) {
                void tell(onError, error);
            }
        };

    return {
        ...(Object.fromEntries(
            LOG_LEVELS.map((name) => [name, createMethod(name)]),
        ) as Record<LogLevelType, LogMethodType>),
        child: (fields) =>
            makeLogger(settings, {
                ...baseFields,
                ...toPlain(fields, redaction),
            }),
        isEnabled,
    };
}

/** The text for what was thrown: its own message, or `Error` without one. */
function getMessage(thrown: unknown): string {
    if (typeof thrown !== "object" || thrown === null) return String(thrown);

    return "message" in thrown && typeof thrown.message === "string"
        ? thrown.message
        : "Error";
}

/**
 * A plain copy of the fields, with what is secret hidden. What JSON holds as a
 * list or one value, such as a `URL`, has no names and becomes `value`.
 */
function toPlain(
    fields: object | undefined,
    redaction: LogRedactionType | false,
): LogFieldsType {
    if (fields === undefined) return {};

    const plain = toJsonValue({ value: hide(fields, redaction) });

    return typeof plain === "object" && !Array.isArray(plain)
        ? (plain ?? {})
        : { value: plain };
}

/** Writes a line with the `console` method of its level. */
function writeToConsole(line: string, { level }: LogEntryType): void {
    if (level === "fatal" || level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else if (level === "info") console.info(line);
    else console.debug(line);
}

/** Prints why a line was lost, with the secrets of the error hidden. */
function printError(error: unknown, redaction: LogRedactionType | false): void {
    let hidden: unknown;
    try {
        hidden = hide(error, redaction);
    } catch {
        // A detector fails, and may be what lost the line.
        hidden = hide(error, { ...redaction, detectors: [] });
    }

    console.error(hidden);
}

/** The value with its secrets replaced. */
function hide(value: unknown, redaction: LogRedactionType | false): unknown {
    if (redaction === false) return value;
    const { kinds = [], phoneCountries } = redaction;

    return redactObject({
        ...redaction,
        kinds: [
            "secret",
            // Finds nothing without `nationalIdCountries`.
            "nationalId",
            ...kinds,
            ...(phoneCountries?.length ? (["phoneNumber"] as const) : []),
        ],
        replacement: "[REDACTED]",
        value,
    }).value;
}

/** Tells about a lost line. What the callback throws or rejects is dropped. */
async function tell(
    onError: SettingsType["onError"],
    error: unknown,
): Promise<void> {
    try {
        await onError(error);
    } catch {
        // Logging must not stop the program.
    }
}
