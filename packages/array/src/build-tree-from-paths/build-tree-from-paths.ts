import type {
    BuildTreeFromPathsArgumentsType,
    BuildTreeFromPathsNodeType,
} from "./build-tree-from-paths.type.js";

/**
 * Builds a forest of folders and files from a list of paths.
 *
 * Use it for a file explorer from git, zip or object storage keys, for dotted
 * setting names or for route lists. Each folder is made once, however many
 * paths go through it, and a repeated path adds nothing. Empty segments are
 * skipped, so a leading, trailing or doubled separator does not matter, and a
 * path without a segment is ignored. Siblings are in the order in which they
 * first appear. Segments compare exactly, with their case. A trailing
 * separator does not mark a folder: a node without children is a leaf. A bare
 * list is the same as `{ paths }`. The number of segments is not limited by
 * the call stack. The input is not mutated.
 *
 * @returns The roots of the forest.
 * @example
 * buildTreeFromPaths(["src/a.ts", "src/b.ts"])
 * // [{ name: "src", path: "src", children: [{ name: "a.ts", path: "src/a.ts", children: [] }, { name: "b.ts", path: "src/b.ts", children: [] }] }]
 * buildTreeFromPaths({ paths: ["mail.host"], separator: "." })[0]?.children[0]?.path // "mail.host"
 * @see {@link buildTree} Builds a forest from flat items with an id and a parent id.
 * @see {@link sortTree} Sorts the siblings of every level.
 */
export function buildTreeFromPaths(
    paths: readonly string[],
): BuildTreeFromPathsNodeType[];
export function buildTreeFromPaths(
    buildTreeFromPathsArguments: BuildTreeFromPathsArgumentsType,
): BuildTreeFromPathsNodeType[];
export function buildTreeFromPaths(
    input: readonly string[] | BuildTreeFromPathsArgumentsType,
): BuildTreeFromPathsNodeType[] {
    const { paths, separator = "/" } = (
        Array.isArray(input) ? { paths: input } : input
    ) as BuildTreeFromPathsArgumentsType;

    const roots: BuildTreeFromPathsNodeType[] = [];
    const nodesByParent = new Map<
        BuildTreeFromPathsNodeType[],
        Map<string, BuildTreeFromPathsNodeType>
    >();
    for (const path of paths) {
        let siblings = roots;
        let parentPath: string | undefined;
        for (const name of splitPath(path, separator)) {
            let byName = nodesByParent.get(siblings);
            if (byName === undefined) {
                byName = new Map();
                nodesByParent.set(siblings, byName);
            }

            let node = byName.get(name);
            if (node === undefined) {
                node = {
                    name,
                    path:
                        parentPath === undefined
                            ? name
                            : `${parentPath}${separator}${name}`,
                    children: [],
                };
                byName.set(name, node);
                siblings.push(node);
            }

            parentPath = node.path;
            siblings = node.children;
        }
    }

    return roots;
}

/** Splits a path into its segments, without the empty ones. */
function splitPath(path: string, separator: string): string[] {
    const segments = separator === "" ? [path] : path.split(separator);

    return segments.filter((segment) => segment !== "");
}
