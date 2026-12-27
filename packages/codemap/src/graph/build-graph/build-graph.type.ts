import type {
    DeclarationKindType,
    DeclarationNodeFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";

/** Why a node needs attention: it has no note, or its note is stale. */
export type GraphAttentionType = "missing" | "stale";

/** One hash that no longer matches the one its note was reviewed against. */
export type StaleHashType = {
    /** `facts` is the signature, `body` the body, and `file` a whole file. */
    hash: "facts" | "body" | "file";

    /** The hash stored with the note. */
    reviewed: string;

    /** The hash of the code now. */
    current: string;
};

/** The kinds a node of the graph can have. */
export type GraphNodeKindType =
    | "project"
    | "package"
    | "folder"
    | "file"
    | "route"
    | "more"
    | DeclarationKindType;

/** One node of a layer. */
export type GraphNodeType = {
    id: string;

    kind: GraphNodeKindType;

    /** The name drawn on the node. */
    label: string;

    /** The colour group. */
    group: string;

    /** On a class or function inside its own layer. */
    opener?: true;

    /** On a stand-in for a node that is a member of another layer. */
    ghost?: true;

    /** On a ghost: the layer to open for it. */
    layer?: string;

    /** The note's summary, when it has one. */
    summary?: string;

    /** The note's business rules, when it has any. */
    rules?: readonly string[];

    /** The note's text for each input, by name, when it has any. */
    inputs?: Readonly<Record<string, string>>;

    /** The note's text for what comes back, when it has one. */
    outputs?: string;

    /** Whether the note is missing or stale; on `+N more`, a folded node's. */
    attention?: GraphAttentionType;

    /** The hashes that differ, when the note is stale. */
    stale?: StaleHashType[];
} & Partial<
    Pick<
        DeclarationNodeFactType,
        | "line"
        | "params"
        | "props"
        | "returns"
        | "type"
        | "generics"
        | "http"
        | "route"
    >
>;

/** How two nodes of a layer are linked. */
export type GraphRelationType =
    "imports" | "reexports" | "calls" | "contains" | "handles";

/** Every edge of one relation between two nodes of a layer, as one line. */
export type GraphEdgeType = {
    from: string;
    to: string;
    rel: GraphRelationType;

    /** How many edges of the facts the line stands for. */
    count: number;
};

/** One small web. */
export type GraphLayerType = {
    nodes: GraphNodeType[];
    edges: GraphEdgeType[];
};

/** The project itself, which opens the first layer. */
export type GraphProjectType = {
    /** The name of the one package, or `project` when there are several. */
    name: string;

    /** The id of the first layer. */
    root: string;
} & Pick<GraphNodeType, "summary" | "rules" | "attention">;

/** The whole map: every layer, keyed by the id of the node that opens it. */
export type GraphType = {
    project: GraphProjectType;
    layers: Record<string, GraphLayerType>;
};
