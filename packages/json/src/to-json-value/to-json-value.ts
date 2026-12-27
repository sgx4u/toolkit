import { maximumDepth as deepestLevel } from "../constants/depth.constant.js";
import type { JsonValueType } from "../types/json-value.type.js";
import type { ToJsonValueArgumentsType } from "./to-json-value.type.js";

/** What `toString` calls the built-ins that hold named entries. */
const entryLists = new Set([
    "[object Headers]",
    "[object URLSearchParams]",
    "[object FormData]",
]);

/** What `toString` calls the messages of `fetch`. */
const messages = new Set(["[object Request]", "[object Response]"]);

/** What a copied `fetch` message keeps; a request has no `status`, a response no `method`. */
const messageFields = ["method", "url", "status", "headers"];

/** The limits of one copy, and the objects that are being copied. */
type CopyType = {
    maximumDepth: number;
    itemsLeft: number;
    ancestors: Set<object>;
};

/**
 * Copies any value into plain JSON data, for a log, a crash report or a tool
 * result.
 *
 * What JSON cannot hold is written so that it can be read: a `BigInt`, `NaN`,
 * an infinity, a symbol and a `RegExp` as text; a `Map` as an object when every
 * key is a string, else as `[key, value]` pairs; a `Set` and a typed array as
 * an array; an `ArrayBuffer` as the array of its bytes; an `Error` as its name,
 * message, stack, cause and own properties, with `errors` for an
 * `AggregateError`; `Headers`, `URLSearchParams` and `FormData` as an object of
 * their entries, with an array for a repeated name and the name of a file; a
 * `Request` or `Response` as its `method` or `status`, `url` and `headers`,
 * without the body.
 * `toJSON` is called, so a `Date` becomes its ISO text. As in `JSON.stringify`,
 * `undefined` and functions are left out of an object and are `null` elsewhere.
 * `__proto__` keys are dropped.
 *
 * It never throws. An object inside itself becomes `"[Circular]"`, and a
 * property or `toJSON` that throws becomes `"[Unreadable]"`. Strings are not
 * cut and nothing is hidden, so remove secrets before logging the result.
 *
 * @decision A negative `maximumItems` copies nothing, as 0 does, so a limit that
 * a caller computes and that runs below zero never copies a lot.
 * @example
 * toJsonValue({ value: { id: 10n, tags: new Set(["a"]) } }); // { id: "10", tags: ["a"] }
 * const user: Record<string, unknown> = { name: "Ada" };
 * user["self"] = user;
 * toJsonValue({ value: user }); // { name: "Ada", self: "[Circular]" }
 * toJsonValue({ value: [1, 2, 3], maximumItems: 2 }); // [1, 2, "[Truncated]"]
 * @see {@link stringifyJson}
 * @see {@link createJsonPatch}
 * @see {@link createJsonMergePatch}
 * @see {@link isJsonValue}
 */
export function toJsonValue({
    value,
    maximumDepth = deepestLevel,
    maximumItems = 10_000,
}: ToJsonValueArgumentsType): JsonValueType {
    const copy: CopyType = {
        maximumDepth:
            maximumDepth >= 0
                ? Math.min(maximumDepth, deepestLevel)
                : deepestLevel,
        itemsLeft: Number.isNaN(maximumItems) ? 10_000 : maximumItems,
        ancestors: new Set(),
    };

    return copyValue(copy, value, "") ?? null;
}

/** Copies one value, or returns `undefined` for what an object leaves out. */
function copyValue(
    copy: CopyType,
    value: unknown,
    key: string,
): JsonValueType | undefined {
    try {
        const plain = hasToJson(value) ? value.toJSON(key) : value;
        if (plain === null) return null;

        switch (typeof plain) {
            case "string":
            case "boolean":
                return plain;
            case "number":
                return Number.isFinite(plain) ? plain : String(plain);
            case "bigint":
            case "symbol":
                return plain.toString();
            case "object":
                return copyObject(copy, plain);
            default:
                return undefined;
        }
    } catch {
        return "[Unreadable]";
    }
}

/** Reports whether a value writes itself through `toJSON`. */
function hasToJson(
    value: unknown,
): value is { toJSON: (key: string) => unknown } {
    return (
        value !== null &&
        typeof value === "object" &&
        typeof (value as { toJSON?: unknown }).toJSON === "function"
    );
}

