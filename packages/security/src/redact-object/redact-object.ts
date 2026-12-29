import { createSpanFinder, createSpanWriter } from "../utils/redaction.util.js";
import type {
    RedactionDetectorType,
    RedactionRangeType,
} from "../types/redaction.type.js";
import {
    isSensitiveName,
    normalizeName,
} from "../utils/sensitive-name.util.js";
import { findUrlSecretRanges, urlSecretNames } from "../utils/url.util.js";
import type {
    RedactObjectArgumentsType,
    RedactObjectFindingType,
    RedactObjectResultType,
} from "./redact-object.type.js";

/** Where a value sits: keys and indexes from the top. */
type PathType = (string | number)[];

/** What one object holds, read without trusting it. */
type ContentType =
    | { type: "value"; value: unknown }
    | { type: "list"; items: unknown[] }
    | { type: "record" | "query"; entries: [string, unknown][] };

/**
 * How far the walk of one object got, to tell whether it is part of a loop:
 * Tarjan's algorithm for strongly connected components. A copy that is part of
 * a loop is not shared, since the JSON text of a few dozen records that all
 * refer to each other would then never end.
 */
type VisitType = {
    /** The place of the object in the order of the walk. */
    order: number;
    /** The earliest `order` of an unfinished object it leads back to. */
    lowest: number;
    /** Whether the loop it may belong to is not fully walked. */
    isOpen: boolean;
    /** Whether it can be reached from itself. */
    isLooping: boolean;
};

// Deeper than real data, and far from the end of the call stack.
const greatestDepth = 100;
const unreadable = "[Unreadable]";
// Where Node keeps what a message or socket sends.
const rawTextNames = new Set(["_header", "outputData", "_pendingData"]);

