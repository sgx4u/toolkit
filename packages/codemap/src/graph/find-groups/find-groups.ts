import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { ProjectNotesType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { listAncestors } from "../list-ancestors/list-ancestors.js";
import type { GraphTreeType } from "../build-tree/build-tree.type.js";

/** Names the colour group of every package, folder and file. */
export function findGroups(options: {
    tree: GraphTreeType;
    labels: ReadonlyMap<string, string>;
    ids: Iterable<string>;
    namedLayers: ProjectNotesType["layers"];
}): Map<string, string> {
    const { tree, labels, ids, namedLayers } = options;
    const names = new Map(
        namedLayers.flatMap((layer) =>
            layer.nodes.map((id) => [id, layer.name] as const),
        ),
    );

    const groups = new Map<string, string>();

    for (const id of ids) {
        const chain = listAncestors(id, tree).filter(
            (ancestor) => ancestor !== PROJECT_NODE_ID,
        );
        const named = chain.find((ancestor) => names.has(ancestor));
        const group =
            named === undefined
                ? findTopFolder({ chain, tree, labels })
                : names.get(named);
        groups.set(id, group ?? id);
    }

    return groups;
}

/**
 * The label of the highest folder that has siblings, or of the lowest node that
 * holds the file when none has.
 */
function findTopFolder(options: {
    chain: readonly string[];
    tree: GraphTreeType;
    labels: ReadonlyMap<string, string>;
}): string | undefined {
    const { chain, tree, labels } = options;

    let group = labels.get(PROJECT_NODE_ID);
    for (const id of [...chain].reverse()) {
        const parent = tree.parents.get(id) ?? "";
        const isFolder = id.startsWith(FOLDER_NODE_ID_PREFIX);
        if (!isFolder && parent !== PROJECT_NODE_ID) {
            break;
        }
        if (isFolder || tree.packageIds.has(id)) {
            group = labels.get(id);
        }
        if (isFolder && (tree.children.get(parent)?.length ?? 0) > 1) {
            break;
        }
    }

    return group;
}
