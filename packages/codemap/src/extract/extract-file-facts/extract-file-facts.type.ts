/** One parameter of a function, method or constructor. */
export type ParameterFactType = {
    /** The parameter name, or `{ a, b }` / `[a, b]` with only the names of a destructured parameter. */
    name: string;

    /** Readable type text: no `import("…")`, at most 160 characters. */
    type: string;

    /** Present when the parameter has `?` or a default value. */
    optional?: true;

    /** Present for a `...rest` parameter. */
    rest?: true;

    /** Present when the type resolved to `any` without being written as `any`, such as a type from a package that is not installed. */
    unresolved?: true;

    /** The parameter's decorators as written, such as `@Body()` or `@Param("id")`, when it has any. */
    source?: string;
};

/** One generic parameter, as declared: `Item extends Bookmark = Bookmark`. */
export type GenericFactType = {
    name: string;

    /** The constraint after `extends`, when there is one. */
    constraint?: string;

    /** The default after `=`, when there is one. */
    default?: string;
};

/** Every declaration kind: the plain ones and the framework kinds. */
export type DeclarationKindType =
    | "function"
    | "class"
    | "method"
    | "type"
    | "const"
    | NestKindType
    | ReactKindType
    | NextKindType;

/** The kinds a React function or constant gets instead of `function` or `const`. */
export type ReactKindType = "react-component" | "hook";

/** The kinds a Next.js App Router page, layout or route handler gets. */
export type NextKindType = "next-page" | "next-layout" | "next-route-handler";

/** One prop of a React component, read from its first parameter's type. */
export type PropFactType = {
    name: string;

    /** Readable type text, as seen from the component. */
    type: string;

    /** Present when the prop is optional. */
    optional?: true;

    /** The constraint of the component's generic parameter the prop's type uses, such as `Bookmark` for `Item extends Bookmark`. */
    constraint?: string;

    /** Present when the type resolved to `any` without being written as `any`. */
    unresolved?: true;
};

/** The kinds a NestJS declaration gets instead of `class` or `method`. */
export type NestKindType =
    | "nest-module"
    | "nest-controller"
    | "nest-provider"
    | "nest-route"
    | "nest-dto";

/** The HTTP side of a `nest-route` or a `next-route-handler`. */
export type HttpFactType = {
    /** `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD` or `ALL`. */
    method: string;

    /** The further methods the same declaration answers, as in `export { handler as GET, handler as POST }`. */
    otherMethods?: string[];

    /** The controller prefix and the route path joined with one `/`, such as `/bookmarks/:id`. */
    path: string;

    /** Present when a prefix or path is not a string the tool can read; `path` then holds the written text of that part in `<…>`. */
    pathUnresolved?: true;
};

/** One constructor dependency of a Nest class. */
export type DependencyFactType = {
    name: string;

    /** Readable type text. */
    type: string;

    /** The id of the class the type resolves to, when it is on the map. */
    from?: string;
};

/** One entry of a `@Module()` list: the id it resolves to, or its text with a flag. */
export type ModuleEntryFactType =
    { id: string } | { text: string; unresolved: true };

/** The lists a `@Module()` decorator declares; only the lists it writes are present. */
export type ModuleFactType = {
    imports?: ModuleEntryFactType[];
    controllers?: ModuleEntryFactType[];
    providers?: ModuleEntryFactType[];
    exports?: ModuleEntryFactType[];
};

/** The facts of one declaration. */
export type DeclarationNodeFactType = {
    /** `<path>#<Decl.path>`, such as `src/search/search.ts#SearchIndex.search`, or `<path>#default`. */
    id: string;

    kind: DeclarationKindType;

    /** The name a default export is declared under, such as `Button` for `#default`. */
    declaredName?: string;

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

    /** The declaration's decorators as written, whitespace collapsed, when it has any. */
    decorators?: string[];

    /** On a `nest-route` or a `next-route-handler`: its HTTP method and full path. */
    http?: HttpFactType;

    /** On a `react-component`, `next-page` or `next-layout`: the props, in place of `params`. */
    props?: PropFactType[];

    /** On a `next-page` or `next-layout`: the route its folder serves, such as `/bookmarks/[id]`. */
    route?: string;

    /** On a Nest module, controller or provider: its constructor dependencies. */
    dependencies?: DependencyFactType[];

    /** On a `nest-module`: the lists its `@Module()` decorator declares. */
    module?: ModuleFactType;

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

    /** The ids of declarations defined in other files that this file re-exports, sorted. */
    reexports?: string[];

    /** Present when the file begins with the `"use client"` directive. */
    client?: true;

    /** Present when the file begins with the `"use server"` directive. */
    server?: true;
};

export type NodeFactType = FileNodeFactType | DeclarationNodeFactType;

/** The declaration facts of one source file, with its hashes and the edges it owns. */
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

    /**
     * On an import edge, when the file loads the other one with `import()` and
     * never with a static import that is there at run time.
     */
    dynamic?: true;

    /** On a call edge: `static`, resolved by the type checker. */
    confidence?: "static";
};
