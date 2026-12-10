/** One parameter of a function, method or constructor. */
export type ParameterFactType = {
    /** The parameter name, or `{ a, b }` / `[a, b]` with only the names of a destructured parameter. */
    name: string;

    /** Readable type text: no `import("…")`, at most 160 characters. */
    type: string;

    /** Present when the parameter has `?` or a default value. The default itself is never recorded. */
    optional?: true;

    /** Present for a `...rest` parameter. */
    rest?: true;

    /** Present when the type resolved to `any` without being written as `any`, such as a type from a package that is not installed. */
    unresolved?: true;
};

/** One generic parameter, as declared: `Item extends Bookmark = Bookmark`. */
export type GenericFactType = {
    name: string;

    /** The constraint after `extends`, when there is one. */
    constraint?: string;

    /** The default after `=`, when there is one. */
    default?: string;
};

/** The kinds this task recognises. Framework kinds come in extract/T-005 and extract/T-006. */
export type DeclarationKindType =
    "function" | "class" | "method" | "type" | "const";

/** The facts of one declaration. Never holds source code: only names, type text and flags. */
export type DeclarationNodeFactType = {
    /** `<path>#<Decl.path>`, such as `src/search/search.ts#SearchIndex.search`, or `<path>#default`. */
    id: string;

    kind: DeclarationKindType;

    /** The 1-based line of the declaration's name, or of the declaration when it has none. */
    line: number;

    /** Whether the file exports it; a class member follows its class. */
    exported: boolean;

    /** The parameters of a function, method or constructor, from the first overload when there are overloads. */
    params?: ParameterFactType[];

    /** The return type text of a function or method. */
    returns?: string;

    /** Present when the return type resolved to `any` without being written as `any`. */
    returnsUnresolved?: true;

    /** The type text of a `const` that is not a function, with literal types widened. */
    type?: string;

    /** Present when a `const`'s type resolved to `any` without being written as `any`. */
    typeUnresolved?: true;

    /** Generic parameters with their constraints and defaults, never instantiated. */
    generics?: GenericFactType[];

    /** The number of overload signatures, when the function, method or constructor has them. */
    overloads?: number;

    /** For an accessor: `get`, `set`, or `get-set` when both exist under one name. */
    accessor?: "get" | "set" | "get-set";

    /** Present for a static class member. */
    static?: true;

    /** Present for a `private` or `protected` class member. */
    visibility?: "private" | "protected";

    /** Hash of the signature: these facts without `id` and `line`, and the declaration's tokens outside its body. */
    factsHash: string;

    /** Hash of the body's tokens, without comments and whitespace; the hash of no tokens when there is no body. */
    bodyHash: string;
};

/** A declaration's facts before its hashes are added. */
export type DeclarationDraftType = Omit<
    DeclarationNodeFactType,
    "factsHash" | "bodyHash"
>;

/** The `file` node of a source file. */
export type FileNodeFactType = {
    /** The repository-relative path. */
    id: string;

    kind: "file";

    line: 1;

    /** The ids of declarations defined in other files that this file re-exports, sorted. Absent when there are none. */
    reexports?: string[];
};

export type NodeFactType = FileNodeFactType | DeclarationNodeFactType;

/** The declaration facts of one source file, before hashes and edges (extract/T-003, extract/T-004). */
export type FileFactsType = {
    /** The repository-relative path with `/`. */
    file: string;

    /** Hash of every token of the file, after line endings are normalised. */
    fileHash: string;

    /** Import, re-export and call edges owned by this file, sorted and de-duplicated. */
    edges: EdgeFactType[];

    /** Calls the type checker could not tie to a declaration; written only when above zero. */
    unresolvedCalls?: number;

    /** The `file` node first, then each declaration in source order. */
    nodes: NodeFactType[];
};

/** How two nodes are linked. */
export type EdgeRelationType = "imports" | "reexports" | "calls";

/** One edge: a file importing or re-exporting a file, or a declaration calling a declaration. */
export type EdgeFactType = {
    /** The id of the importing file, or of the calling declaration (the file id for a top-level call). */
    from: string;

    /** The id of the imported file, or of the called declaration. */
    to: string;

    rel: EdgeRelationType;

    /** On an import or re-export edge, when every import between the two files is `import type`. */
    typeOnly?: true;

    /** On a call edge: `static`, resolved by the type checker. */
    confidence?: "static";
};
