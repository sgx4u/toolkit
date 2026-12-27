import path from "node:path";
import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { ResolvedPackageType } from "../../config/load-config/load-config.type.js";
import type {
    DeclarationNodeFactType,
    FileFactsType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { indexNotes } from "../../notes/index-notes/index-notes.js";
import type { IndexedNoteType } from "../../notes/index-notes/index-notes.type.js";
import type { NotesReportType } from "../../notes/classify-notes/classify-notes.type.js";
import type {
    NoteEntryType,
    NotesFileType,
} from "../../notes/read-notes-file/read-notes-file.type.js";
import type {
    GraphNodeType,
    StaleHashType,
} from "../build-graph/build-graph.type.js";
import type { GraphTreeType } from "../build-tree/build-tree.type.js";
import type { GraphRouteType } from "../derive-routes/derive-routes.type.js";
import type { NodeDescriptionType } from "./describe-nodes.type.js";

/** The facts a declaration's node shows. */
const SHOWN_FACTS = [
    "line",
    "params",
    "props",
    "returns",
    "type",
    "generics",
    "http",
    "route",
] as const satisfies ReadonlyArray<keyof DeclarationNodeFactType>;

/**
 * Describes every node of the tree and every route: its label, its kind, what
 * its note says, whether the note needs attention, and the facts the page
 * shows.
 */
export function describeNodes(options: {
    tree: GraphTreeType;
    facts: readonly FileFactsType[];
    notes: readonly NotesFileType[];
    report: NotesReportType;
    packages: ReadonlyArray<Pick<ResolvedPackageType, "id" | "name">>;
    routes: readonly GraphRouteType[];
}): Map<string, NodeDescriptionType> {
    const { tree, facts, notes, report, packages, routes } = options;
    const missing = new Set(report.missing.map((issue) => issue.id));
    const noted = indexNotes(notes);

    const descriptions = new Map<string, NodeDescriptionType>();
    const add = (
        node: NodeDescriptionType,
        hashes: ReadonlyArray<readonly [StaleHashType["hash"], string]> = [],
    ): void => {
        const note = noted.get(node.id);
        descriptions.set(node.id, {
            ...node,
            ...pickNoteText(note),
            ...pickAttention({
                isMissing: missing.has(node.id),
                stale: findStaleHashes(note?.reviewed, hashes),
            }),
        });
    };

    const [onlyPackage] = packages;
    add({
        id: PROJECT_NODE_ID,
        kind: "project",
        label:
            packages.length === 1 && onlyPackage !== undefined
                ? onlyPackage.name
                : "project",
    });

    for (const { id, name } of packages) {
        if (tree.packageIds.has(id)) {
            add({ id, kind: "package", label: name });
        }
    }

    for (const id of tree.children.keys()) {
        if (id.startsWith(FOLDER_NODE_ID_PREFIX)) {
            add({
                id,
                kind: "folder",
                label: path.posix.basename(
                    id.slice(FOLDER_NODE_ID_PREFIX.length),
                ),
            });
        }
    }

    for (const { file, fileHash, nodes } of facts) {
        add({ id: file, kind: "file", label: path.posix.basename(file) }, [
            ["file", fileHash],
        ]);
        for (const node of nodes) {
            if (node.kind !== "file") {
                add(
                    {
                        id: node.id,
                        kind: node.kind,
                        label: node.id.slice(file.length + 1),
                        ...pickFacts(node),
                    },
                    [
                        ["facts", node.factsHash],
                        ["body", node.bodyHash],
                    ],
                );
            }
        }
    }

    for (const { id, http } of routes) {
        add({
            id,
            kind: "route",
            label: `${http.method} ${http.path}`,
            http,
        });
    }

    return descriptions;
}

/** The texts of a note that are not empty. */
function pickNoteText(
    note: IndexedNoteType | undefined,
): Partial<GraphNodeType> {
    const text: Partial<GraphNodeType> = {};
    if (note === undefined) {
        return text;
    }

    const { summary, rules = [], inputs = {}, outputs = "" } = note;
    if (summary !== "") {
        text.summary = summary;
    }
    if (rules.length > 0) {
        text.rules = rules;
    }
    if (Object.keys(inputs).length > 0) {
        text.inputs = inputs;
    }
    if (outputs !== "") {
        text.outputs = outputs;
    }

    return text;
}

/** The reviewed hashes that no longer match the code. */
function findStaleHashes(
    reviewed: NoteEntryType["reviewed"] = {},
    hashes: ReadonlyArray<readonly [StaleHashType["hash"], string]>,
): StaleHashType[] {
    return hashes.flatMap(([hash, current]) => {
        const stored = reviewed[hash];
        return stored === undefined || stored === current
            ? []
            : [{ hash, reviewed: stored, current }];
    });
}

/** Says that a note is missing, or stale and why. */
function pickAttention(options: {
    isMissing: boolean;
    stale: StaleHashType[];
}): Partial<GraphNodeType> {
    const { isMissing, stale } = options;
    if (isMissing) {
        return { attention: "missing" };
    }
    return stale.length > 0 ? { attention: "stale", stale } : {};
}

/** The facts of a declaration that the page shows. */
function pickFacts(node: DeclarationNodeFactType): Partial<GraphNodeType> {
    return Object.fromEntries(
        SHOWN_FACTS.filter((key) => node[key] !== undefined).map((key) => [
            key,
            node[key],
        ]),
    );
}
