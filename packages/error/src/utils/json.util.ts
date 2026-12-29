import { isErrorValue, readProperty, setProperty } from "./value.util.js";

/** The most values one copy holds, so that a huge object cannot stall it. */
const maxValues = 100_000;

/** A normalized key that holds a stack trace, such as `componentStack` of React. */
const stackKeyPattern = /^(?:componentstack|stack(?:trace)?)$/;

/**
 * Parts of a normalized key that mark its value as secret, also with a number
 * after them, as in `apiKey2`. `idtokens` is a whole key, because `validTokens`
 * ends in it, and `auth` takes no number, because `auth0` names a service.
 */
const secretKeyPattern =
    /password|passwd|passphrase|passcode|secret|authorization|cookie|credential|privatekey|connectionstring|(?:token|(?:access|api|auth|refresh|session)tokens|bearer|jwt|apikeys?|(?:access|account|app|auth|client|encryption|functions|hmac|jwt|master|servicerole|session|signing|subscription)keys?|clientkeydata|sessionid|pwd|pswd|(?:db|pg|smtp|user)pass|basicauth|proxyauth|redisauth|authheader|pfx|cvv|cvc|otp|otpcode|codeverifier|clientassertion|saml(?:assertion|response)|devicecode|(?:backup|recovery)codes?)\d*$|^(?:auth|idtokens\d*)$/;

/**
 * A key whose last word is `pass` or `pw`, such as `SMTP_PASS` or `dbPass2`, but
 * not `bypass`.
 */
const passKeyPattern =
    /(?:(?:Pass|Pw)|(?:^|[-_])(?:pass|pw)|(?:^|[^A-Z])(?:PASS|PW))[-_]?\d*$/;

/** The keys of Node's requests, responses and sockets that hold headers as text. */
const rawHeaderKeys = /* @__PURE__ */ new Set([
    "_header",
    "rawHeaders",
    "outputData",
    "_pendingData",
]);

/** What one copy keeps track of. */
type CopyStateType = {
    maximumDepth: number;
    includeStack: boolean;
    /** The objects above the one being copied, to find a cycle. */
    open: Set<object>;
    /** How many more values may be copied. */
    remaining: number;
};

/**
 * Copies any value into JSON-safe data. An error becomes its name, message,
 * code, cause, aggregated errors and own properties. A `Set` or a typed array
 * becomes a list, `Headers` and `URLSearchParams` an object, and a `Map` an
 * object, or a list of entries when a key is not text. A cycle becomes
 * `"[Circular]"`, what is too deep becomes `"[Truncated]"`, and one such mark
 * stands for all that is left out once there are too many values. A property
 * with a secret-looking key and the agent of a Node request are left out.
 * Without `includeStack`, so is a `stack`, `stackTrace` or `componentStack`, in
 * any case and with `-` or `_`.
 *
 * @example
 * toJsonData({ size: 1n, password: "x" }) // { size: "1" }
 */
export function toJsonData(
    value: unknown,
    {
        maximumDepth = 10,
        includeStack = false,
    }: { maximumDepth?: number; includeStack?: boolean } = {},
): unknown {
    return copyValue(value, 0, {
        maximumDepth,
        includeStack,
        open: new Set(),
        remaining: maxValues,
    });
}

/**
 * Copies one value at a depth. `undefined` stands for a value JSON cannot hold.
 * The `toJSON` of a value that a `toJSON` gave is not called, as in
 * `JSON.stringify`: a copy such as `{ ...this }` has the same one again.
 */
function copyValue(
    value: unknown,
    depth: number,
    state: CopyStateType,
    isToJsonResult = false,
): unknown {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
    }
    if (typeof value === "string" || typeof value === "boolean") return value;
    if (typeof value === "bigint") return String(value);
    if (value === null) return null;
    if (typeof value !== "object") return undefined;
    if (state.open.has(value)) return "[Circular]";
    if (depth > state.maximumDepth) return "[Truncated]";

    state.open.add(value);
    try {
        return copyObject(value, depth, state, isToJsonResult);
    } catch {
        return "[Unreadable]";
    } finally {
        state.open.delete(value);
    }
}

/** Copies an array, an error or another object. */
function copyObject(
    value: object,
    depth: number,
    state: CopyStateType,
    isToJsonResult: boolean,
): unknown {
    if (isErrorValue(value)) return copyError(value, depth, state);
    if (Array.isArray(value) || value instanceof Set) {
        return copyList(value, depth, state);
    }
    // Before `toJSON`, which copies a whole `Buffer`. The keys of a big typed
    // array take forty times its memory.
    if (ArrayBuffer.isView(value)) {
        return copyList(value as Uint8Array, depth, state);
    }
    if (value instanceof Map) return copyMap(value, depth, state);
    // An agent of Node holds its TLS key and the requests of other callers.
    if ("freeSockets" in value) return undefined;
    if (typeof Headers === "function" && value instanceof Headers) {
        return copyMap(new Map(value), depth, state);
    }
    if (value instanceof URLSearchParams) {
        return copyMap(groupParameters(value), depth, state);
    }

    const toJson = readProperty(value, "toJSON");
    if (!isToJsonResult && typeof toJson === "function") {
        const own: unknown = toJson.call(value);
        // A `toJSON` that answers the object itself is not a cycle.
        if (own !== value) return copyValue(own, depth, state, true);
    }

    return copyKeys({}, value, Object.keys(value), depth, state);
}

