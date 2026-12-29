import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import { PROJECT_NODE_ID } from "../../constants/notes.constants.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { aggregateEdges } from "../aggregate-edges/aggregate-edges.js";
import { buildTree } from "../build-tree/build-tree.js";
import type { GraphTreeType } from "../build-tree/build-tree.type.js";
import { deriveRoutes } from "../derive-routes/derive-routes.js";
import { describeNodes } from "../describe-nodes/describe-nodes.js";
import type { NodeDescriptionType } from "../describe-nodes/describe-nodes.type.js";
import { findGroups } from "../find-groups/find-groups.js";
import { foldLargeLayer } from "../fold-large-layer/fold-large-layer.js";
import { listAncestors } from "../list-ancestors/list-ancestors.js";
import { listLayerEdges } from "../list-layer-edges/list-layer-edges.js";
import type {
    GraphEdgeType,
    GraphLayerType,
    GraphNodeType,
    GraphProjectType,
    GraphType,
} from "./build-graph.type.js";

/** Kinds with nothing inside them, so they open a layer only for their lines. */
const LEAF_KINDS: ReadonlySet<string> = new Set(["const", "type"]);

/**
 * Builds the whole map from the config, the facts and the notes: one small web
 * per layer, without positions.
 */
export function buildGraph(options: {
    config: Pick<CodemapConfigType, "packages" | "require" | "layout">;
    facts: readonly FileFactsType[];
    notes: readonly NotesFileType[];
}): GraphType {
    const { config, facts, notes } = options;
    const routes = deriveRoutes(facts, config.packages);
    const tree = buildTree({ facts, packages: config.packages, routes });

    const descriptions = describeNodes({
        tree,
        facts,
        notes,
        report: classifyNotes({
            facts,
            notes,
            requiredKinds: config.require.summary,
            packagePaths: config.packages.map(({ path }) => path),
        }),
        packages: config.packages,
        routes,
    });

    const files = new Set(facts.map(({ file }) => file));
    const groups = findGroups({
        tree,
        labels: new Map(
            [...descriptions].map(([id, { label }]) => [id, label]),
        ),
        ids: [...tree.parents.keys()].filter(
            (id) => !files.has(tree.parents.get(id) ?? ""),
        ),
        namedLayers: notes.flatMap((file) =>
            file.kind === "project" ? file.layers : [],
        ),
    });

    // Declarations are coloured by their file, so a file's own layer and the layers inside it are too.
    const findFileGroup = (id: string): string =>
        files.has(id) ? id : (tree.parents.get(id) ?? id);
    const edges = listLayerEdges({ tree, facts, routes });
    const sizes = countHeldNodes(tree);

    const layers = new Map<string, GraphLayerType>();
    for (const layerId of listLayerIds({ tree, facts, edges })) {
        const isInsideFile = files.has(layerId) || !tree.children.has(layerId);
        const layer = buildLayer({
            layerId,
            memberIds: tree.children.get(layerId) ?? [],
            edges: edges.get(layerId) ?? [],
            descriptions,
            findGroup: (id) =>
                isInsideFile ? findFileGroup(id) : (groups.get(id) ?? id),
        });
        for (const [id, folded] of foldLargeLayer({
            id: layerId,
            layer,
            maximumNodes: config.layout.maxNodesPerLayer,
            sizes,
        })) {
            layers.set(id, folded);
        }
    }

    linkGhosts(layers);

    return {
        project: describeProject(descriptions),
        layers: Object.fromEntries(layers),
    };
}

/** How many nodes each node holds, directly and below. */
function countHeldNodes(tree: GraphTreeType): Map<string, number> {
    const sizes = new Map<string, number>();

    for (const id of tree.parents.keys()) {
        for (const holder of listAncestors(id, tree).slice(1)) {
            sizes.set(holder, (sizes.get(holder) ?? 0) + 1);
        }
    }

    return sizes;
}

/**
 * The project, every node that holds others, and every declaration, except a
 * value or a type that nothing is drawn to or from. A `const` that is called,
 * or that wraps a function, has lines, and its layer is where they are read.
 */
function listLayerIds(options: {
    tree: GraphTreeType;
    facts: readonly FileFactsType[];
    edges: ReadonlyMap<string, readonly GraphEdgeType[]>;
}): string[] {
    const { tree, facts, edges } = options;
    const declarations = facts.flatMap(({ nodes }) =>
        nodes
            .filter(
                ({ id, kind }) =>
                    kind !== "file" && (!LEAF_KINDS.has(kind) || edges.has(id)),
            )
            .map(({ id }) => id),
    );

    return [
        ...new Set([PROJECT_NODE_ID, ...tree.children.keys(), ...declarations]),
    ].sort(compareCodeUnits);
}

/**
 * Builds one layer: its members, and as ghosts the outside nodes they are
 * linked to.
 */
function buildLayer(options: {
    layerId: string;
    memberIds: readonly string[];
    edges: readonly GraphEdgeType[];
    descriptions: ReadonlyMap<string, NodeDescriptionType>;
    findGroup: (id: string) => string;
}): GraphLayerType {
    const { layerId, memberIds, edges, descriptions, findGroup } = options;
    const members = new Set(memberIds);
    const ids = new Set(members);

    if (members.size === 0 && layerId !== PROJECT_NODE_ID) {
        ids.add(layerId);
    }

    for (const { from, to } of edges) {
        ids.add(from).add(to);
    }

    const nodes: GraphNodeType[] = [];
    for (const id of [...ids].sort(compareCodeUnits)) {
        const description = descriptions.get(id);
        if (description === undefined) {
            continue;
        }

        const group = findGroup(id);
        if (members.has(id)) {
            nodes.push({ ...description, group });
            continue;
        }

        const { kind, label } = description;
        nodes.push({
            id,
            kind,
            label,
            group,
            ...(id === layerId ? { opener: true } : { ghost: true }),
        });
    }

    // A node without a description is left out, and so is every line to it.
    const drawn = new Set(nodes.map(({ id }) => id));

    return {
        nodes,
        edges: aggregateEdges(
            edges.filter(({ from, to }) => drawn.has(from) && drawn.has(to)),
        ),
    };
}

/**
 * Gives each ghost the layer to open for it: its own or, for a node without
 * one, the layer it is a member of.
 */
function linkGhosts(layers: ReadonlyMap<string, GraphLayerType>): void {
    const homes = new Map<string, string>();
    for (const [layerId, { nodes }] of layers) {
        for (const node of nodes) {
            if (node.ghost !== true && node.opener !== true) {
                homes.set(node.id, layerId);
            }
        }
    }

    for (const { nodes } of layers.values()) {
        for (const node of nodes) {
            if (node.ghost === true) {
                node.layer = layers.has(node.id)
                    ? node.id
                    : (homes.get(node.id) ?? PROJECT_NODE_ID);
            }
        }
    }
}

/** The project's name and note, for the head of the graph. */
function describeProject(
    descriptions: ReadonlyMap<string, NodeDescriptionType>,
): GraphProjectType {
    const description = descriptions.get(PROJECT_NODE_ID);
    const project: GraphProjectType = {
        name: description?.label ?? "",
        root: PROJECT_NODE_ID,
    };
    if (description?.summary !== undefined) {
        project.summary = description.summary;
    }
    if (description?.rules !== undefined) {
        project.rules = description.rules;
    }
    if (description?.attention !== undefined) {
        project.attention = description.attention;
    }

    return project;
}
