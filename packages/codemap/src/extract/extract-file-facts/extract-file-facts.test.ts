import path from "node:path";
import { fileURLToPath } from "node:url";
import { FunctionDeclaration, MethodDeclaration } from "ts-morph";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../../index.js";
import { createProject } from "../create-project/create-project.js";
import { listSourceFiles } from "../list-source-files/list-source-files.js";
import {
    createInMemorySourceFile,
    createInMemorySourceFiles,
} from "../../../test/in-memory-source-files.js";
import {
    collectStrings,
    expectNoSourceCode,
} from "../../../test/source-code.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { shortHash } from "../../utils/short-hash.util.js";
import { findNestDtoIds } from "../nest/find-nest-dto-ids/find-nest-dto-ids.js";
import { extractFileFacts } from "./extract-file-facts.js";
import type {
    EdgeFactType,
    FileFactsType,
    NodeFactType,
} from "./extract-file-facts.type.js";

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
);

let shelfFacts: FileFactsType[] = [];

/** Extracts every Shelf file from a fresh project, in the given file order. */
async function extractShelf(
    order: (paths: string[]) => string[] = (paths) => paths,
): Promise<FileFactsType[]> {
    const config = await loadConfig({
        configPath: path.join(shelf, "docs", "graph", "codemap.config.json"),
    });
    const sourcePackage = config.packages[0];
    if (sourcePackage === undefined) {
        throw new Error("The Shelf config has one package.");
    }
    const project = createProject({ config, sourcePackage });
    const entries = listSourceFiles({ config, sourcePackage, project });
    const sourcePaths = new Set(entries.map((entry) => entry.path));
    const nestDtoIds = findNestDtoIds({
        root: config.root,
        sourceFiles: entries.map((entry) => entry.sourceFile),
        sourcePaths,
    });
    const byPath = new Map(entries.map((entry) => [entry.path, entry]));
    return order([...byPath.keys()]).map((filePath) =>
        extractFileFacts({
            root: config.root,
            entry: byPath.get(filePath) as (typeof entries)[number],
            sourcePaths,
            nestDtoIds,
        }),
    );
}

beforeAll(async () => {
    shelfFacts = await extractShelf();
});

function fileFactsOf(file: string): FileFactsType {
    const facts = shelfFacts.find((fileFacts) => fileFacts.file === file);
    if (facts === undefined) {
        throw new Error(`No facts for ${file}.`);
    }
    return facts;
}

function factsOf(file: string): NodeFactType[] {
    return withoutHashes(fileFactsOf(file).nodes);
}

/** The facts without their hashes, which the hash tests cover on their own. */
function withoutHashes(nodes: readonly NodeFactType[]): NodeFactType[] {
    return nodes.map((node) => {
        if (node.kind === "file") {
            return node;
        }
        const { factsHash: _factsHash, bodyHash: _bodyHash, ...rest } = node;
        return rest as NodeFactType;
    });
}

function extractText(text: string): NodeFactType[] {
    const sourceFile = createInMemorySourceFile(text);
    return withoutHashes(
        extractFileFacts({
            root: "/repo",
            entry: { path: "src/subject.ts", sourceFile },
        }).nodes,
    );
}

/** The hashes of a declaration, by id, after one file is extracted. */
function hashesOf(
    text: string,
    id: string,
): { factsHash: string; bodyHash: string; fileHash: string } {
    const sourceFile = createInMemorySourceFile(text);
    const facts = extractFileFacts({
        root: "/repo",
        entry: { path: "src/subject.ts", sourceFile },
    });
    const node = facts.nodes.find((candidate) => candidate.id === id);
    if (node === undefined || node.kind === "file") {
        throw new Error(`No declaration ${id}.`);
    }
    return {
        factsHash: node.factsHash,
        bodyHash: node.bodyHash,
        fileHash: facts.fileHash,
    };
}

describe("extractFileFacts on the Shelf fixture", () => {
    it("reads every declaration kind of search.ts with exact facts", () => {
        expect(factsOf("src/search/search.ts")).toEqual([
            { id: "src/search/search.ts", kind: "file", line: 1 },
            {
                id: "src/search/search.ts#SearchMode",
                kind: "type",
                line: 4,
                exported: true,
            },
            {
                id: "src/search/search.ts#toWords",
                kind: "function",
                line: 10,
                exported: true,
                params: [{ name: "query", type: "string" }],
                returns: "string[]",
            },
            {
                id: "src/search/search.ts#matchesWords",
                kind: "function",
                line: 18,
                exported: true,
                params: [
                    { name: "bookmark", type: "Bookmark" },
                    { name: "words", type: "readonly string[]" },
                    { name: "mode", type: "SearchMode", optional: true },
                ],
                returns: "boolean",
            },
            {
                id: "src/search/search.ts#rankBy",
                kind: "function",
                line: 30,
                exported: true,
                params: [
                    { name: "items", type: "readonly Item[]" },
                    { name: "score", type: "(item: Item) => number" },
                ],
                returns: "Item[]",
                generics: [
                    { name: "Item", constraint: "Bookmark" },
                    { name: "Score", default: "number" },
                ],
            },
            {
                id: "src/search/search.ts#findByTag",
                kind: "function",
                line: 45,
                exported: true,
                params: [
                    { name: "bookmarks", type: "readonly Bookmark[]" },
                    { name: "tag", type: "string" },
                ],
                returns: "Bookmark[]",
                overloads: 2,
            },
            {
                id: "src/search/search.ts#DEFAULT_LIMIT",
                kind: "const",
                line: 55,
                exported: false,
                type: "number",
            },
            {
                id: "src/search/search.ts#SearchIndex",
                kind: "class",
                line: 58,
                exported: true,
                generics: [
                    {
                        name: "Item",
                        constraint: "Bookmark",
                        default: "Bookmark",
                    },
                ],
            },
            {
                id: "src/search/search.ts#SearchIndex.constructor",
                kind: "method",
                line: 64,
                exported: true,
                params: [
                    {
                        name: "initial",
                        type: "readonly Item[]",
                        optional: true,
                    },
                    { name: "extra", type: "Item[]", rest: true },
                ],
            },
            {
                id: "src/search/search.ts#SearchIndex.size",
                kind: "method",
                line: 68,
                exported: true,
                accessor: "get",
                returns: "number",
            },
            {
                id: "src/search/search.ts#SearchIndex.limit",
                kind: "method",
                line: 72,
                exported: true,
                accessor: "get-set",
                returns: "number",
                params: [{ name: "value", type: "number" }],
            },
            {
                id: "src/search/search.ts#SearchIndex.search",
                kind: "method",
                line: 80,
                exported: true,
                params: [
                    { name: "query", type: "string" },
                    {
                        name: "mode",
                        type: "SearchMode | undefined",
                        optional: true,
                    },
                ],
                returns: "Item[]",
            },
            {
                id: "src/search/search.ts#SearchIndex.fromPage",
                kind: "method",
                line: 86,
                exported: true,
                params: [{ name: "{ items }", type: "{ items: Bookmark[]; }" }],
                returns: "SearchIndex<Bookmark>",
                static: true,
            },
            {
                id: "src/search/search.ts#SearchIndex.reset",
                kind: "method",
                line: 90,
                exported: true,
                params: [],
                returns: "void",
                visibility: "protected",
            },
        ]);
    });

    it("reads the service's methods, including a private one", () => {
        expect(factsOf("src/bookmarks/bookmarks.service.ts")).toContainEqual({
            id: "src/bookmarks/bookmarks.service.ts#BookmarksService.find",
            kind: "method",
            line: 68,
            exported: true,
            params: [
                { name: "account", type: "Account" },
                { name: "id", type: "string" },
            ],
            returns: "Bookmark",
            visibility: "private",
        });
    });

    it("keys a page's default export as #default, beside its local declarations", () => {
        expect(factsOf("src/app/bookmarks/[id]/page.tsx")).toEqual([
            { id: "src/app/bookmarks/[id]/page.tsx", kind: "file", line: 1 },
            {
                id: "src/app/bookmarks/[id]/page.tsx#BookmarkPageProps",
                kind: "type",
                line: 4,
                exported: false,
            },
            {
                id: "src/app/bookmarks/[id]/page.tsx#loadBookmark",
                kind: "function",
                line: 8,
                exported: false,
                params: [{ name: "id", type: "string" }],
                returns: "Promise<Bookmark>",
            },
            {
                id: "src/app/bookmarks/[id]/page.tsx#default",
                kind: "next-page",
                declaredName: "BookmarkPage",
                line: 19,
                exported: true,
                props: [{ name: "params", type: "Promise<{ id: string; }>" }],
                returns: "Promise<React.JSX.Element>",
                route: "/bookmarks/[id]",
            },
        ]);
    });

    it("gives a barrel one file node with its re-exports keyed by their definition, aliases included", () => {
        expect(factsOf("src/bookmarks/index.ts")).toEqual([
            {
                id: "src/bookmarks/index.ts",
                kind: "file",
                line: 1,
                reexports: [
                    "src/bookmarks/bookmark.schema.ts#Bookmark",
                    "src/bookmarks/bookmark.schema.ts#Page",
                    "src/bookmarks/bookmarks.module.ts#BookmarksModule",
                    "src/bookmarks/bookmarks.service.ts#BookmarksService",
                    "src/components/bookmark-card.tsx#BookmarkCard",
                    "src/search/search.ts#SearchIndex",
                    "src/search/search.ts#SearchMode",
                    "src/search/search.ts#findByTag",
                    "src/search/search.ts#matchesWords",
                    "src/search/search.ts#rankBy",
                    "src/search/search.ts#toWords",
                ],
            },
        ]);
    });

    it("writes type text without import() and at most 160 characters", () => {
        const strings = shelfFacts.flatMap(collectStrings);
        expect(strings.length).toBeGreaterThan(100);

        for (const value of strings) {
            expect(value).not.toContain("import(");
            expect(value.length).toBeLessThanOrEqual(160);
        }
    });

    it("holds no source code: no value contains a function body from the fixture", () => {
        expectNoSourceCode(
            shelfFacts,
            shelf,
            shelfFacts.map((fileFacts) => fileFacts.file),
        );
    });
});

