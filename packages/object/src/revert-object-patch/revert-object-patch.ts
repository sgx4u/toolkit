import type { ApplyObjectPatchArgumentsType } from "../apply-object-patch/apply-object-patch.type.js";
import { applyObjectPatch } from "../apply-object-patch/apply-object-patch.js";
import type { ObjectChangeType } from "../types/object-change.type.js";

/**
 * Returns a copy of a changed value with a list of changes undone.
 *
 * `object` is the value after the changes. An object key that comes back goes to the end of its
 * object. As in `applyObjectPatch`, a change that would make an array longer than 100001 items is
 * skipped, and so is a change inside a class instance given as `object`. An
 * object held at several paths is changed only at the paths the list names.
 *
 * @example
 * revertObjectPatch({ object: { a: 2 }, patch: [{ path: ["a"], kind: "changed", before: 1, after: 2 }] });
 * // { a: 1 }
 *
 * @see {@link diffObjects}
 * @see {@link applyObjectPatch}
 */
export function revertObjectPatch<Source>({
    object,
    patch,
}: ApplyObjectPatchArgumentsType<Source>): Source {
    return applyObjectPatch({
        object,
        patch: [...patch].reverse().map(invertChange),
    });
}

/** Turns a change around. */
function invertChange({
    path,
    kind,
    before,
    after,
}: ObjectChangeType): ObjectChangeType {
    const kinds = {
        added: "removed",
        removed: "added",
        changed: "changed",
    } as const;

    return { path, kind: kinds[kind], before: after, after: before };
}
