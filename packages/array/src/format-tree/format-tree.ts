import { createChildrenReader } from "../utils/children.util.js";
import { walkForest } from "../utils/walk.util.js";
import type { FormatTreeArgumentsType } from "./format-tree.type.js";

/**
 * Draws a forest as text with lines between the nodes, as the `tree` command
 * draws folders.
 *
 * Use it to print a folder, a menu or an organization in a terminal, a log or
 * a prompt. A root starts at the left edge, and every other node has a branch
 * in front of it. A label with several lines stays inside its own branch, so
 * the later lines of a root's label start at the left edge too. An empty forest
 * gives `""`. The walk uses its own stack, so depth is not limited by the call
 * stack, but the text grows with the square of the depth, so a chain of many
 * thousands of levels does not fit in a string. A forest that contains itself
 * is not detected, so the walk does not end.
 *
 * @throws {RangeError} When the text is longer than a string can be.
 * @example
 * formatTree({
 *     array: [{ name: "src", children: [{ name: "index.ts" }, { name: "utils" }] }],
 *     getLabel: (node) => node.name,
 * });
 * // "src\n├── index.ts\n└── utils"
 * @see {@link listTreeRows} Gives the rows of a tree view as data.
 * @see {@link buildTreeFromPaths} Builds a forest from file paths.
 */
export function formatTree<Item>({
    array,
    getLabel,
    childrenKey = "children",
    getChildren,
}: FormatTreeArgumentsType<Item>): string {
    /** What the lines under each open level start with. */
    const prefixes: string[] = [""];
    const lines: string[] = [];
    const entries = walkForest(
        array,
        createChildrenReader(childrenKey, getChildren),
    );
    for (const { node, depth, index, siblingCount } of entries) {
        const isLast = index === siblingCount - 1;
        const prefix = prefixes[depth]!;
        const branch = depth === 0 ? "" : isLast ? "└── " : "├── ";
        const inner = prefix + (depth === 0 ? "" : isLast ? "    " : "│   ");
        const [first = "", ...rest] = getLabel(node).split(/\r\n|\n|\r/);
        lines.push(`${prefix}${branch}${first}`);
        for (const line of rest) lines.push(`${inner}${line}`);
        prefixes[depth + 1] = inner;
    }

    return lines.join("\n");
}