describe("extractFileFacts edge cases", () => {
    it("keeps a written literal type on a constant and widens an inferred one", () => {
        const nodes = extractText(
            [
                'export const mode: "dark" = "dark";',
                "export const level: -5 = -5;",
                "export const flag: true = true;",
                "export enum Color { Red, Green }",
                "export const red: Color.Red = Color.Red;",
                'type One = "one";',
                'export const one: One = "one";',
                'export const inferred = "abc";',
                "export const flagged = true;",
            ].join("\n"),
        );

        expect(
            Object.fromEntries(
                nodes.flatMap((node) =>
                    "type" in node ? [[node.id.split("#")[1], node.type]] : [],
                ),
            ),
        ).toEqual({
            mode: '"dark"',
            level: "-5",
            flag: "true",
            red: "Color.Red",
            one: '"one"',
            inferred: "string",
            flagged: "boolean",
        });
    });

    it("flags unresolved return, parameter and constant types instead of printing a silent any", () => {
        expect(
            extractText(
                [
                    'import type { Missing } from "not-installed";',
                    "export function load(value: Missing): Missing { return value; }",
                    "export const current: Missing = undefined as never;",
                ].join("\n"),
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#load",
                kind: "function",
                line: 2,
                exported: true,
                params: [{ name: "value", type: "Missing", unresolved: true }],
                returns: "Missing",
                returnsUnresolved: true,
            },
            {
                id: "src/subject.ts#current",
                kind: "const",
                line: 3,
                exported: true,
                type: "Missing",
                typeUnresolved: true,
            },
        ]);
    });

    it("reads `export default` of an arrow function, and skips other default expressions", () => {
        expect(
            extractText(
                "export default <Value,>(value: Value): Value[] => [value];",
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#default",
                kind: "function",
                line: 1,
                exported: true,
                params: [{ name: "value", type: "Value" }],
                returns: "Value[]",
                generics: [{ name: "Value" }],
            },
        ]);
        expect(extractText("export default 42;")).toHaveLength(1);
        expect(extractText("const value = 1;\nexport = value;")).toEqual([
            { id: "src/subject.ts", kind: "file", line: 1 },
            {
                id: "src/subject.ts#value",
                kind: "const",
                line: 1,
                exported: false,
                type: "number",
            },
        ]);
    });

    it("reads a function expression const with generics, and skips let, destructured and other statements", () => {
        expect(
            extractText(
                [
                    "export const wrap = function <Item>(item: Item): Item[] { return [item]; };",
                    "export let counter = 0;",
                    "export const { a, b } = { a: 1, b: 2 };",
                    "console.log(counter);",
                ].join("\n"),
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#wrap",
                kind: "function",
                line: 1,
                exported: true,
                params: [{ name: "item", type: "Item" }],
                returns: "Item[]",
                generics: [{ name: "Item" }],
            },
        ]);
    });

    it("gives no node to a property of a function, a class property that holds one, or a default object", () => {
        const nodes = extractText(
            [
                "export function Card(): void {}",
                "Card.Header = function Header(): void {};",
                "export class Store { handle = (): void => {}; run(): void {} }",
                "export default { title: 1 };",
            ].join("\n"),
        );
        expect(nodes.map(({ id }) => id)).toEqual([
            "src/subject.ts",
            "src/subject.ts#Card",
            "src/subject.ts#Store",
            "src/subject.ts#Store.run",
        ]);
    });

    it("merges a setter written before its getter, keys static accessors apart, and reads overloaded constructors and methods once, at the implementation's line", () => {
        expect(
            extractText(
                [
                    "class Store {",
                    "    constructor(name: string);",
                    "    constructor(name: string, size?: number) {}",
                    "    set limit(value: number) {}",
                    "    get limit(): number { return 1; }",
                    "    static get limit(): string { return 'x'; }",
                    "    private static set mode(value: boolean) {}",
                    "    find(id: string): string;",
                    "    find(id: number): string;",
                    "    find(id: string | number): string { return String(id); }",
                    "    label = 'store';",
                    "}",
                ].join("\n"),
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#Store",
                kind: "class",
                line: 1,
                exported: false,
            },
            {
                id: "src/subject.ts#Store.constructor",
                kind: "method",
                line: 3,
                exported: false,
                params: [{ name: "name", type: "string" }],
                overloads: 1,
            },
            {
                id: "src/subject.ts#Store.limit",
                kind: "method",
                line: 4,
                exported: false,
                accessor: "get-set",
                params: [{ name: "value", type: "number" }],
                returns: "number",
            },
            {
                id: "src/subject.ts#Store.static.limit",
                kind: "method",
                line: 6,
                exported: false,
                static: true,
                accessor: "get",
                returns: "string",
            },
            {
                id: "src/subject.ts#Store.mode",
                kind: "method",
                line: 7,
                exported: false,
                static: true,
                visibility: "private",
                accessor: "set",
                params: [{ name: "value", type: "boolean" }],
            },
            {
                id: "src/subject.ts#Store.find",
                kind: "method",
                line: 10,
                exported: false,
                params: [{ name: "id", type: "string" }],
                returns: "string",
                overloads: 2,
            },
        ]);
    });

    it("reads generics on interfaces and type aliases, and none on enums", () => {
        expect(
            extractText(
                [
                    "export interface Box<Value extends object> {}",
                    "export type Pair<Left, Right = Left> = [Left, Right];",
                    "export const enum Mode { On }",
                ].join("\n"),
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#Box",
                kind: "type",
                line: 1,
                exported: true,
                generics: [{ name: "Value", constraint: "object" }],
            },
            {
                id: "src/subject.ts#Pair",
                kind: "type",
                line: 2,
                exported: true,
                generics: [
                    { name: "Left" },
                    { name: "Right", default: "Left" },
                ],
            },
            {
                id: "src/subject.ts#Mode",
                kind: "type",
                line: 3,
                exported: true,
            },
        ]);
    });

    it("reads a declare function or an abstract method once, from its first signature", () => {
        expect(
            extractText(
                [
                    "export declare function ambient(value: string): void;",
                    "export declare function pair(value: string): string;",
                    "export declare function pair(value: number): number;",
                    "export abstract class Shape {",
                    "    abstract area(): number;",
                    "}",
                ].join("\n"),
            ).slice(1),
        ).toEqual([
            {
                id: "src/subject.ts#ambient",
                kind: "function",
                line: 1,
                exported: true,
                params: [{ name: "value", type: "string" }],
                returns: "void",
            },
            {
                id: "src/subject.ts#pair",
                kind: "function",
                line: 2,
                exported: true,
                params: [{ name: "value", type: "string" }],
                returns: "string",
                overloads: 2,
            },
            {
                id: "src/subject.ts#Shape",
                kind: "class",
                line: 4,
                exported: true,
            },
            {
                id: "src/subject.ts#Shape.area",
                kind: "method",
                line: 5,
                exported: true,
                params: [],
                returns: "number",
            },
        ]);
    });

    it("leaves re-exports from a dependency out of the file node", () => {
        const [, , sourceFile] = createInMemorySourceFiles({
            "/repo/node_modules/dep/index.ts": "export function shared() {}",
            "/repo/src/local.ts": "export const local = 1;",
            "/repo/src/subject.ts":
                'export { shared } from "../node_modules/dep/index";\nexport { local } from "./local";',
        });
        if (sourceFile === undefined) {
            throw new Error("Three files were created.");
        }

        expect(
            extractFileFacts({
                root: "/repo",
                entry: { path: "src/subject.ts", sourceFile },
            }).nodes,
        ).toEqual([
            {
                id: "src/subject.ts",
                kind: "file",
                line: 1,
                reexports: ["src/local.ts#local"],
            },
        ]);
    });

    it("throws when a declaration has no id", () => {
        const sourceFile = createInMemorySourceFile(
            "export function lost() {}",
            "/elsewhere/subject.ts",
        );
        expect(() =>
            extractFileFacts({
                root: "/repo",
                entry: { path: "src/subject.ts", sourceFile },
            }),
        ).toThrow("No node id for a function at line 1");
    });

    it("treats a node as exported when it is in the file's exported declarations", () => {
        const nodes = extractText(
            "function helper() {}\nexport { helper as publicHelper };",
        );
        expect(nodes[1]).toMatchObject({
            id: "src/subject.ts#helper",
            exported: true,
        });
    });
});

