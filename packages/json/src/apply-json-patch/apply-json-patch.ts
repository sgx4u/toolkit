import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import type { JsonPatchOperationType } from "../types/json-patch.type.js";
import { isEqualJson } from "../utils/json-data.util.js";
import { missing, readChild, readPath } from "../utils/json-pointer.util.js";
import type { ApplyJsonPatchArgumentsType } from "./apply-json-patch.type.js";

/**
 * Applies an RFC 6902 JSON Patch and returns the edited document.
 *
 * All six operations are supported. The patch is atomic: when one operation
 * cannot apply, such as a failed `test`, a missing target or an attempt to
 * remove the whole document, the result is `undefined`. The input is not
 * changed; parts that no operation touches are shared with it. An object or
 * array that the operations change is copied once per call, so a long patch
 * stays fast. A `__proto__` path cannot be applied.
 *
 * @example
 * applyJsonPatch({ document: { a: 1 }, patch: [{ op: "add", path: "/b", value: 2 }] }); // { a: 1, b: 2 }
 * applyJsonPatch({ document: { a: 1 }, patch: [{ op: "remove", path: "/x" }] }); // undefined
 * @see {@link createJsonPatch}
 */
export function applyJsonPatch({
    document,
    patch,
}: ApplyJsonPatchArgumentsType): unknown {
    const owned = new WeakSet<object>();
    let result = document;
    for (const operation of patch) {
        result = applyOperation(result, operation, owned);
        if (result === missing) return undefined;
    }

    return result;
}

/**
 * Applies one operation, or returns `missing`. `owned` holds the objects and
 * arrays that this call made; they are edited in place, and each is in one
 * place only.
 */
function applyOperation(
    document: unknown,
    operation: JsonPatchOperationType,
    owned: WeakSet<object>,
): unknown {
    const path = parseJsonPointer(operation.path);
    if (path === undefined) return missing;

    switch (operation.op) {
        case "add":
        case "replace":
            return editDocument(
                document,
                path,
                operation.op,
                operation.value,
                owned,
            );
        case "remove":
            return editDocument(document, path, "remove", undefined, owned);
        case "test":
            return isEqualJson(readPath(document, path), operation.value)
                ? document
                : missing;
        case "move":
        case "copy": {
            const from = parseJsonPointer(operation.from);
            const value = from ? readPath(document, from) : missing;
            if (value === missing) return missing;
            if (operation.op === "copy") {
                // The value will be in two places, so neither may edit it.
                disown(value, owned);
                return editDocument(document, path, "add", value, owned);
            }

            if (operation.from === operation.path) return document;
            if (operation.path.startsWith(`${operation.from}/`)) return missing;

            const removed = editDocument(
                document,
                from!,
                "remove",
                undefined,
                owned,
            );
            return editDocument(removed, path, "add", value, owned);
        }
        default:
            return missing;
    }
}

/** Returns the document with one place edited, or `missing`. */
function editDocument(
    document: unknown,
    path: readonly string[],
    kind: "add" | "replace" | "remove",
    value: unknown,
    owned: WeakSet<object>,
): unknown {
    if (path.length === 0) return kind === "remove" ? missing : value;

    const root = ownContainer(document, owned);
    let parent = root;
    for (const token of path.slice(0, -1)) {
        const child = ownContainer(readChild(parent, token), owned);
        if (child === missing) return missing;

        (parent as Record<string, unknown>)[token] = child;
        parent = child;
    }

    return editContainer(parent, path.at(-1)!, kind, value) ? root : missing;
}

/**
 * Gives up the ownership of a value and of everything in it, so the next edit
 * copies it. An owned container is only ever inside another owned one.
 */
function disown(value: unknown, owned: WeakSet<object>): void {
    if (!owned.delete(value as object)) return;

    for (const item of Object.values(value as object)) disown(item, owned);
}

/**
 * Returns an array or object that may be edited in place: the given one when
 * this call made it, else a copy of it. Another value gives `missing`.
 */
function ownContainer(value: unknown, owned: WeakSet<object>): unknown {
    if (value === null || typeof value !== "object") return missing;
    if (owned.has(value)) return value;

    const copy = Array.isArray(value)
        ? [...(value as unknown[])]
        : { ...value };
    owned.add(copy);

    return copy;
}

/** Edits one child of an owned array or object, and reports whether it could. */
function editContainer(
    container: unknown,
    token: string,
    kind: "add" | "replace" | "remove",
    value: unknown,
): boolean {
    if (container === missing || token === "__proto__") return false;
    if (kind !== "add" && readChild(container, token) === missing) {
        return false;
    }

    if (!Array.isArray(container)) {
        const record = container as Record<string, unknown>;
        if (kind === "remove") delete record[token];
        else record[token] = value;

        return true;
    }

    const index = token === "-" ? container.length : Number(token);
    const isIndex = token === "-" || /^(0|[1-9]\d*)$/.test(token);
    if (!isIndex || index > container.length) return false;

    if (kind === "add") container.splice(index, 0, value);
    else if (kind === "remove") container.splice(index, 1);
    else container[index] = value;

    return true;
}
