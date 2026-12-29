import type { NodeFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";

/** Whether the config's `require.summary` list asks for a note on a node. */
export function isNoteRequired(
    node: NodeFactType,
    kinds: readonly string[],
): boolean {
    if (kinds.includes(node.kind)) {
        return true;
    }
    if (node.kind === "file") {
        return false;
    }

    return node.exported
        ? kinds.includes("exported")
        : node.kind === "function" && kinds.includes("internal-function");
}