describe("extractFileFacts hashes", () => {
    const base = [
        "/** Adds tax. */",
        "export function withTax(price: number, rate = 0.2): number {",
        "    const total = price * (1 + rate); // gross",
        "    return total;",
        "}",
        "",
    ].join("\n");
    const id = "src/subject.ts#withTax";

    it("gives every declaration a 12-hex factsHash and bodyHash, and the file a fileHash", () => {
        for (const fileFacts of shelfFacts) {
            expect(fileFacts.fileHash).toMatch(/^[0-9a-f]{12}$/);

            for (const node of fileFacts.nodes) {
                if (node.kind !== "file") {
                    expect(node.factsHash).toMatch(/^[0-9a-f]{12}$/);
                    expect(node.bodyHash).toMatch(/^[0-9a-f]{12}$/);
                }
            }
        }
    });

    it("changes none of the three hashes for a comment, blank lines or indentation", () => {
        const reformatted = [
            "",
            "",
            "/** Adds tax, now with more words. */",
            "export function withTax(",
            "        price: number,",
            "        rate = 0.2,",
            "): number {",
            "  // a new comment",
            "",
            "        const total = price * (1 + rate);",
            "  return total; /* done */",
            "}",
        ].join("\n");

        expect(hashesOf(reformatted, id)).toEqual(hashesOf(base, id));
    });

    it("changes bodyHash only when a local variable in the body is renamed", () => {
        const renamed = base.replace(/total/g, "gross");
        const before = hashesOf(base, id);
        const after = hashesOf(renamed, id);
        expect(after.bodyHash).not.toBe(before.bodyHash);
        expect(after.factsHash).toBe(before.factsHash);
    });

    it("changes factsHash only when a parameter type changes", () => {
        const retyped = base.replace(
            "rate = 0.2",
            "rate: number | bigint = 0.2",
        );
        const before = hashesOf(base, id);
        const after = hashesOf(retyped, id);

        expect(after.factsHash).not.toBe(before.factsHash);
        expect(after.bodyHash).toBe(before.bodyHash);
    });

    it("changes factsHash for a default value, which the facts do not hold", () => {
        expect(hashesOf(base.replace("0.2", "0.25"), id).factsHash).not.toBe(
            hashesOf(base, id).factsHash,
        );
    });

    it("gives the same hashes for CRLF and LF line endings", () => {
        expect(hashesOf(base.replace(/\n/g, "\r\n"), id)).toEqual(
            hashesOf(base, id),
        );
    });

    it("changes a type's factsHash when its shape changes, and gives it the empty body hash", () => {
        const before = hashesOf(
            "export type Price = { net: number };",
            "src/subject.ts#Price",
        );
        const after = hashesOf(
            "export type Price = { net: number; gross: number };",
            "src/subject.ts#Price",
        );

        expect(after.factsHash).not.toBe(before.factsHash);
        expect(after.bodyHash).toBe(before.bodyHash);
        expect(before.bodyHash).toBe(
            hashesOf("export interface Other {}", "src/subject.ts#Other")
                .bodyHash,
        );
    });

    it("hashes a class by its members, and a getter-setter pair by both bodies", () => {
        const store = [
            "export class Store {",
            "    #limit = 1;",
            "    get limit(): number { return this.#limit; }",
            "    set limit(value: number) { this.#limit = value; }",
            "}",
        ].join("\n");
        const changedSetter = store.replace(
            "this.#limit = value;",
            "this.#limit = Math.max(value, 0);",
        );

        expect(
            hashesOf(changedSetter, "src/subject.ts#Store.limit").bodyHash,
        ).not.toBe(hashesOf(store, "src/subject.ts#Store.limit").bodyHash);
        expect(
            hashesOf(changedSetter, "src/subject.ts#Store").bodyHash,
        ).not.toBe(hashesOf(store, "src/subject.ts#Store").bodyHash);
        expect(hashesOf(changedSetter, "src/subject.ts#Store").factsHash).toBe(
            hashesOf(store, "src/subject.ts#Store").factsHash,
        );
    });

    it("changes an overloaded function's factsHash when a later overload changes", () => {
        const overloaded = [
            "export function pick(value: string): string;",
            "export function pick(value: number): number;",
            "export function pick(value: string | number) { return value; }",
        ].join("\n");

        expect(
            hashesOf(
                overloaded.replace(
                    "value: number): number",
                    "value: boolean): boolean",
                ),
                "src/subject.ts#pick",
            ).factsHash,
        ).not.toBe(hashesOf(overloaded, "src/subject.ts#pick").factsHash);
    });

    it("hashes a const value as its body and its annotation as its signature", () => {
        const before = hashesOf(
            "export const LIMIT: number = 25;",
            "src/subject.ts#LIMIT",
        );
        const changedValue = hashesOf(
            "export const LIMIT: number = 50;",
            "src/subject.ts#LIMIT",
        );

        expect(changedValue.bodyHash).not.toBe(before.bodyHash);
        expect(changedValue.factsHash).toBe(before.factsHash);
    });
});

