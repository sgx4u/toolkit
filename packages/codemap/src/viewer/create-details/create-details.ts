import { KIND_LABELS } from "../../constants/kind-labels.constants.js";
import { FOLDER_NODE_ID_PREFIX } from "../../constants/notes.constants.js";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import { describeStaleNote } from "../describe-stale-note/describe-stale-note.js";
import type { UsesType } from "../list-uses/list-uses.type.js";
import type { DetailsFieldType, DetailsType } from "./create-details.type.js";

/**
 * Turns a node into the text the right sidebar shows: the meaning from its note
 * beside the names and types from its facts.
 */
export function createDetails(
    node: GraphNodeType,
    { uses, usedBy }: UsesType,
): DetailsType {
    const location = findLocation(node);
    const stale = describeStaleNote(node);
    const address =
        node.http === undefined
            ? node.route
            : `${[node.http.method, ...(node.http.otherMethods ?? [])].join(", ")} ${node.http.path}`;

    const output = {
        ...(node.returns === undefined ? {} : { type: node.returns }),
        ...(node.outputs === undefined ? {} : { text: node.outputs }),
    };

    return {
        id: node.id,
        title: node.label,
        kind: KIND_LABELS[node.kind],
        ...(location === undefined ? {} : { location }),
        notice: listNotice(node, stale),
        ...(stale === undefined ? {} : { stale }),
        ...(node.summary === undefined ? {} : { summary: node.summary }),
        // The name of a route is already its address.
        ...(address === undefined || address === node.label ? {} : { address }),
        fields: {
            heading: node.props === undefined ? "Inputs" : "Props",
            items: listFields(node),
        },
        generics: node.generics ?? [],
        ...(Object.keys(output).length === 0 ? {} : { output }),
        ...(node.type === undefined ? {} : { type: node.type }),
        rules: node.rules ?? [],
        uses,
        usedBy,
    };
}

/** Where a node is: a path, with the line of a declaration. */
function findLocation({ id, kind, line }: GraphNodeType): string | undefined {
    if (kind === "folder") {
        return id.slice(FOLDER_NODE_ID_PREFIX.length);
    }
    if (kind === "file") {
        return id;
    }

    return line === undefined
        ? undefined
        : `${id.slice(0, id.indexOf("#"))}:${line}`;
}

/** Why the node needs attention, in sentences. */
function listNotice(
    node: GraphNodeType,
    stale: DetailsType["stale"],
): string[] {
    if (node.kind === "more" && node.attention !== undefined) {
        return ["A node folded in here needs attention."];
    }

    return node.attention === "missing"
        ? ["This has no note yet."]
        : (stale?.changes ?? []).map(({ reason }) => reason);
}

/** The props or parameters of the code, then the inputs only the note names. */
function listFields(node: GraphNodeType): DetailsFieldType[] {
    const texts = new Map(Object.entries(node.inputs ?? {}));
    const known: readonly DetailsFieldType[] = node.props ?? node.params ?? [];

    const fields = known.map(
        ({ name, type = "", optional, constraint }): DetailsFieldType => {
            const text = texts.get(name);
            texts.delete(name);

            return {
                name,
                type,
                ...(optional === undefined ? {} : { optional }),
                ...(constraint === undefined ? {} : { constraint }),
                ...(text === undefined ? {} : { text }),
            };
        },
    );

    return [...fields, ...[...texts].map(([name, text]) => ({ name, text }))];
}
