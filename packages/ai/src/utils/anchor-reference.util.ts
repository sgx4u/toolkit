import { escapeSegment } from "./json-pointer.util.js";
import type { NodeType } from "./node.util.js";

/**
 * Rewrites each `$ref` to an `$anchor` into the JSON Pointer of the schema
 * that declares it, in place.
 *
 * A `$ref` to a name that no schema declares stays as it is.
 */
export function rewriteAnchorReferences(root: unknown): void {
    const pointers = new Map<string, string>();
    const referrers: NodeType[] = [];
    const pending: [unknown, string][] = [[root, "#"]];
    while (pending.length > 0) {
        const [value, pointer] = pending.pop()!;
        if (typeof value !== "object" || value === null) continue;

        const node = value as NodeType;
        const { $anchor: anchor, $ref: reference } = node;
        if (typeof anchor === "string") pointers.set(`#${anchor}`, pointer);
        if (typeof reference === "string") referrers.push(node);
        for (const [key, child] of Object.entries(node)) {
            pending.push([child, `${pointer}/${escapeSegment(key)}`]);
        }
    }

    for (const node of referrers) {
        node["$ref"] = pointers.get(node["$ref"] as string) ?? node["$ref"];
    }
}