describe("extractFileFacts Nest facts on the Shelf fixture", () => {
    const controllerFile = "src/bookmarks/bookmarks.controller.ts";
    const controller = `${controllerFile}#BookmarksController`;
    const service = "src/bookmarks/bookmarks.service.ts#BookmarksService";

    /** Each node's id and kind, with its route when it has one. */
    function kindsOf(
        file: string,
    ): Array<{ id: string; kind: string; http?: unknown }> {
        return fileFactsOf(file).nodes.map((node) =>
            node.kind !== "file" && node.http !== undefined
                ? { id: node.id, kind: node.kind, http: node.http }
                : { id: node.id, kind: node.kind },
        );
    }

    function nodeOf(file: string, id: string): NodeFactType {
        const node = factsOf(file).find((candidate) => candidate.id === id);
        if (node === undefined) {
            throw new Error(`No node ${id}.`);
        }
        return node;
    }

    it("gives the controller five routes, each with its method and prefixed path", () => {
        expect(kindsOf(controllerFile)).toEqual([
            { id: controllerFile, kind: "file" },
            { id: controller, kind: "nest-controller" },
            { id: `${controller}.constructor`, kind: "method" },
            {
                id: `${controller}.create`,
                kind: "nest-route",
                http: { method: "POST", path: "/bookmarks" },
            },
            {
                id: `${controller}.list`,
                kind: "nest-route",
                http: { method: "GET", path: "/bookmarks" },
            },
            {
                id: `${controller}.show`,
                kind: "nest-route",
                http: { method: "GET", path: "/bookmarks/:id" },
            },
            {
                id: `${controller}.update`,
                kind: "nest-route",
                http: { method: "PATCH", path: "/bookmarks/:id" },
            },
            {
                id: `${controller}.remove`,
                kind: "nest-route",
                http: { method: "DELETE", path: "/bookmarks/:id" },
            },
        ]);
    });

    it("starts the path of a controller with no prefix at /", () => {
        expect(kindsOf("src/status/status.controller.ts")).toEqual([
            { id: "src/status/status.controller.ts", kind: "file" },
            {
                id: "src/status/status.controller.ts#StatusController",
                kind: "nest-controller",
            },
            {
                id: "src/status/status.controller.ts#StatusController.show",
                kind: "nest-route",
                http: { method: "GET", path: "/:id" },
            },
        ]);
    });

    it("records the class's decorators and its injected service by id", () => {
        expect(nodeOf(controllerFile, controller)).toEqual({
            id: controller,
            kind: "nest-controller",
            line: 24,
            exported: true,
            decorators: ['@Controller("bookmarks")'],
            dependencies: [
                { name: "bookmarks", type: "BookmarksService", from: service },
            ],
        });
    });

    it("records a route's decorators, and each parameter's decorators as its source", () => {
        expect(nodeOf(controllerFile, `${controller}.remove`)).toEqual({
            id: `${controller}.remove`,
            kind: "nest-route",
            line: 62,
            exported: true,
            decorators: ['@Delete(":id")', "@HttpCode(204)"],
            http: { method: "DELETE", path: "/bookmarks/:id" },
            params: [
                {
                    name: "account",
                    type: "Account",
                    source: "@CurrentAccount()",
                },
                { name: "id", type: "string", source: '@Param("id")' },
            ],
            returns: "Promise<void>",
        });
    });

    it("lists the module's controllers and providers by id, and keeps a provider object as flagged text", () => {
        const module = "src/bookmarks/bookmarks.module.ts#BookmarksModule";
        expect(nodeOf("src/bookmarks/bookmarks.module.ts", module)).toEqual(
            expect.objectContaining({
                kind: "nest-module",
                module: {
                    controllers: [{ id: controller }],
                    providers: [
                        { id: service },
                        {
                            text: '{ provide: "CLOCK", useValue: Date }',
                            unresolved: true,
                        },
                    ],
                    exports: [{ id: service }],
                },
            }),
        );
    });

    it("makes the service a provider and the query class a DTO, and leaves the interface it implements a type", () => {
        expect(nodeOf("src/bookmarks/bookmarks.service.ts", service).kind).toBe(
            "nest-provider",
        );
        expect(kindsOf("src/bookmarks/list-bookmarks-query.dto.ts")[1]).toEqual(
            {
                id: "src/bookmarks/list-bookmarks-query.dto.ts#ListBookmarksQueryDto",
                kind: "nest-dto",
            },
        );
        expect(
            kindsOf("src/bookmarks/bookmark.schema.ts").find((node) =>
                node.id.endsWith("#ListBookmarksQuery"),
            )?.kind,
        ).toBe("type");
    });

    it("gives a Nest kind to no other class of the Shelf", () => {
        const nestIds = shelfFacts
            .flatMap((fileFacts) => fileFacts.nodes)
            .filter((node) => node.kind.startsWith("nest-"))
            .map((node) => node.id.replace(/(#[^.]*)\..*$/u, "$1"))
            .filter((id, index, ids) => ids.indexOf(id) === index);

        expect(nestIds).toEqual([
            "src/bookmarks/bookmarks.controller.ts#BookmarksController",
            "src/bookmarks/bookmarks.module.ts#BookmarksModule",
            "src/bookmarks/bookmarks.service.ts#BookmarksService",
            "src/bookmarks/list-bookmarks-query.dto.ts#ListBookmarksQueryDto",
            "src/status/status.controller.ts#StatusController",
        ]);
    });
});

describe("extractFileFacts Nest facts edge cases", () => {
    it("keeps the plain kinds for decorators of the same names from elsewhere, but records them", () => {
        const sourceFile = createInMemorySourceFile(
            [
                "function Controller(): ClassDecorator { return () => undefined; }",
                "function Get(): MethodDecorator { return () => undefined; }",
                "@Controller()",
                "export class Subject {",
                "    @Get()",
                "    show(): void {}",
                "}",
            ].join("\n"),
        );
        const nodes = withoutHashes(
            extractFileFacts({
                root: "/repo",
                entry: { path: "src/subject.ts", sourceFile },
            }).nodes,
        );

        expect(nodes.slice(-2)).toEqual([
            {
                id: "src/subject.ts#Subject",
                kind: "class",
                line: 4,
                exported: true,
                decorators: ["@Controller()"],
            },
            {
                id: "src/subject.ts#Subject.show",
                kind: "method",
                line: 6,
                exported: true,
                decorators: ["@Get()"],
                params: [],
                returns: "void",
            },
        ]);
    });

    it("gives a module with options from a variable an empty module fact, and a provider without a constructor no dependencies", () => {
        const sourceFile = createInMemorySourceFile(
            [
                'import { Injectable, Module } from "@nestjs/common";',
                "const options = {};",
                "@Module(options)",
                "export class SubjectModule {}",
                "@Injectable()",
                "export class SubjectService {}",
            ].join("\n"),
        );
        const nodes = withoutHashes(
            extractFileFacts({
                root: "/repo",
                entry: { path: "src/subject.ts", sourceFile },
            }).nodes,
        );

        expect(nodes.slice(-2)).toEqual([
            {
                id: "src/subject.ts#SubjectModule",
                kind: "nest-module",
                line: 4,
                exported: true,
                decorators: ["@Module(options)"],
                module: {},
            },
            {
                id: "src/subject.ts#SubjectService",
                kind: "nest-provider",
                line: 6,
                exported: true,
                decorators: ["@Injectable()"],
            },
        ]);
    });
});

describe("extractFileFacts React and Next.js facts on the Shelf fixture", () => {
    function nodeOf(file: string, name: string): NodeFactType {
        const node = factsOf(file).find(
            (candidate) => candidate.id === `${file}#${name}`,
        );
        if (node === undefined) {
            throw new Error(`No node ${name} in ${file}.`);
        }
        return node;
    }

    it("lists a component's props with type and optional, in place of its params", () => {
        expect(
            nodeOf("src/components/bookmark-card.tsx", "BookmarkCard"),
        ).toEqual({
            id: "src/components/bookmark-card.tsx#BookmarkCard",
            kind: "react-component",
            line: 9,
            exported: true,
            props: [
                { name: "bookmark", type: "Bookmark" },
                {
                    name: "onRemove",
                    type: "((id: string) => void) | undefined",
                    optional: true,
                },
            ],
            returns: "React.JSX.Element",
        });
    });

    it("gives the props of a generic component the constraint of the type they use", () => {
        expect(nodeOf("src/components/tag-list.tsx", "ItemList")).toMatchObject(
            {
                kind: "react-component",
                generics: [{ name: "Item", constraint: "Bookmark" }],
                props: [
                    {
                        name: "items",
                        type: "readonly Item[]",
                        constraint: "Bookmark",
                    },
                    {
                        name: "renderItem",
                        type: "(item: Item) => ReactNode",
                        constraint: "Bookmark",
                    },
                ],
            },
        );
    });

    it("finds components wrapped in memo and forwardRef, and not a lower-case function that returns JSX", () => {
        const kinds = factsOf("src/components/tag-list.tsx").map((node) => [
            node.id.split("#")[1],
            node.kind,
        ]);
        expect(kinds).toEqual([
            [undefined, "file"],
            ["TagListProps", "type"],
            ["TagList", "react-component"],
            ["SearchBoxProps", "type"],
            ["SearchBox", "react-component"],
            ["ItemListProps", "type"],
            ["ItemList", "react-component"],
            ["renderTag", "function"],
        ]);
        expect(nodeOf("src/components/tag-list.tsx", "TagList")).toMatchObject({
            props: [{ name: "tags", type: "readonly string[]" }],
        });
        expect(
            nodeOf("src/components/tag-list.tsx", "SearchBox"),
        ).toMatchObject({
            props: [
                {
                    name: "placeholder",
                    type: "string | undefined",
                    optional: true,
                },
            ],
        });
    });

    it("makes a function named use plus a capital letter a hook", () => {
        expect(nodeOf("src/hooks/use-bookmarks.ts", "useBookmarks")).toEqual(
            expect.objectContaining({ kind: "hook", returns: "Bookmark[]" }),
        );
    });

    it("gives a page and a layout their route, without a route group's folder", () => {
        const routes = shelfFacts
            .flatMap((fileFacts) => fileFacts.nodes)
            .filter(
                (node) =>
                    node.kind === "next-page" || node.kind === "next-layout",
            )
            .map((node) =>
                node.kind === "file" ? [] : [node.id, node.kind, node.route],
            );

        expect(routes).toEqual([
            [
                "src/app/(marketing)/about/page.tsx#default",
                "next-page",
                "/about",
            ],
            [
                "src/app/bookmarks/[id]/page.tsx#default",
                "next-page",
                "/bookmarks/[id]",
            ],
            ["src/app/layout.tsx#default", "next-layout", "/"],
        ]);
    });

    it("makes each HTTP method a route handler exports a next-route-handler with its path", () => {
        expect(
            factsOf("src/app/api/bookmarks/route.ts")
                .slice(1)
                .map((node) =>
                    node.kind === "file" ? [] : [node.id, node.kind, node.http],
                ),
        ).toEqual([
            [
                "src/app/api/bookmarks/route.ts#GET",
                "next-route-handler",
                { method: "GET", path: "/api/bookmarks" },
            ],
            [
                "src/app/api/bookmarks/route.ts#POST",
                "next-route-handler",
                { method: "POST", path: "/api/bookmarks" },
            ],
        ]);
    });

    it("marks a file that begins with use client or use server", () => {
        const flagged = shelfFacts
            .map((fileFacts) => fileFacts.nodes[0])
            .filter(
                (node) =>
                    node?.kind === "file" &&
                    (node.client !== undefined || node.server !== undefined),
            );

        expect(flagged).toEqual([
            {
                id: "src/app/(marketing)/about/page.tsx",
                kind: "file",
                line: 1,
                client: true,
            },
            {
                id: "src/bookmarks/bookmark-actions.ts",
                kind: "file",
                line: 1,
                server: true,
            },
            {
                id: "src/components/tag-list.tsx",
                kind: "file",
                line: 1,
                client: true,
            },
        ]);
    });

    it("gives no component to a PascalCase function in a .ts file", () => {
        expect(nodeOf("src/accounts/account.ts", "CurrentAccount").kind).toBe(
            "function",
        );

        const components = shelfFacts
            .filter((fileFacts) => fileFacts.file.endsWith(".ts"))
            .flatMap((fileFacts) => fileFacts.nodes)
            .filter((node) => node.kind === "react-component");
        expect(components).toEqual([]);
    });
});

describe("extractFileFacts React and Next.js edge cases", () => {
    it("reads App Router routes from the package folder, not the repository root", () => {
        const sourceFile = createInMemorySourceFile(
            "export default function Page() { return null; }\n",
            "/repo/apps/web/app/(shop)/cart/page.tsx",
        );
        const facts = extractFileFacts({
            root: "/repo",
            entry: {
                path: "apps/web/app/(shop)/cart/page.tsx",
                sourceFile,
                packagePath: "apps/web",
            },
        });

        expect(facts.nodes[1]).toMatchObject({
            id: "apps/web/app/(shop)/cart/page.tsx#default",
            kind: "next-page",
            route: "/cart",
        });

        const outsideApp = extractFileFacts({
            root: "/repo",
            entry: {
                path: "apps/web/app/(shop)/cart/page.tsx",
                sourceFile,
                packagePath: "apps/other",
            },
        });

        expect(outsideApp.nodes[1]?.kind).toBe("function");
    });

    it("leaves a route file's non-method and unexported functions plain, and an arrow hook a hook", () => {
        const sourceFile = createInMemorySourceFile(
            [
                "export async function GET(): Promise<Response> { return new Response(); }",
                "async function POST(): Promise<Response> { return new Response(); }",
                "export function helper(): number { return POST.length; }",
                "export const useCount = (start: number): number => start;",
                'export const dynamic = "force-static";',
            ].join("\n"),
            "/repo/app/route.ts",
        );
        const nodes = extractFileFacts({
            root: "/repo",
            entry: { path: "app/route.ts", sourceFile, packagePath: "." },
        }).nodes.map((node) => [node.id, node.kind]);

        expect(nodes).toEqual([
            ["app/route.ts", "file"],
            ["app/route.ts#GET", "next-route-handler"],
            ["app/route.ts#POST", "function"],
            ["app/route.ts#helper", "function"],
            ["app/route.ts#useCount", "hook"],
            ["app/route.ts#dynamic", "const"],
        ]);
    });
});

describe("extractFileFacts edges on the Shelf fixture", () => {
    const staticCall = (from: string, to: string): EdgeFactType => ({
        from,
        to,
        rel: "calls",
        confidence: "static",
    });

    it("links each controller route to its service method through the injected property's type", () => {
        const controller =
            "src/bookmarks/bookmarks.controller.ts#BookmarksController";
        const service = "src/bookmarks/bookmarks.service.ts#BookmarksService";
        const serviceCalls = fileFactsOf(
            "src/bookmarks/bookmarks.controller.ts",
        ).edges.filter((edge) => edge.to.startsWith(service));

        expect(serviceCalls).toEqual([
            staticCall(`${controller}.create`, `${service}.create`),
            staticCall(`${controller}.list`, `${service}.list`),
            staticCall(`${controller}.remove`, `${service}.remove`),
            staticCall(`${controller}.show`, `${service}.show`),
            staticCall(`${controller}.update`, `${service}.update`),
        ]);
    });

    it("marks a type-only import typeOnly, and a mixed pair of imports not", () => {
        expect(fileFactsOf("src/app/api/bookmarks/route.ts").edges).toEqual([
            {
                from: "src/app/api/bookmarks/route.ts",
                to: "src/bookmarks/bookmark.schema.ts",
                rel: "imports",
                typeOnly: true,
            },
        ]);
        // account.ts is imported once for a value and once for a type.
        expect(
            fileFactsOf("src/bookmarks/bookmarks.controller.ts").edges.find(
                (edge) => edge.to === "src/accounts/account.ts",
            ),
        ).toEqual({
            from: "src/bookmarks/bookmarks.controller.ts",
            to: "src/accounts/account.ts",
            rel: "imports",
        });
    });

    it("gives a barrel reexports edges, and its consumer an import of the barrel and no edge to a package", () => {
        expect(fileFactsOf("src/bookmarks/index.ts").edges).toEqual([
            {
                from: "src/bookmarks/index.ts",
                to: "src/bookmarks/bookmark.schema.ts",
                rel: "reexports",
                typeOnly: true,
            },
            ...[
                "src/bookmarks/bookmarks.module.ts",
                "src/bookmarks/bookmarks.service.ts",
                "src/components/bookmark-card.tsx",
                "src/search/search.ts",
            ].map((to) => ({
                from: "src/bookmarks/index.ts",
                to,
                rel: "reexports" as const,
            })),
        ]);
        expect(fileFactsOf("src/bookmarks/bookmark-summary.ts")).toMatchObject({
            edges: [
                {
                    from: "src/bookmarks/bookmark-summary.ts",
                    to: "src/bookmarks/index.ts",
                    rel: "imports",
                },
                staticCall(
                    "src/bookmarks/bookmark-summary.ts#summarise",
                    "src/search/search.ts#toWords",
                ),
            ],
        });
        expect(
            fileFactsOf("src/bookmarks/bookmark-summary.ts").unresolvedCalls,
        ).toBeUndefined();
    });

    it("counts a call to a callback parameter or prop as unresolved", () => {
        expect(fileFactsOf("src/search/search.ts").unresolvedCalls).toBe(2);
        expect(
            fileFactsOf("src/components/bookmark-card.tsx").unresolvedCalls,
        ).toBe(1);
    });

    it("gives every file the same edges whatever order the files are processed in", async () => {
        const reversed = await extractShelf((paths) => [...paths].reverse());
        expect(reversed.reverse()).toEqual(shelfFacts);
    });

    it("keeps every Shelf hash unless a pull request changes it on purpose", () => {
        // A digest of every fileHash, factsHash and bodyHash of the Shelf.
        // A change to how anything is hashed makes every note stale, so it
        // must be deliberate: update this value in the same pull request.
        // extract/T-005 changed it on purpose: it added Nest files and a
        // route to the fixture, and a Nest kind and decorators now enter
        // the factsHash of Nest classes and routes. Every node outside the
        // Nest files kept the hash extract/T-003 wrote. extract/T-006 did the
        // same for React and Next.js: it added files and a POST handler to
        // the fixture, and the component, page and GET handler that gained
        // a kind, props or a route changed their factsHash.
        const lines = shelfFacts.flatMap((fileFacts) => [
            `${fileFacts.file} ${fileFacts.fileHash}`,
            ...fileFacts.nodes.flatMap((node) =>
                node.kind === "file"
                    ? []
                    : [`${node.id} ${node.factsHash} ${node.bodyHash}`],
            ),
        ]);

        expect(lines).toHaveLength(96);
        expect(shortHash(lines.sort(compareCodeUnits).join("\n"))).toBe(
            "7e7a712cfdee",
        );
    });

    it("never points an edge at a node that is not in the facts", () => {
        const ids = new Set(
            shelfFacts.flatMap((fileFacts) =>
                fileFacts.nodes.map((node) => node.id),
            ),
        );
        for (const fileFacts of shelfFacts) {
            for (const edge of fileFacts.edges) {
                expect(ids).toContain(edge.from);
                expect(ids).toContain(edge.to);
            }
        }
    });
});

describe("extractFileFacts reexports", () => {
    it("lists only the declarations that have a node on a mapped file", () => {
        const [, , , , barrel] = createInMemorySourceFiles({
            "/repo/src/a.ts":
                "export let lv = 1;\nexport const cv = 1;\nexport type T = string;\nexport function f() {}\nexport const arrow = () => 1;",
            "/repo/src/excluded.ts": "export const ex = 1;",
            "/repo/src/types.d.ts": "export declare const dd: number;",
            "/repo/node_modules/dep/index.ts": "export const dep = 1;",
            "/repo/src/subject.ts": [
                'export { lv, cv, T, f, arrow } from "./a";',
                'export { ex } from "./excluded";',
                'export { dd } from "./types";',
                'export { dep } from "../node_modules/dep/index";',
            ].join("\n"),
        });
        if (barrel === undefined) {
            throw new Error("Five files were created.");
        }

        const [fileNode] = extractFileFacts({
            root: "/repo",
            entry: { path: "src/subject.ts", sourceFile: barrel },
            sourcePaths: new Set(["src/a.ts", "src/subject.ts"]),
        }).nodes;
        expect(fileNode).toEqual({
            id: "src/subject.ts",
            kind: "file",
            line: 1,
            reexports: [
                "src/a.ts#T",
                "src/a.ts#arrow",
                "src/a.ts#cv",
                "src/a.ts#f",
            ],
        });
    });
});

describe("extractFileFacts unique ids", () => {
    const MERGED = [
        "export interface W { a: number }",
        "export class W { b = 1; static create(): W { return new W(); } create(): number { return 1; } static get value(): number { return 1; } get value(): number { return 2; } static only(): void {} }",
        "interface Foo { a: number }",
        "export const Foo = 1;",
        "export type Bar = { a: number };",
        "export const Bar = 2;",
        "export interface M { a: number }",
        "export interface M { b: number }",
        "export function nf(): void {}",
        "export namespace nf { export const x = 1; }",
        "export enum E { A }",
        "export namespace E { export const y = 1; }",
        "export class C {}",
        "export namespace C { export const z = 1; }",
    ].join("\n");

    it("gives one node to each name, the value's when a type shares it", () => {
        const nodes = extractText(MERGED);
        expect(nodes.map((node) => `${node.id} ${node.kind}`)).toEqual([
            "src/subject.ts file",
            "src/subject.ts#W class",
            "src/subject.ts#W.static.create method",
            "src/subject.ts#W.create method",
            "src/subject.ts#W.static.value method",
            "src/subject.ts#W.value method",
            "src/subject.ts#W.only method",
            "src/subject.ts#Foo const",
            "src/subject.ts#Bar const",
            "src/subject.ts#M type",
            "src/subject.ts#nf function",
            "src/subject.ts#E type",
            "src/subject.ts#C class",
        ]);
        const ids = nodes.map((node) => node.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("changes the value's factsHash when its merged interface changes", () => {
        const before = hashesOf(MERGED, "src/subject.ts#W").factsHash;
        const after = hashesOf(
            MERGED.replace("{ a: number }", "{ a: string }"),
            "src/subject.ts#W",
        ).factsHash;
        expect(after).not.toBe(before);
    });

    it("gives the same id to a static overload as to its implementation", () => {
        const nodes = extractText(
            "export class A { static make(x: string): A; static make(x: number): A; static make(x: unknown): A { return new A(); } make(): void {} }",
        );
        expect(nodes.map((node) => node.id)).toEqual([
            "src/subject.ts",
            "src/subject.ts#A",
            "src/subject.ts#A.static.make",
            "src/subject.ts#A.make",
        ]);
    });
});

describe("extractFileFacts comments", () => {
    const WITH_COMMENTS = [
        "declare function Dec(options: object): ClassDecorator;",
        "declare const Missing: any;",
        "// leading",
        "@Dec({ a: 1, // note",
        "    /* block */ b: 2 })",
        "export class K<T extends { a: string // constraint note",
        "} = { a: string /* default note */ }> {}",
        "export function g(x: Missing<{ a: string // written note",
        "}>): void {}",
    ].join("\n");
    const WITHOUT_COMMENTS = [
        "declare function Dec(options: object): ClassDecorator;",
        "declare const Missing: any;",
        "",
        "@Dec({ a: 1,",
        "    b: 2 })",
        "export class K<T extends { a: string",
        "} = { a: string }> {}",
        "export function g(x: Missing<{ a: string",
        "}>): void {}",
    ].join("\n");

    it("keeps comments out of generics, decorators and written types", () => {
        const nodes = extractText(WITH_COMMENTS);
        const classNode = nodes.find((node) => node.id.endsWith("#K"));
        const functionNode = nodes.find((node) => node.id.endsWith("#g"));
        expect(classNode).toMatchObject({
            decorators: ["@Dec({ a: 1, b: 2 })"],
            generics: [
                {
                    name: "T",
                    constraint: "{ a: string }",
                    default: "{ a: string }",
                },
            ],
        });
        expect(functionNode).toMatchObject({
            params: [{ name: "x", type: "Missing<{ a: string }>" }],
        });
    });

    it("does not change a factsHash when only comments change", () => {
        expect(hashesOf(WITH_COMMENTS, "src/subject.ts#K")).toEqual(
            hashesOf(WITHOUT_COMMENTS, "src/subject.ts#K"),
        );
        expect(
            extractText(WITH_COMMENTS).map((node) => JSON.stringify(node)),
        ).toEqual(
            extractText(WITHOUT_COMMENTS).map((node) => JSON.stringify(node)),
        );
    });
});

describe("extractFileFacts as const", () => {
    it("widens every literal type inside a const", () => {
        const nodes = extractText(
            [
                'export const SETTINGS = { token: "sk-123", "a-b": 1, n: { on: true, big: 10n, neg: -2 } } as const;',
                'export const LIST = ["a", 1, false] as const;',
                "export const ALIAS = LIST;",
                'export const PLAIN = { token: "sk-123" };',
                'export const DECLARED: { mode: "a" | "b" } = { mode: "a" };',
                'export const TEXT = "sk-123" as const;',
            ].join("\n"),
        );
        const typeOf = (name: string): unknown =>
            (
                nodes.find((node) => node.id === `src/subject.ts#${name}`) as {
                    type: string;
                }
            ).type;
        expect(typeOf("SETTINGS")).toBe(
            '{ readonly "a-b": number; readonly n: { readonly big: bigint; readonly neg: number; readonly on: boolean; }; readonly token: string; }',
        );
        expect(typeOf("LIST")).toBe("readonly [string, number, boolean]");
        expect(typeOf("ALIAS")).toBe("readonly [string, number, boolean]");
        expect(typeOf("PLAIN")).toBe("{ token: string; }");
        expect(typeOf("DECLARED")).toBe('{ mode: "a" | "b"; }');
        expect(typeOf("TEXT")).toBe("string");
        expect(JSON.stringify(nodes)).not.toContain("sk-123");
    });

    it("widens the literals of a union and of type arguments", () => {
        const nodes = extractText(
            [
                "declare const flag: boolean;",
                'export const MODE = flag ? "prod" : "dev";',
                'export const ROLES = new Set(["admin", "user"] as const);',
                'export const CACHE = new Map([["sk-123", flag ? 1 : 2] as const]);',
                'export const list = () => ["a"] as const;',
                'export const PICK = (mode: "x") => mode;',
                'export const SIZES = flag ? (["s"] as const) : null;',
            ].join("\n"),
        );
        const types = Object.fromEntries(
            nodes.flatMap((node) =>
                "type" in node ? [[node.id.split("#")[1], node.type]] : [],
            ),
        );

        expect(types).toMatchObject({
            MODE: "string",
            ROLES: "Set<string>",
            CACHE: "Map<string, number>",
            SIZES: "readonly [string] | null",
        });
        expect(JSON.stringify(Object.values(types))).not.toContain("sk-123");
    });
});

describe("extractFileFacts overload lookups", () => {
    it("asks ts-morph for overloads only where a name is declared more than once", () => {
        const functions = Array.from(
            { length: 200 },
            (_, index) =>
                `export function f${index}(a: number): number { return a; }`,
        );
        const methods = Array.from(
            { length: 200 },
            (_, index) => `    m${index}(a: number): number { return a; }`,
        );
        const text = [
            ...functions,
            "export function over(a: string): string;",
            "export function over(a: number): number;",
            "export function over(a: unknown): unknown { return a; }",
            `export class C {\n${methods.join("\n")}\n    o(a: string): void;\n    o(a: number): void;\n    o(a: unknown): void {}\n}`,
        ].join("\n");
        const sourceFile = createInMemorySourceFile(text);
        const functionSpy = vi.spyOn(
            FunctionDeclaration.prototype,
            "getOverloads",
        );
        const methodSpy = vi.spyOn(MethodDeclaration.prototype, "getOverloads");
        try {
            const nodes = extractFileFacts({
                root: "/repo",
                entry: { path: "src/subject.ts", sourceFile },
            }).nodes;
            expect(
                nodes.find((node) => node.id.endsWith("#over")),
            ).toMatchObject({
                overloads: 2,
            });
            expect(
                nodes.find((node) => node.id.endsWith("#C.o")),
            ).toMatchObject({
                overloads: 2,
            });
            expect(functionSpy.mock.calls.length).toBeLessThan(10);
            expect(methodSpy.mock.calls.length).toBeLessThan(10);
        } finally {
            functionSpy.mockRestore();
            methodSpy.mockRestore();
        }
    });
});

describe("extractFileFacts on wrapped exports", () => {
    function extractAt(
        filePath: string,
        text: string,
        others: Readonly<Record<string, string>> = {},
    ): NodeFactType[] {
        const [sourceFile] = createInMemorySourceFiles({
            [`/repo/${filePath}`]: text,
            "/repo/src/jsx.d.ts":
                "declare namespace JSX { interface Element {} interface IntrinsicElements { div: {} } }",
            "/repo/src/wrap.ts": [
                "export const memo = <T,>(value: T): T => value;",
                "export const withAuth = <T,>(value: T): T => value;",
                "export const create = () => ({ GET: (): number => 1, POST: (): number => 2 });",
            ].join("\n"),
            ...others,
        });
        return withoutHashes(
            extractFileFacts({
                root: "/repo",
                entry: { path: filePath, sourceFile: sourceFile! },
            }).nodes.slice(1),
        );
    }

    const route = "src/app/links/route.ts";
    const page = "src/app/links/page.tsx";

    it("gives one handler exported under two methods both of them", () => {
        expect(
            extractAt(
                route,
                "function handler(): number { return 1; }\nexport { handler as GET, handler as POST };",
            ),
        ).toMatchObject([
            {
                id: `${route}#handler`,
                kind: "next-route-handler",
                http: {
                    method: "GET",
                    otherMethods: ["POST"],
                    path: "/links",
                },
            },
        ]);
    });

    it("reads destructured and wrapped route handlers", () => {
        const import_ = 'import { create, withAuth } from "../../wrap.js";\n';
        expect(
            extractAt(
                route,
                `${import_}export const { GET, POST } = create();`,
            ),
        ).toMatchObject([
            {
                id: `${route}#GET`,
                kind: "next-route-handler",
                http: { method: "GET" },
            },
            { id: `${route}#POST`, http: { method: "POST" } },
        ]);
        expect(
            extractAt(
                route,
                `${import_}export const GET = withAuth(async () => 1);`,
            ),
        ).toMatchObject([{ id: `${route}#GET`, kind: "next-route-handler" }]);
        // Outside a route file a destructured const still has no node.
        expect(
            extractAt(
                "src/app/a.ts",
                `import { create } from "../wrap.js";\nexport const { GET } = create();`,
            ),
        ).toEqual([]);
    });

    it.each([
        'export { default } from "../../home.js";',
        'export { Home as default } from "../../home.js";',
        'import Home from "../../home.js";\nexport default Home;',
    ])("reads the page of %s", (text) => {
        expect(extractAt(page, text)).toMatchObject([
            {
                id: `${page}#default`,
                kind: "next-page",
                route: "/links",
                exported: true,
            },
        ]);
    });

    it("keeps the route of a page that wraps its default export", () => {
        const import_ = 'import { withAuth } from "../../wrap.js";\n';
        expect(
            extractAt(
                page,
                `${import_}function Page(props: { a: string }) { return <div />; }\nexport default withAuth(Page);`,
            ),
        ).toMatchObject([
            {
                id: `${page}#Page`,
                kind: "next-page",
                route: "/links",
                exported: true,
                props: [{ name: "a", type: "string" }],
            },
        ]);
        expect(
            extractAt(
                page,
                `${import_}import { Card } from "./card.js";\nexport default withAuth(Card);`,
            ),
        ).toMatchObject([
            { id: `${page}#default`, kind: "next-page", route: "/links" },
        ]);
        // A wrapped class keeps its own node, and the export is the page.
        expect(
            extractAt(
                page,
                `${import_}class Legacy {}\nexport default withAuth(Legacy);`,
            ),
        ).toMatchObject([
            { id: `${page}#Legacy`, kind: "class" },
            { id: `${page}#default`, kind: "next-page" },
        ]);
        expect(
            extractAt(
                page,
                `${import_}export default withAuth(function Inner(props: { b: number }) { return <div />; });`,
            ),
        ).toMatchObject([
            {
                id: `${page}#default`,
                kind: "next-page",
                props: [{ name: "b", type: "number" }],
            },
        ]);
    });

    it("finds a component written inside a default memo, or named inside a const's", () => {
        expect(
            extractAt(
                "src/card.tsx",
                'import { memo } from "./wrap.js";\nexport default memo(function Card() { return <div />; });',
            ),
        ).toMatchObject([
            { id: "src/card.tsx#default", kind: "react-component" },
        ]);
        expect(
            extractAt(
                "src/named.tsx",
                'import { memo } from "./wrap.js";\nfunction CardImpl(props: { c: string }) { return <div />; }\nexport const Card = memo(CardImpl);',
            ),
        ).toMatchObject([
            { id: "src/named.tsx#CardImpl", kind: "react-component" },
            {
                id: "src/named.tsx#Card",
                kind: "react-component",
                props: [{ name: "c", type: "string" }],
            },
        ]);
    });

    it.each([
        "function Card() { return <div />; }\nexport default memo(Card);",
        "const Card = () => <div />;\nexport default observer(memo(Card));",
        "function Card() { return <div />; }\nexport default connect(select)(Card);",
    ])(
        "counts the component a default export wraps as exported: %s",
        (text) => {
            expect(
                extractAt(
                    "src/card.tsx",
                    `import { connect, memo, observer } from "./wrap.js";\nfunction select() { return 1; }\n${text}`,
                ),
            ).toMatchObject([
                {
                    id: "src/card.tsx#select",
                    kind: "function",
                    exported: false,
                },
                {
                    id: "src/card.tsx#Card",
                    kind: "react-component",
                    exported: true,
                },
            ]);
        },
    );

    it("does not count a plain function passed to a default export's call as exported", () => {
        expect(
            extractAt(
                "src/store.ts",
                'import { createStore } from "./wrap.js";\nfunction Reducer() { return 1; }\nexport default createStore(Reducer);',
            ),
        ).toMatchObject([{ id: "src/store.ts#Reducer", exported: false }]);
    });

    it("calls a component written inside a default memo when its tag is rendered", () => {
        const [, card, , user] = createInMemorySourceFiles({
            "/repo/src/jsx.d.ts":
                "declare namespace JSX { interface Element {} }",
            "/repo/src/card.tsx":
                "declare function memo<T>(value: T): T;\nexport default memo(() => <></>);",
            "/repo/src/wrap.ts": "export {};",
            "/repo/src/use.tsx":
                'import Card from "./card.js";\nexport function Use() { return <Card />; }',
        });
        expect(card).toBeDefined();
        expect(
            extractFileFacts({
                root: "/repo",
                entry: { path: "src/use.tsx", sourceFile: user! },
            }).edges,
        ).toContainEqual({
            from: "src/use.tsx#Use",
            to: "src/card.tsx#default",
            rel: "calls",
            confidence: "static",
        });
    });
});

describe("extractFileFacts return types", () => {
    it("keeps a written type predicate or assertion", () => {
        const nodes = extractText(
            [
                "export type Item = { id: string };",
                'export function isKey(v: unknown): v is  "b" | "a" { return true; }',
                "export function assertSet(v: unknown): asserts v {}",
                "export function assertItem(v: unknown): asserts v is Item {}",
                "export const isItem = (v: unknown): v is Item[] => true;",
                "export class Node {",
                "    isItem(): this is Node & Item { return true; }",
                "}",
            ].join("\n"),
        );

        expect(
            nodes.flatMap((node) => ("returns" in node ? [node.returns] : [])),
        ).toEqual([
            'v is "a" | "b"',
            "asserts v",
            "asserts v is Item",
            "v is Item[]",
            "this is Item & Node",
        ]);
    });
});
