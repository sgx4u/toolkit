import { removeInCopy, writeInCopy } from "../utils/write-path.util.js";
import type { ApplyObjectPatchArgumentsType } from "./apply-object-patch.type.js";

/**
 * Returns a copy of a value with a list of changes applied in order.
 *
 * A change with an empty path replaces the whole value. Writes and removals follow the rules of
 * `setPath` and `unsetPath`, so a change through `__proto__` is skipped. A change that would make an
 * array longer than 100001 items is skipped too, without an error. A change inside a class instance
 * given as `object` is skipped. An object held at several paths is changed only at the paths the list
 * names, and `diffObjects` names one for records that link to each other.
 *
 * @example
 * applyObjectPatch({ object: { a: 1 }, patch: [{ path: ["a"], kind: "changed", after: 2 }] });
 * // { a: 2 }
 *
 * @see {@link diffObjects}
 * @see {@link revertObjectPatch}
 */
export function applyObjectPatch<Source>({
    object,
    patch,
}: ApplyObjectPatchArgumentsType<Source>): Source {
    const owned = new WeakSet<object>();
    let result: unknown = object;
    for (const { path, kind, after } of patch) {
        if (path.length === 0) {
            result = after;
            continue;
        }

        const change = { target: result, segments: path, owned };
        result =
            kind === "removed"
                ? removeInCopy(change)
                : writeInCopy({ ...change, value: after });
    }

    return result as Source;
}
