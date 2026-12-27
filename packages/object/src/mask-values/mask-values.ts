import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import type { PathSegmentType } from "../types/object-path.type.js";
import { copyLevels } from "../utils/copy-levels.util.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { isContainer } from "../utils/is-container.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import { toSegment } from "../utils/to-segment.util.js";
import { toText } from "../utils/to-text.util.js";
import type { MaskValuesArgumentsType } from "./mask-values.type.js";

/**
 * Returns a copy of an object with the values at chosen keys or paths hidden, for logging.
 *
 * Plain objects, arrays and class instances are searched. A class instance becomes a plain object:
 * of what its `toJSON` method returns when it has one, as `JSON.stringify` would write it, and else
 * of its own properties, with `name`, `message`, `stack`, `cause` and `errors` for an `Error`. When
 * `toJSON` returns text, another plain value or an object with no own properties, such as a `Date`,
 * that value takes the place of an instance that has own properties.
 *
 * A `Map`, a `Headers`, a `URLSearchParams` and a `FormData` become plain objects of their entries,
 * with each key as text; when two keys have the same text, the later one wins, so a parameter given
 * twice shows its last value. The names in a `Headers` come out in lower case, such as
 * `authorization`, and are matched in any case. Every other key is matched exactly.
 *
 * A `URL` becomes a plain object of its parts, with its `searchParams` read as above. A `Request`
 * becomes its `method`, `url` and `headers`, and a `Response` its `status`, `url` and `headers`; the
 * body is not read. A part that is empty is left out. An address written as text is not searched, and
 * neither is a `hash`.
 * A request or a response of Node or Express, received or sent, becomes its `method` or `status`,
 * `url` and `headers` too. Its other properties, such as `rawHeaders`, `socket` and a parsed `body`,
 * are left out.
 *
 * A plain object with a `toJSON` method is read through it too. The method is not in the copy, because
 * it has already been applied.
 *
 * Any other instance with no own properties that `toJSON` does not turn into an object or a list,
 * such as a `Set` or a `Date`, and a typed array are copied by reference with whatever they hold. An
 * object met twice is copied once, so a value that contains itself points to its copy. Anything below
 * 500 levels of nesting is masked. The result has the input type, although a masked value is text and
 * an instance is a plain object.
 *
 * @decision A path masks its last key on the object that holds it, so the key is masked wherever that
 * object appears, such as in a user whose posts link back to the user.
 * @decision A `Map`, a `Headers`, a `URLSearchParams` and a `FormData` are masked by key like an
 * object, because logged sessions, headers and form bodies often hold a token.
 * @decision The names of headers are matched in any case, because HTTP reads them that way and
 * `Authorization` is the usual spelling.
 * @decision A `URL`, a `Request`, a `Response` and those of Node or Express are masked by their parts,
 * because a query string or a header often holds a token.
 * @decision Masking the `message` of an error masks its `stack` too, because the stack repeats the
 * message.
 * @decision A plain object is read through its `toJSON` like an instance, and the copy has no
 * `toJSON`, because `JSON.stringify` would run it on the copy and could write a masked value again.
 *
 * @example
 * maskValues({ object: { user: "ann", auth: { token: "abc" } }, keys: ["token"] });
 * // { user: "ann", auth: { token: "***" } }
 *
 * @example
 * maskValues({ object: { card: ["4111", "x"] }, paths: ["card[0]"], mask: "-" });
 * // { card: ["-", "x"] }
 */
