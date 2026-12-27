import type {
    GraphNodeKindType,
    GraphRelationType,
} from "../../graph/build-graph/build-graph.type.js";

/** A node that another one uses, or is used by. */
export type UseType = {
    id: string;
    kind: GraphNodeKindType;
    label: string;
    summary?: string;

    /** How the two are linked. */
    rel: GraphRelationType;
};

/** Both sides of a node, each sorted by label. */
export type UsesType = { uses: UseType[]; usedBy: UseType[] };