/**
 * Copies an object, such as a request or an error, with its secrets and
 * personal data hidden, before it is logged or sent to a model.
 *
 * The whole value under a secret key is hidden. A key is secret when its name
 * ends in `token`, `secret`, `password`, `passwd`, `passphrase`, `seed_phrase`,
 * `mnemonic`, `password_salt`, `api_key`, `app_key`, `secret_key`,
 * `secret_key_base`, `secret_string`, `secret_value`, `secret_binary`,
 * `access_key`, `private_key`, `encryption_key`, `signing_key`,
 * `subscription_key`, `auth_key`, `account_key`, `master_key`, `hmac_key`,
 * `jwt_key`, `client_key`, `client_key_data`, `session_key`,
 * `service_role_key`, `functions_key`, `connection_string`, `signature`,
 * `credential`, `cookie`, `authorization`, `authorization_code`, `device_code`,
 * `code_verifier`, `client_assertion`, `saml_assertion`, `saml_response`,
 * `recovery_code`, `backup_code` or `security_stamp`, also in the plural for
 * `secret`, `password`, `api_key`, `private_key`, `credential`, `cookie`,
 * `recovery_code`, `backup_code`, `refresh_token`, `access_token`, `auth_token`
 * and `api_token`; `tokens` and `maxTokens` stay. It is also secret when the
 * whole name is `auth`, `redis_auth`, `aspxauth`, `jwt`, `totp`, `session`,
 * `session_id`, `jsessionid`, `aspnet_session_id`, an access key id or a
 * signed-URL credential, or a short credential: `pass`, `pwd`, `pw`, `psw`,
 * `pswd`, `passcode`, `user_pass`, `user_pwd`, `db_pass`, `pin`, `user_pin`,
 * `card_pin`, `cvv`, `cvc`, `otp` or `otp_code`. A number and the words
 * `confirmation`, `confirm`, `verify`, `repeat`, `retype`, `again`, `new`,
 * `old`, `current`, `hash`, `hashed`, `digest`, `base64` and `b64` at the end
 * of a name are left out first, so `password2`, `new_password_confirmation` and
 * `password_digest` are secret. A short credential may also start with `new`,
 * `old`, `current`, `repeat`, `retype`, `verify` or `confirm`, as `new_pin`
 * does, and `pass`, `pwd`, `pw`, `psw`, `pswd`, `passcode`, `cvv`, `cvc` and
 * `otp` count as the last word of a longer name, as in `SMTP_PASS` or
 * `card_cvc`. Case, `-`, `_`, `.` and spaces do not count, and
 * `user[password]`, `password[0]` and `password[first]` are read as `password`.
 * `null`, `undefined`, `""` and booleans stay. The same holds for the value of
 * a `[name, value]` pair in a list, of a `rawHeaders` list and of a
 * `{ name, value }` or `{ key, value }` object whose name is secret, also
 * written `{ Name, Value }` or `{ Key, Value }`. Every other string, and every
 * key, is searched as `redactText` does. With the secret kind on, URL passwords
 * and secret parameters inside a string, those named in `keys` too, are hidden,
 * in a word with a `;name=value` parameter only when it also holds a `/`, `?`
 * or `#`; a `)`, `,`, `.` or `;` before white space or the end of the string is
 * left out of them. A string that is wholly `name=value&name=value`, such as a
 * form body, is read as a query, also with a `&` or white space after it, and
 * so is a single `name=value` whose name is a secret parameter or in `keys`. A
 * string that is wholly a JSON object or list, such as a request body, is read
 * as one and written back as JSON when something in it is hidden; an integer of
 * 16 digits or more is read and written as text, so no digit is lost and it is
 * searched like one. Only the data read is searched, not the JSON text around
 * it, and of a repeated name only the last value is kept when the text is
 * written again. A JSON text that was cut off is searched as any other string.
 * The `message` that a `stack` beside it repeats is read there as it is in
 * `message`. Numbers under other keys stay. With `"namedSecret"` in `kinds`,
 * the value written after a secret name inside a string, as in
 * `password=hunter2`, is hidden too.
 *
 * A placeholder that a string already holds is given to no value of that
 * string. A value of another string may get it, so `restoreText` on the first
 * string then writes that value there.
 *
 * The copy holds plain data. A `Map`, `Headers`, `URLSearchParams` or
 * `FormData` becomes an object, a repeated name a list. A `Map` with a key that
 * is not a string becomes a list of `[key, value]` pairs. A `Set` becomes a
 * list, a `Date` its ISO text and an `Error` an object with its `name`,
 * `message`, `stack`, `cause` and own properties. With the secret kind on, the
 * `code`, `key`, `sig` and `sid` of a `URLSearchParams` are hidden, as in a
 * URL. An object with `toJSON` is copied from its result; an `Error` with one
 * keeps its `name` and `stack` too. A `Request` or `Response` becomes its
 * `method` or `status`, `url` and `headers`, without the body; a Node
 * `IncomingMessage`, such as an Express request, keeps its own properties and
 * `headers`, and so does a `ServerResponse` or `ClientRequest`, without the raw
 * text it sends. Binary data, a `Blob` or `File` included, becomes `[Binary]`,
 * a function `[Function]`, a symbol `[Symbol]`, a reference back to a parent
 * `[Circular]`, data more than 100 levels deep `[Too deep]`, and what cannot be
 * read `[Unreadable]`. An object held in two places is copied once: both places
 * hold the same copy, and `findings` lists what is in it at the first place
 * only; a `[Too deep]` cut made there shows at the other places too. An object
 * that is part of a loop is copied at the first place, and each later reference
 * to it is `[Circular]`. `JSON.stringify` writes a shared copy at each place,
 * which can be very long when many objects share others level after level.
 * Nothing is mutated. Only an error thrown by your own `find` or `replacement`
 * is passed on, and a string with one run of millions of characters without a
 * break can throw a `RangeError`.
 *
 * @decision A name that ends in `base64` or `b64`, such as `PRIVATE_KEY_BASE64`, is as secret as the name before it: the encoding hides nothing.
 * @decision `code`, `key`, `sig` and `sid` are hidden in a `URLSearchParams` as in a URL: it holds the same data.
 * @example
 * redactObject({ value: { password: "hunter2", mail: "jane@example.com" } }).value
 * // { password: "[REDACTED]", mail: "[EMAIL_1]" }
 * redactObject({ value: { url: "/cb?code=abc", retries: 2 } }).value
 * // { url: "/cb?code=[SECRET_1]", retries: 2 }
 * redactObject({ value: { body: '{"pin":1234,"id":7}' } }).value
 * // { body: '{"pin":"[REDACTED]","id":7}' }
 * redactObject({ value: { licence: "X42" }, keys: ["licence"], replacement: "***" }).value
 * // { licence: "***" }
 * @see {@link redactText} Redacts one string, with the same options.
 * @see {@link redactUrl} Redacts one URL.
 * @see {@link createValueDetector} Finds values you already know.
 * @see {@link restoreText} Puts the values of a string back.
 */
