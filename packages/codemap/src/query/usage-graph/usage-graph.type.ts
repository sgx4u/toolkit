import type {
    EdgeRelationType,
    NodeFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";

/** How one node uses another. */
export type UsageRelationType = EdgeRelationType | "injects" | "lists";

/** The other end of a use, and how it is used. */
export type UsageLinkType = {
    id: string;
    rel: UsageRelationType;

    /** An `import()` or a `require` inside a function. */
    dynamic?: true;
};

/** What `show` and `impact` know about a file or a declaration. */
export type UsageNodeType = {
    kind: NodeFactType["kind"];

    /** The source file's repository path. */
    file: string;

    line: number;

    /** The name a default export is declared under. */
    declaredName?: string;

    /** Whether the file exports it; `undefined` for a file. */
    exported: boolean | undefined;
};

/** Every file and declaration, and who uses whom. */
export type UsageGraphType = {
    nodes: Map<string, UsageNodeType>;

    /** The declaration ids of each file. */
    declarations: Map<string, string[]>;

    uses: Map<string, UsageLinkType[]>;

    usedBy: Map<string, UsageLinkType[]>;
};