/** Copies an object, an array or a collection within the limits. */
function copyObject(copy: CopyType, value: object): JsonValueType {
    if (value instanceof RegExp) return String(value);
    if (
        value instanceof String ||
        value instanceof Number ||
        value instanceof Boolean
    ) {
        return copyValue(copy, value.valueOf(), "") ?? null;
    }

    if (copy.ancestors.has(value)) return "[Circular]";
    if (copy.ancestors.size >= copy.maximumDepth) return "[Too deep]";

    copy.ancestors.add(value);
    try {
        if (value instanceof Map) return copyMap(copy, value);
        if (value instanceof Set) return copyList(copy, value);
        const tag = Object.prototype.toString.call(value);
        if (entryLists.has(tag)) {
            const entries = value as Iterable<[string, unknown]>;
            return copyMap(copy, groupEntries(entries));
        }
        if (messages.has(tag)) {
            const fields = messageFields.filter((name) => name in value);
            return copyProperties(copy, value, fields);
        }
        if (value instanceof Error) return copyError(copy, value);
        if (Array.isArray(value)) return copyList(copy, value);
        if (value instanceof ArrayBuffer) {
            return copyList(copy, new Uint8Array(value));
        }
        if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
            return copyList(copy, value as Uint8Array);
        }

        return copyProperties(copy, value, Object.keys(value));
    } finally {
        copy.ancestors.delete(value);
    }
}

/** Copies a map as an object, or as pairs when a key is not a string. */
function copyMap(copy: CopyType, map: Map<unknown, unknown>): JsonValueType {
    let isRecord = true;
    for (const key of map.keys()) {
        if (typeof key !== "string") {
            isRecord = false;
            break;
        }
    }

    if (!isRecord) return copyList(copy, map);

    const result: Record<string, JsonValueType> = {};
    for (const [key, item] of map as Map<string, unknown>) {
        if (!addProperty(copy, result, key, () => item)) break;
    }

    return result;
}

/** Copies the items of a list, a set or a typed array. */
function copyList(copy: CopyType, items: Iterable<unknown>): JsonValueType[] {
    const list: JsonValueType[] = [];
    for (const item of items) {
        if (copy.itemsLeft < 1) {
            list.push("[Truncated]");
            break;
        }

        copy.itemsLeft -= 1;
        list.push(copyValue(copy, item, String(list.length)) ?? null);
    }

    return list;
}

/** Collects the entries by name; a file is written as its name. */
function groupEntries(
    entries: Iterable<[string, unknown]>,
): Map<string, unknown> {
    const lists = new Map<string, unknown[]>();
    for (const [name, value] of entries) {
        const text =
            typeof value === "string"
                ? value
                : (value as { name: string }).name;
        const list = lists.get(name);
        if (list) list.push(text);
        else lists.set(name, [text]);
    }

    return new Map(
        [...lists].map(([name, list]) => [
            name,
            list.length === 1 ? list[0] : list,
        ]),
    );
}

/** Copies an error with the fields that are not enumerable. */
function copyError(copy: CopyType, error: Error): JsonValueType {
    const names = ["name", "message", "stack", "cause", "errors"].filter(
        (name) => name in error,
    );

    return copyProperties(copy, error, [
        ...new Set([...names, ...Object.keys(error)]),
    ]);
}

/** Copies the named properties of an object. */
function copyProperties(
    copy: CopyType,
    source: object,
    keys: string[],
): JsonValueType {
    const result: Record<string, JsonValueType> = {};
    for (const key of keys) {
        const read = () => (source as Record<string, unknown>)[key];
        if (!addProperty(copy, result, key, read)) break;
    }

    return result;
}

/** Adds one property, and returns `false` when the items have run out. */
function addProperty(
    copy: CopyType,
    result: Record<string, JsonValueType>,
    key: string,
    read: () => unknown,
): boolean {
    if (copy.itemsLeft < 1) {
        result["[Truncated]"] = "[Truncated]";
        return false;
    }

    copy.itemsLeft -= 1;
    if (key === "__proto__") return true;

    let item: unknown;
    try {
        item = read();
    } catch {
        result[key] = "[Unreadable]";
        return true;
    }

    const copied = copyValue(copy, item, key);
    if (copied !== undefined) result[key] = copied;

    return true;
}
