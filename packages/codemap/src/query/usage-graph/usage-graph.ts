import type {
    DeclarationNodeFactType,
    FileFactsType,
    ModuleFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type {
    UsageGraphType,
    UsageLinkType,
    UsageRelationType,
} from "./usage-graph.type.js";

/**
 * The kinds that are used by naming them, which no call shows, so the files
 * that import their file depend on them too.
 */
const NAMED_KINDS: ReadonlySet<string> = new Set([
    "type",
    "const",
    "class",
    "nest-dto",
    "nest-module",
    "nest-controller",
    "nest-provider",
]);

/**
 * Joins the facts into who uses whom: calls, imports, re-exports, injected
 * Nest dependencies and the lists of a Nest module.
 */
export function buildUsageGraph(
    facts: readonly FileFactsType[],
): UsageGraphType {
    const graph: UsageGraphType = {
        nodes: new Map(),
        declarations: new Map(),
        uses: new Map(),
        usedBy: new Map(),
    };
    for (const { file, nodes } of facts) {
        const ids: string[] = [];
        for (const node of nodes) {
            graph.nodes.set(node.id, {
                kind: node.kind,
                file,
                line: node.line,
                exported: node.kind === "file" ? undefined : node.exported,
                ...(node.kind !== "file" && node.declaredName !== undefined
                    ? { declaredName: node.declaredName }
                    : {}),
            });
            if (node.kind !== "file") {
                ids.push(node.id);
            }
        }

        graph.declarations.set(file, ids);
    }

    for (const { edges, nodes } of facts) {
        for (const { from, to, rel, dynamic } of edges) {
            addLink(graph, from, to, rel, dynamic);
        }
        for (const node of nodes) {
            if (node.kind !== "file") {
                addNestLinks(graph, node);
            }
        }
    }

    return graph;
}

/**
 * A node with what belongs to it: a file's declarations, or a class's members.
 */
export function listGroup(graph: UsageGraphType, id: string): string[] {
    const node = graph.nodes.get(id);
    if (node === undefined) {
        return [id];
    }

    const declarations = graph.declarations.get(node.file) ?? [];

    return node.kind === "file"
        ? [id, ...declarations]
        : [id, ...declarations.filter((other) => other.startsWith(`${id}.`))];
}

/**
 * What uses a node directly. For a type, a const or a class, that is also each
 * file that imports its file, because naming it is not a call. A class also
 * counts what calls its constructor, since `new` runs its field initializers.
 * A React component also counts the files that load its file with `import()`,
 * because what `lazy` or `dynamic` returns is not traced back to it.
 */
export function listDependents(
    graph: UsageGraphType,
    id: string,
): UsageLinkType[] {
    const direct = [
        ...(graph.usedBy.get(id) ?? []),
        ...(graph.usedBy.get(`${id}.constructor`) ?? []).filter(
            (link) => link.id !== id,
        ),
    ];
    const node = graph.nodes.get(id);
    const isNamed = node !== undefined && NAMED_KINDS.has(node.kind);
    if (!isNamed && node?.kind !== "react-component") {
        return direct;
    }

    const importers = (graph.usedBy.get(node.file) ?? []).filter(
        ({ rel, dynamic }) =>
            (isNamed && (rel === "imports" || rel === "reexports")) ||
            dynamic === true,
    );

    return [...direct, ...importers];
}

/** Orders links by id, then by relation. */
export function compareLinks(
    left: UsageLinkType,
    right: UsageLinkType,
): number {
    return (
        compareCodeUnits(left.id, right.id) ||
        compareCodeUnits(left.rel, right.rel)
    );
}

/** Records that `from` uses `to`, in both directions. */
function addLink(
    graph: UsageGraphType,
    from: string,
    to: string,
    rel: UsageRelationType,
    dynamic?: true,
): void {
    if (from === to || !graph.nodes.has(from) || !graph.nodes.has(to)) {
        return;
    }

    for (const [links, key, id] of [
        [graph.uses, from, to],
        [graph.usedBy, to, from],
    ] as const) {
        const link: UsageLinkType =
            dynamic === undefined ? { id, rel } : { id, rel, dynamic };
        const list = links.get(key);
        if (list === undefined) {
            links.set(key, [link]);
        } else {
            list.push(link);
        }
    }
}

/** Adds the links a Nest class states without calling anything. */
function addNestLinks(
    graph: UsageGraphType,
    node: DeclarationNodeFactType,
): void {
    for (const { from } of node.dependencies ?? []) {
        if (from !== undefined) {
            addLink(graph, node.id, from, "injects");
        }
    }

    const lists: ModuleFactType = node.module ?? {};
    for (const entry of Object.values(lists).flat()) {
        if ("id" in entry) {
            addLink(graph, node.id, entry.id, "lists");
        }
    }
}
