import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { listAncestors } from "../list-ancestors/list-ancestors.js";
import { findOwnerId } from "../find-owner-id/find-owner-id.js";
import type { GraphEdgeType } from "../build-graph/build-graph.type.js";
import type { GraphRouteType } from "../derive-routes/derive-routes.type.js";
import type { GraphTreeType } from "../build-tree/build-tree.type.js";

/** Sorts the edges of the facts by the layers that draw them, with the ends each layer shows. */
export function listLayerEdges(options: {
    tree: GraphTreeType;
    facts: readonly FileFactsType[];
    routes: readonly GraphRouteType[];
}): Map<string, GraphEdgeType[]> {
    const { tree, facts, routes } = options;
    const layers = new Map<string, GraphEdgeType[]>();
    const add = (layerId: string, edge: GraphEdgeType): void => {
        if (edge.from === edge.to) {
            return;
        }

        const edges = layers.get(layerId);
        if (edges === undefined) {
            layers.set(layerId, [edge]);
        } else {
            edges.push(edge);
        }
    };
    const files = new Set(facts.map(({ file }) => file));

    for (const { file, nodes, edges } of facts) {
        for (const { id } of nodes) {
            const classId = findOwnerId(id, tree);
            if (classId !== undefined) {
                add(file, { from: classId, to: id, rel: "contains", count: 1 });
            }
        }

        for (const { from, to, rel } of edges) {
            if (rel === "calls") {
                addCall({ from, to, tree, files, add });
            } else {
                addFileEdge({ from, to, rel, tree, add });
            }
        }
    }

    for (const { id, handlers } of routes) {
        for (const handler of handlers) {
            const edge = {
                from: id,
                to: handler,
                rel: "handles",
                count: 1,
            } as const;
            add(tree.parents.get(handler) ?? "", edge);
            add(handler, edge);
        }
    }

    return layers;
}

type AddEdgeType = (layerId: string, edge: GraphEdgeType) => void;

/**
 * Adds a call to the layers of both files, both declarations and their classes.
 */
function addCall(options: {
    from: string;
    to: string;
    tree: GraphTreeType;
    files: ReadonlySet<string>;
    add: AddEdgeType;
}): void {
    const { from, to, tree, files, add } = options;
    const toFile = (id: string): string =>
        files.has(id) ? id : (tree.parents.get(id) ?? id);

    const fromFile = toFile(from);
    const targetFile = toFile(to);
    const call = { rel: "calls", count: 1 } as const;

    // A call outside every declaration starts at the file, which is not a node of its own layer.
    if (from !== fromFile) {
        add(fromFile, {
            from,
            to: targetFile === fromFile ? to : targetFile,
            ...call,
        });
    }
    if (targetFile !== fromFile) {
        add(targetFile, { from: fromFile, to, ...call });
    }

    const fromClass = findOwnerId(from, tree);
    const toClass = findOwnerId(to, tree);
    for (const layerId of new Set([from, to, fromClass, toClass])) {
        if (layerId !== undefined && layerId !== fromFile) {
            add(layerId, {
                from: layerId === fromClass ? fromClass : from,
                to: layerId === toClass ? toClass : to,
                ...call,
            });
        }
    }
}

/** Adds an edge between two files to every layer that shows one of its ends. */
function addFileEdge(options: {
    from: string;
    to: string;
    rel: GraphEdgeType["rel"];
    tree: GraphTreeType;
    add: AddEdgeType;
}): void {
    const { from, to, rel, tree, add } = options;
    const fromChain = listAncestors(from, tree);
    const toChain = listAncestors(to, tree);
    const fromSet = new Set(fromChain);

    // The nearest node that holds both files. Outside it, both ends are one node.
    const shared = toChain.find((id) => fromSet.has(id));
    if (shared === undefined) {
        return;
    }

    const fromTop = fromChain[fromChain.indexOf(shared) - 1];
    const toTop = toChain[toChain.indexOf(shared) - 1];
    if (fromTop === undefined || toTop === undefined) {
        return;
    }

    add(shared, { from: fromTop, to: toTop, rel, count: 1 });

    // Below it, the other end lies outside the layer and is shown as its entry in the shared one.
    for (let index = fromChain.indexOf(shared) - 1; index > 0; index -= 1) {
        const layerId = fromChain[index] ?? "";
        add(layerId, {
            from: fromChain[index - 1] ?? "",
            to: toTop,
            rel,
            count: 1,
        });
    }

    for (let index = toChain.indexOf(shared) - 1; index > 0; index -= 1) {
        const layerId = toChain[index] ?? "";
        add(layerId, {
            from: fromTop,
            to: toChain[index - 1] ?? "",
            rel,
            count: 1,
        });
    }
}