/** Copies an error: the parts that are not enumerable first, then the rest. */
function copyError(
    error: Error,
    depth: number,
    state: CopyStateType,
): Record<string, unknown> {
    const name = readProperty(error, "name");
    const message = readProperty(error, "message");
    const data: Record<string, unknown> = {
        name: typeof name === "string" ? name : "Error",
        message: typeof message === "string" ? message : "",
    };

    // The engine builds the text of a stack when it is first read, which takes
    // longer than the rest of the copy.
    const stack = state.includeStack && readProperty(error, "stack");
    if (typeof stack === "string") data.stack = stack;
    const code = readProperty(error, "code");
    if (typeof code === "string" || typeof code === "number") data.code = code;

    const handled = new Set(["name", "message", "stack", "code"]);
    const keys = new Set([
        "cause",
        "errors",
        // The two of a `SuppressedError`, which `using` throws.
        "error",
        "suppressed",
        ...Object.keys(error),
    ]);

    return copyKeys(
        data,
        error,
        [...keys].filter((key) => !handled.has(key)),
        depth,
        state,
    );
}

/** Copies the items of an array, a set or a typed array. */
function copyList(
    items: Iterable<unknown>,
    depth: number,
    state: CopyStateType,
): unknown[] {
    const list: unknown[] = [];
    for (const item of items) {
        if (state.remaining <= 0) {
            list.push("[Truncated]");
            break;
        }

        state.remaining -= 1;
        list.push(copyValue(item, depth + 1, state) ?? null);
    }

    return list;
}

/** Copies a map: an object when every key is text, else a list of entries. */
function copyMap(
    map: Map<unknown, unknown>,
    depth: number,
    state: CopyStateType,
): unknown {
    const keys = [...map.keys()];
    if (keys.every((key) => typeof key === "string")) {
        const object = Object.fromEntries(map as Map<string, unknown>);

        return copyKeys({}, object, keys, depth, state);
    }

    const entries = [...map].filter(
        ([key]) => typeof key !== "string" || !isLeftOutKey(key, state),
    );

    return copyList(entries, depth, state);
}

/** The parameters by name, with a list for a name that is there again. */
function groupParameters(
    parameters: URLSearchParams,
): Map<string, string | string[]> {
    const groups = new Map<string, string | string[]>();
    for (const [name, value] of parameters) {
        const group = groups.get(name);
        if (Array.isArray(group)) group.push(value);
        else groups.set(name, group === undefined ? value : [group, value]);
    }

    return groups;
}

/** Copies the named properties into `target`, without the ones to leave out. */
function copyKeys(
    target: Record<string, unknown>,
    source: object,
    keys: string[],
    depth: number,
    state: CopyStateType,
): Record<string, unknown> {
    for (const key of keys) {
        if (isLeftOutKey(key, state)) continue;
        // The TLS key of a server or of the options of a connection.
        if (key === "key" && "cert" in source) continue;
        const value = readProperty(source, key);
        // Such as the `cause` of an error that has none.
        if (value === undefined) continue;
        if (state.remaining <= 0) {
            // One mark says that this key and the ones after it are missing.
            setProperty(target, key, "[Truncated]", true);
            break;
        }

        state.remaining -= 1;
        // The list of an `AggregateError` is no level of its own: each of its
        // errors is one level below, as a cause is.
        const isErrorList =
            key === "errors" && Array.isArray(value) && isErrorValue(source);
        const copy = copyValue(value, isErrorList ? depth : depth + 1, state);
        if (copy !== undefined) setProperty(target, key, copy, true);
    }

    return target;
}

/**
 * Whether a key looks like a secret, such as `apiKey` or `Set-Cookie`, or holds
 * a stack that was not asked for.
 */
function isLeftOutKey(key: string, state: CopyStateType): boolean {
    // A parameter may name nested keys, such as `user[token]` or `token[0]`.
    if (key.includes("[")) {
        return key.split(/[[\]]+/).some((part) => isLeftOutKey(part, state));
    }
    if (rawHeaderKeys.has(key) || passKeyPattern.test(key)) return true;
    const normalized = key.toLowerCase().replace(/[-_]/g, "");

    return (
        secretKeyPattern.test(normalized) ||
        (!state.includeStack && stackKeyPattern.test(normalized))
    );
}