export function redactObject(
    input: RedactObjectArgumentsType,
): RedactObjectResultType {
    const { value, keys = [], replacement, vault, kinds, ...options } = input;
    const moreNames = new Set(keys.map((name) => normalizeName(name)));
    const writer = createSpanWriter({
        ...(replacement === undefined ? {} : { replacement }),
        ...(vault === undefined ? {} : { vault }),
    });
    const isFindingSecrets = kinds === undefined || kinds.includes("secret");
    const parameterNames = new Set([
        ...(isFindingSecrets ? urlSecretNames : []),
        ...moreNames,
    ]);
    const findSpans = createSpanFinder({
        ...options,
        secretNames: keys,
        ...(kinds === undefined ? {} : { kinds }),
        detectors: [
            ...(options.detectors ?? []),
            ...(isFindingSecrets ? [createUrlDetector(parameterNames)] : []),
        ],
    });
    const findings: RedactObjectFindingType[] = [];
    const visits = new Map<object, VisitType>();
    // The keys with nothing to hide. Many records share them, so each is
    // searched once.
    const plainKeys = new Set<string>();
    // The objects being walked, the innermost last.
    const parents: VisitType[] = [];
    // Those, and the finished ones whose loop is not fully walked.
    const open: VisitType[] = [];
    let walked = 0;
    // How many values were cut for their depth.
    let cuts = 0;
    // The copy of each object, one for each way a list is read, so that an
    // object held in many places is walked once.
    const copies = new Map<object, Map<string, unknown>>();

    /**
     * Writes a string with what is found in it hidden. `offset` is where a part
     * of a string starts in it.
     */
    function redactString(text: string, path: PathType, offset = 0): string {
        const written = writer.write(text, findSpans(text));
        for (const finding of written.findings) {
            findings.push({
                ...finding,
                path,
                start: finding.start + offset,
                end: finding.end + offset,
            });
        }

        return written.text;
    }

    /** Writes a key with what is found in it hidden. */
    function redactKey(key: string, path: PathType): string {
        if (plainKeys.has(key)) return key;

        const count = findings.length;
        const written = redactString(key, path);
        if (findings.length === count) plainKeys.add(key);

        return written;
    }

    /**
     * Hides what is in a string that is wholly a JSON object or list, or gives
     * `undefined` for any other string.
     */
    function redactJson(
        text: string,
        path: PathType,
        name: string,
    ): string | undefined {
        const json = readJson(text);
        if (json === undefined) return undefined;

        const count = findings.length;
        const cutCount = cuts;
        const written = copy(json.value, path, name);
        // The text of a repeated name is in no value that was searched.
        const isUnchanged =
            findings.length === count &&
            cuts === cutCount &&
            !json.hasRepeatedName;

        return isUnchanged ? text : JSON.stringify(written);
    }

    /**
     * Writes the stack of an error with what is found in it hidden. The message
     * it repeats is read on its own, since a JSON text or a form body is known
     * only as a whole string.
     */
    function redactStack(
        stack: string,
        message: string,
        path: PathType,
    ): string {
        const start = stack.indexOf(message);
        const end = start + message.length;
        // Text that touches the end may form one value with it.
        const isWhole = end === stack.length || stack[end] === "\n";
        if (message === "" || start === -1 || !isWhole) {
            return redactString(stack, path);
        }

        return (
            redactString(stack.slice(0, start), path) +
            (redactJson(message, path, "") ??
                redactString(message, path, start)) +
            redactString(stack.slice(end), path, end)
        );
    }

    /** Hides a whole value because of the name it sits under. */
    function hide(secret: unknown, path: PathType): unknown {
        if (
            secret === undefined ||
            secret === null ||
            secret === "" ||
            typeof secret === "boolean"
        ) {
            return secret;
        }

        let substitute = "[REDACTED]";
        if (typeof replacement === "string") {
            substitute = replacement;
        } else if (replacement !== undefined && typeof secret === "string") {
            substitute = replacement("sensitiveKey", secret);
        }

        findings.push({
            kind: "sensitiveKey",
            path,
            replacement: substitute,
        });

        return substitute;
    }

    /** The redacted copy of any value. */
    function copy(source: unknown, path: PathType, name: string): unknown {
        if (typeof source === "string") {
            // What is read as JSON is searched as data, not again as text.
            return redactJson(source, path, name) ?? redactString(source, path);
        }
        if (typeof source === "function") return "[Function]";
        if (typeof source === "symbol") return "[Symbol]";
        if (typeof source !== "object" || source === null) return source;
        const seen = visits.get(source);
        if (seen?.isOpen === true) {
            // It leads here and this leads back to it.
            seen.isLooping = true;
            const parent = parents.at(-1) as VisitType;
            parent.lowest = Math.min(parent.lowest, seen.order);

            return "[Circular]";
        }
        if (seen?.isLooping === true) return "[Circular]";
        if (path.length >= greatestDepth) {
            cuts += 1;

            return "[Too deep]";
        }

        // Under `rawHeaders` or inside a list, a list can hide more.
        const context = `${normalizeName(name) === "rawheaders"} ${
            typeof path.at(-1) === "number"
        }`;
        const known = copies.get(source) ?? new Map<string, unknown>();
        if (known.has(context)) return known.get(context);

        const content = readContent(source);
        walked += 1;
        const visit: VisitType = {
            order: walked,
            lowest: walked,
            isOpen: true,
            isLooping: false,
        };
        visits.set(source, visit);
        parents.push(visit);
        open.push(visit);
        let result: unknown;
        if (content.type === "list") {
            result = copyList(content.items, path, name);
        } else if (content.type === "value") {
            result = copy(content.value, path, name);
        } else {
            const isQuery = content.type === "query";
            const secretNames = isQuery ? parameterNames : moreNames;
            result = copyRecord(content.entries, path, secretNames);
        }

        parents.pop();
        closeVisit(visit);
        copies.set(source, known.set(context, result));

        return result;
    }

    /** Ends the walk of an object, and of its loop when it began there. */
    function closeVisit(visit: VisitType): void {
        if (visit.lowest < visit.order) {
            const parent = parents.at(-1) as VisitType;
            parent.lowest = Math.min(parent.lowest, visit.lowest);

            return;
        }

        const loop = open.splice(open.lastIndexOf(visit));
        for (const member of loop) {
            member.isOpen = false;
            member.isLooping ||= loop.length > 1;
        }
    }

    /** The redacted copy of a list, also of one that holds header pairs. */
    function copyList(
        items: unknown[],
        path: PathType,
        name: string,
    ): unknown[] {
        const isRawHeaders = normalizeName(name) === "rawheaders";
        const isPair =
            typeof path.at(-1) === "number" &&
            items.length === 2 &&
            isSecretName(items[0]);

        return items.map((item, index) => {
            const isHeaderValue =
                (isRawHeaders &&
                    index % 2 === 1 &&
                    isSecretName(items[index - 1])) ||
                (isPair && index === 1);

            return isHeaderValue
                ? hide(item, [...path, index])
                : copy(item, [...path, index], "");
        });
    }

    /**
     * The redacted copy of named values. `secretNames` are the normalized names
     * that hold a secret besides the sensitive ones.
     */
    function copyRecord(
        entries: [string, unknown][],
        path: PathType,
        secretNames: ReadonlySet<string>,
    ): Record<string, unknown> {
        const valueKeys = new Set<string>(
            entries
                .filter(
                    ([key, item]) =>
                        /^(?:[Nn]ame|[Kk]ey)$/.test(key) && isSecretName(item),
                )
                // AWS results capitalise both names of a pair.
                .map(([key]) => (/^[NK]/.test(key) ? "Value" : "value")),
        );
        const message = entries.find(([key]) => key === "message")?.[1];
        const copied = new Map<string, unknown>();
        // The last number given to a text that hides more than one key.
        const lastCounts = new Map<string, number>();
        for (const [key, item] of entries) {
            const hiddenKey = redactKey(key, path);
            let written = hiddenKey;
            let count = lastCounts.get(hiddenKey) ?? 1;
            while (copied.has(written)) {
                count += 1;
                written = `${hiddenKey} ${count}`;
            }

            lastCounts.set(hiddenKey, count);
            const itemPath = [...path, written];
            const isHidden =
                isSensitiveName(key, secretNames) || valueKeys.has(key);
            if (isHidden) {
                copied.set(written, hide(item, itemPath));
            } else if (
                key === "stack" &&
                typeof item === "string" &&
                typeof message === "string"
            ) {
                copied.set(written, redactStack(item, message, itemPath));
            } else {
                copied.set(written, copy(item, itemPath, key));
            }
        }

        return Object.fromEntries(copied);
    }

    /** Whether `name` is a string that names a secret. */
    function isSecretName(name: unknown): boolean {
        return typeof name === "string" && isSensitiveName(name, moreNames);
    }

    const copied = copy(value, [], "");

    return { value: copied, vault: writer.vault, findings };
}