export function maskValues<Source extends object>({
    object,
    keys = [],
    paths = [],
    mask = "***",
}: MaskValuesArgumentsType<Source>): Source {
    const maskedKeys = new Set(keys);
    const maskedNames = new Set(keys.map((key) => key.toLowerCase()));
    // The keys that paths mask, by the object that holds them.
    const maskedByPath = new Map<object, Set<string>>();
    // What each object is read as, so it is read once.
    const known = new Map<unknown, SearchableType>();
    for (const path of paths) markPath(parseObjectPath(path));

    return copyLevels({
        root: readKept(object),
        toEmpty: (node) => {
            const { search } = read(node);

            return search && emptyLike(search);
        },
        fill: fillMasked,
        toBelow: () => mask,
    }) as Source;

    /** Marks the key a path ends at on the object that holds it, or nothing for a missing path. */
    function markPath(segments: readonly PathSegmentType[]): void {
        let node: unknown = object;
        for (const [index, segment] of segments.entries()) {
            const { search, isHeaders } = read(node);
            const key = isHeaders ? String(segment).toLowerCase() : segment;
            if (search === undefined || !Object.hasOwn(search, key)) return;

            if (index === segments.length - 1) {
                const marked = maskedByPath.get(search) ?? new Set();
                maskedByPath.set(search, marked.add(String(key)));
            }

            node = (search as Record<PathSegmentType, unknown>)[key];
        }
    }

    /** Copies what one object is read as, with the chosen keys masked. */
    function fillMasked(
        node: object,
        target: object,
        copy: (value: unknown) => unknown,
    ): void {
        const { search, isHeaders } = read(node) as {
            search: object;
            isHeaders?: boolean;
        };
        const names = isHeaders ? maskedNames : maskedKeys;
        const marked = maskedByPath.get(search);
        const isMasked = (key: string): boolean =>
            (names.has(key) && typeof toSegment(search, key) === "string") ||
            marked?.has(key) === true;
        for (const [key, value] of Object.entries(search)) {
            if (key === "toJSON" && typeof value === "function") continue;

            // The stack of an error starts with its message.
            const isHidden =
                isMasked(key) ||
                (key === "stack" &&
                    node instanceof Error &&
                    isMasked("message"));
            defineKey(target, key, isHidden ? mask : copy(readKept(value)));
        }
    }

    /** Returns what is kept of a value that is not searched, and any other value as it is. */
    function readKept(node: unknown): unknown {
        if (typeof node !== "object") return node;

        const { search, keep } = read(node);

        return search === undefined ? keep : node;
    }

    /** Reads a value as `toSearchable` does, and one that is searched only once. */
    function read(node: unknown): SearchableType {
        const result = known.get(node) ?? toSearchable(node);
        if (result.search !== undefined) known.set(node, result);

        return result;
    }
}

/** What is searched for masked values, or else what goes into the copy as it is. */
type SearchableType = {
    search?: object;
    keep?: unknown;
    /** Whether `search` holds the entries of a `Headers`, whose names are lower case. */
    isHeaders?: boolean;
};

/** Reads a value as what is searched, or as what is kept. */
function toSearchable(node: unknown): SearchableType {
    if (typeof node !== "object" || node === null) return { keep: node };
    if (ArrayBuffer.isView(node)) return { keep: node };

    const { toJSON } = node as { toJSON?: () => unknown };
    // The text `toJSON` gives for a URL would show its query.
    const isWritten = typeof toJSON === "function" && !(node instanceof URL);
    const written = isWritten ? toJSON.call(node) : node;
    if (written === node && node instanceof Error) {
        return { search: readError(node) };
    }

    const search = readParts(written) ?? readEntries(written);
    if (search !== undefined) {
        return { search, isHeaders: written instanceof Headers };
    }

    if (written instanceof HeaderRecord) {
        return { search: { ...written }, isHeaders: true };
    }

    // An instance kept with own properties would still show them.
    if (isKeptWhole(written)) {
        return { keep: hasOwnKeys(node) ? written : node };
    }

    return {
        // A copy reads each getter once, so a path and the copy meet the same nested objects.
        search: Array.isArray(written) ? written : { ...(written as object) },
    };
}

/** Reads an error with the properties that are not enumerable: its text, cause and inner errors. */
function readError(error: Error): object {
    const { name, message, stack } = error;
    const inner = ["cause", "errors"]
        .filter((key) => Object.hasOwn(error, key))
        .map((key) => [
            key,
            (error as unknown as Record<string, unknown>)[key],
        ]);

    return { ...error, ...Object.fromEntries(inner), name, message, stack };
}

