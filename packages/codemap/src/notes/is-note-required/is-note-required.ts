import type { NodeFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";

/**
 * Whether the config's `require.summary` list asks for a note on a node.
 * Each name is a node kind (`file`, `nest-route`, `react-component`, …)
 * or one of two groups: `exported`, every declaration the file exports
 * (class members follow their class), and `internal-function`, every
 * function it does not export. Folders are asked for by `folder`.
 *
 * @param node - A node from the facts.
 * @param kinds - The config's `require.summary`, or `require.optional`.
 * @returns `true` when one of the names matches the node.
 */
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