/**
 * Creates the detector of URL passwords and secret parameters, in the words of
 * a string or in the whole of a form body. `parameterNames` are normalized.
 */
function createUrlDetector(
    parameterNames: ReadonlySet<string>,
): RedactionDetectorType {
    return {
        kind: "secret",
        find: (text) =>
            isFormBody(text, parameterNames)
                ? findFormRanges(text, parameterNames)
                : findWordRanges(text, parameterNames),
    };
}

/** The object or list that a JSON text holds, or `undefined`. */
function readJson(
    text: string,
): { value: unknown; hasRepeatedName: boolean } | undefined {
    if (!/^\s*[[{]/.test(text)) return undefined;

    let names = 0;
    let isInString = false;
    try {
        // `JSON.parse` takes no byte order mark and would round a long integer.
        // An expression for a whole string would overflow the stack on
        // millions of escapes, so each quote is met on its own.
        const exact = text
            .replace(/^\uFEFF/, "")
            .replaceAll(
                /(?:\\.){1,64}|"([ \t\r\n]*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
                (match, colon: string | undefined) => {
                    if (match.startsWith('"')) {
                        if (isInString && colon !== undefined) names += 1;
                        isInString = !isInString;
                    }

                    return !isInString && /^-?\d{16,}$/.test(match)
                        ? `"${match}"`
                        : match;
                },
            );
        const value = JSON.parse(exact) as unknown;

        return { value, hasRepeatedName: countNames(value) < names };
    } catch {
        return undefined;
    }
}

/** How many names the objects of parsed JSON hold, at any depth. */
function countNames(value: unknown): number {
    let count = 0;
    // A list of what is left, since deep JSON would overflow the call stack.
    const pending = [value];
    while (pending.length > 0) {
        const item = pending.pop();
        if (typeof item !== "object" || item === null) continue;
        const children: unknown[] = Object.values(item);
        if (!Array.isArray(item)) count += children.length;
        for (const child of children) pending.push(child);
    }

    return count;
}

/**
 * Whether a string is a form body: two or more pairs, or one pair under a
 * secret name. One pair under another name is more often not a form.
 */
function isFormBody(
    text: string,
    parameterNames: ReadonlySet<string>,
): boolean {
    // Pairs, then at most a `&` and white space. Split, since one expression
    // for all pairs overflows the stack on millions of them.
    const pairs = text.trimEnd().replace(/&$/, "");
    if (/^[^=&]*[/?#]|\s/.test(pairs)) return false;
    const [first, ...rest] = pairs.split("&") as [string, ...string[]];
    if (![first, ...rest].every((pair) => pair.indexOf("=") > 0)) return false;

    const name = first.slice(0, first.indexOf("="));

    return rest.length > 0 || isSensitiveName(name, parameterNames);
}

/** The secret values of a form body. */
function findFormRanges(
    text: string,
    parameterNames: ReadonlySet<string>,
): RedactionRangeType[] {
    // A `#` in a form body does not start a fragment.
    const query = `?${text.trimEnd().replaceAll("#", "_")}`;

    return findUrlSecretRanges(query, parameterNames).map(({ start, end }) => ({
        start: start - 1,
        end: end - 1,
    }));
}

/** The secrets of the URLs among the words of a string. */
function findWordRanges(
    text: string,
    parameterNames: ReadonlySet<string>,
): RedactionRangeType[] {
    return [...text.matchAll(/[^\s"'<>]+/g)].flatMap((word) => {
        // A mark that ends the clause around a URL is not part of it.
        const next = text[word.index + word[0].length];
        const url =
            next === undefined || /\s/.test(next)
                ? word[0].replace(/(?<![),.;])[),.;]+$/, "")
                : word[0];
        // Plain checks, since a long word can hold many `?` and `//`.
        const hasParameter =
            url.includes("=") &&
            (/[?#]/.test(url) || (url.includes(";") && url.includes("/")));
        if (!hasParameter && !(url.includes("//") && url.includes("@"))) {
            return [];
        }

        return findUrlSecretRanges(url, parameterNames).map(
            ({ start, end }) => ({
                start: word.index + start,
                end: word.index + end,
            }),
        );
    });
}

/** Reads an object; anything that throws gives `[Unreadable]`. */
function readContent(source: object): ContentType {
    try {
        return readKnownContent(source);
    } catch {
        return { type: "value", value: unreadable };
    }
}

/** Reads the built-in shapes, then `toJSON`, errors and own properties. */
function readKnownContent(source: object): ContentType {
    if (Array.isArray(source)) {
        return {
            type: "list",
            items: Array.from(source.keys(), (index) =>
                readProperty(source, index),
            ),
        };
    }

    const tag = Object.prototype.toString.call(source).slice(8, -1);
    const binaryTags = ["ArrayBuffer", "SharedArrayBuffer", "Blob", "File"];
    if (ArrayBuffer.isView(source) || binaryTags.includes(tag)) {
        return { type: "value", value: "[Binary]" };
    }
    if (source instanceof Date) {
        const isValid = !Number.isNaN(source.getTime());

        return {
            type: "value",
            value: isValid ? source.toISOString() : "Invalid Date",
        };
    }
    if (source instanceof RegExp) {
        return { type: "value", value: String(source) };
    }
    if (source instanceof Set) {
        return { type: "list", items: [...(source as Set<unknown>)] };
    }

    if (["Map", "Headers", "URLSearchParams", "FormData"].includes(tag)) {
        return readEntries(
            source as Map<unknown, unknown>,
            tag === "URLSearchParams" ? "query" : "record",
        );
    }
    if (tag === "String" || tag === "Number" || tag === "Boolean") {
        return { type: "value", value: source.valueOf() };
    }
    if (tag === "Request" || tag === "Response") return readMessage(source);
    if (isNodeMessage(source)) return readNodeMessage(source);
    if (isNodeSender(source)) return readNodeSender(source);
    const toJson: unknown = (source as { toJSON?: unknown }).toJSON;
    if (typeof toJson === "function") {
        const plain: unknown = toJson.call(source);
        if (plain !== source) {
            if (source instanceof Error) return readErrorJson(source, plain);

            // Its result is read as it is, so `toJSON` cannot chain forever.
            return typeof plain === "object" && plain !== null
                ? readProperties(plain)
                : { type: "value", value: plain };
        }
    }
    if (source instanceof Error) return readError(source);

    const content = readProperties(source);
    const isOpaque =
        tag !== "Object" &&
        content.type === "record" &&
        content.entries.length === 0;

    return isOpaque ? { type: "value", value: unreadable } : content;
}

/** One property, also when its getter throws. */
function readProperty(source: object, name: string | number): unknown {
    try {
        return (source as Record<string | number, unknown>)[name];
    } catch {
        return unreadable;
    }
}

/**
 * The entries of a map-like object, or its `[key, value]` pairs when a key is
 * not text, since two such keys may have the same text. `type` is what the
 * entries are.
 */
function readEntries(
    source: Map<unknown, unknown>,
    type: "record" | "query",
): ContentType {
    const entries = [...source.entries()];
    const isNamed = entries.every(
        (entry): entry is [string, unknown] => typeof entry[0] === "string",
    );

    return isNamed
        ? { type, entries: groupByName(entries) }
        : { type: "list", items: entries };
}

/** What a `fetch` request or response says about itself, without the body. */
function readMessage(source: object): ContentType {
    return {
        type: "record",
        entries: ["method", "url", "status", "headers"]
            .filter((name) => name in source)
            .map((name) => [name, readProperty(source, name)]),
    };
}

/**
 * Whether an object is a Node request or response that came in, whose
 * `headers` is a getter of its class and so no own property.
 */
function isNodeMessage(source: object): boolean {
    return (
        Object.hasOwn(source, "rawHeaders") &&
        "headers" in source &&
        !Object.hasOwn(source, "headers")
    );
}

/** The own properties of a Node message, and its `headers`. */
function readNodeMessage(source: object): ContentType {
    return {
        type: "record",
        entries: [...Object.keys(source), "headers"].map((name) => [
            name,
            readProperty(source, name),
        ]),
    };
}

/** Whether an object is a Node message that goes out, or a socket. */
function isNodeSender(source: object): boolean {
    return (
        Object.hasOwn(source, "_pendingData") ||
        (Object.hasOwn(source, "_header") && "getHeaders" in source)
    );
}

/**
 * The own properties of a Node message that goes out, with its `path` and
 * `headers`, or of a socket. What is left out holds headers and body as raw text.
 */
function readNodeSender(source: object): ContentType {
    const { getHeaders } = source as { getHeaders?: () => unknown };
    const entries = [...new Set([...Object.keys(source), "path"])]
        .filter((name) => name in source && !rawTextNames.has(name))
        .map((name): [string, unknown] => [name, readProperty(source, name)]);
    if (getHeaders !== undefined) {
        entries.push(["headers", getHeaders.call(source)]);
    }

    return { type: "record", entries };
}

/**
 * What the `toJSON` of an error gives, with the error's `name` and `stack`. A
 * result that is not a plain set of properties stands for the message.
 */
function readErrorJson(error: Error, plain: unknown): ContentType {
    const given: [string, unknown][] =
        typeof plain === "object" && plain !== null && !Array.isArray(plain)
            ? Object.keys(plain).map((name) => [
                  name,
                  readProperty(plain, name),
              ])
            : [["message", plain]];
    const entries = new Map<string, unknown>([
        ["name", readProperty(error, "name")],
        ...given,
    ]);
    if (!entries.has("stack")) {
        entries.set("stack", readProperty(error, "stack"));
    }

    return { type: "record", entries: [...entries] };
}

/** The own enumerable properties, or the items of a list. */
function readProperties(source: object): ContentType {
    if (Array.isArray(source)) return readKnownContent(source);

    return {
        type: "record",
        entries: Object.keys(source).map((name) => [
            name,
            readProperty(source, name),
        ]),
    };
}

/** The name, message, stack, causes and own properties of an error. */
function readError(error: Error): ContentType {
    const names = new Set([
        "name",
        "message",
        "stack",
        "cause",
        "errors",
        ...Object.keys(error),
    ]);

    return {
        type: "record",
        entries: [...names]
            .filter((name) => name in error)
            .map((name) => [name, readProperty(error, name)]),
    };
}

/** The entries with the values of one name together. */
function groupByName(entries: [string, unknown][]): [string, unknown][] {
    const groups = new Map<string, unknown[]>();
    for (const [name, item] of entries) {
        const group = groups.get(name);
        if (group === undefined) {
            groups.set(name, [item]);
        } else {
            group.push(item);
        }
    }

    return [...groups].map(([name, items]) => [
        name,
        items.length === 1 ? items[0] : items,
    ]);
}