/** Reads the parts of a `URL`, a `Request` or a `Response`, or gives nothing for any other value. */
function readParts(value: unknown): object | undefined {
    if (value instanceof URL) {
        const { protocol, username, password, host, pathname, hash } = value;
        const { searchParams } = value;

        return withoutEmptyText({
            protocol,
            username,
            password,
            host,
            pathname,
            searchParams,
            hash,
        });
    }

    if (typeof value !== "object" || value === null || isContainer(value)) {
        return undefined;
    }

    const nodeHeaders = readNodeHeaders(value);
    if (nodeHeaders) return readNodeMessage(value, nodeHeaders);
    if (!(value instanceof Request || value instanceof Response)) {
        return undefined;
    }

    const { headers } = value;
    const url = value.url && new URL(value.url);

    return withoutEmptyText(
        value instanceof Request
            ? { method: value.method, url, headers }
            : { status: value.status, url, headers },
    );
}

/** A request or a response of `node:http` or `node:http2`, received or sent. */
type NodeMessageType = {
    method?: string | null;
    statusCode?: number | null;
    /** The address of a received request. */
    url?: string;
    /** The address of a sent request. */
    path?: string;
    /** The whole address in Express, where a router shortens `url`. */
    originalUrl?: string;
    /** A received message holds its headers here and in the list `rawHeaders`. */
    headers?: object;
    rawHeaders?: string[];
    /** A sent message holds its headers here and as one text. */
    getHeaders?: () => object;
    headersSent?: boolean;
};

/** Reads the headers of a message of Node, or gives nothing for any other value. */
function readNodeHeaders(message: NodeMessageType): object | undefined {
    const { headers, rawHeaders, getHeaders, headersSent } = message;
    if (Array.isArray(rawHeaders) && typeof headers === "object") {
        return headers;
    }

    return typeof getHeaders === "function" && typeof headersSent === "boolean"
        ? getHeaders.call(message)
        : undefined;
}

/** Reads the parts of a message of Node, whose address is text without a host. */
function readNodeMessage(message: NodeMessageType, headers: object): object {
    const { method, statusCode, path = "", url = path } = message;
    const { originalUrl = url } = message;
    const [pathname, ...query] = originalUrl.split("?");

    return withoutEmptyText({
        method: method ?? "",
        status: statusCode ?? "",
        url: originalUrl
            ? { pathname, searchParams: new URLSearchParams(query.join("?")) }
            : "",
        headers: new HeaderRecord(headers),
    });
}

/** Headers as a plain record, because a `Headers` refuses some of the values Node can hold. */
class HeaderRecord {
    [name: string]: unknown;

    constructor(headers: object) {
        for (const [name, value] of Object.entries(headers)) {
            // `:path` of HTTP/2 repeats the address with its query.
            if (!name.startsWith(":")) {
                defineKey(this, name.toLowerCase(), value);
            }
        }
    }
}

/** Copies an object without the keys that hold empty text. */
function withoutEmptyText(object: object): object {
    return Object.fromEntries(
        Object.entries(object).filter(([, value]) => value !== ""),
    );
}

/** Reads a value that `isKeyed` accepts as a plain object, or gives nothing for any other value. */
function readEntries(value: unknown): object | undefined {
    if (!isKeyed(value)) return undefined;

    return Object.fromEntries(
        [...value].map(([key, item]) => [toText(key), item]),
    );
}

/** Says whether a value holds its entries outside its own properties. */
function isKeyed(value: unknown): value is Iterable<[unknown, unknown]> {
    return (
        value instanceof Map ||
        value instanceof Headers ||
        value instanceof URLSearchParams ||
        value instanceof FormData
    );
}

/** Says whether a value has nothing to search: a plain value, or an object without own keys. */
function isKeptWhole(value: unknown): boolean {
    if (isContainer(value)) return false;
    if (typeof value !== "object" || value === null) return true;

    return ArrayBuffer.isView(value) || !hasOwnKeys(value);
}

/** Says whether an object has own string keys. */
function hasOwnKeys(value: object): boolean {
    return Object.keys(value).length > 0;
}
