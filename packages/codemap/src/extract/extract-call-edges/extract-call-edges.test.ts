import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../test/in-memory-source-files.js";
import { extractFileFacts } from "../extract-file-facts/extract-file-facts.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";

const library = {
    "/repo/src/service.ts": [
        "export class Service {",
        "    find(id: string): string { return id; }",
        "}",
        "export const double = (value: number): number => value * 2;",
        "export default (value: number): number => value + 1;",
        "export interface Finder { find(id: string): string; }",
        "export function overloaded(value: string): string;",
        "export function overloaded(value: number): number;",
        "export function overloaded(value: string | number) { return value; }",
    ].join("\n"),
    "/repo/src/shapes.ts": [
        "export class WithConstructor { constructor(readonly size: number) {} }",
        "export class Plain { size = 1; }",
        "export class Child extends WithConstructor {}",
        "export class PlainChild extends Plain {}",
    ].join("\n"),
    "/repo/src/barrel.ts": 'export * from "./service";\n',
    "/repo/src/generated/client.ts":
        "export function fetchAll(): number[] { return []; }\n",
    "/repo/node_modules/dep/index.ts":
        "export function fromDep(): number { return 1; }\n",
};

function callFacts(
    text: string,
    sourcePaths?: ReadonlySet<string>,
): { edges: EdgeFactType[]; unresolvedCalls: number | undefined } {
    const files = createInMemorySourceFiles({
        ...library,
        "/repo/src/subject.ts": text,
    });
    const sourceFile = files.at(-1);
    if (sourceFile === undefined) {
        throw new Error("The subject was created.");
    }
    const facts = extractFileFacts({
        root: "/repo",
        entry: { path: "src/subject.ts", sourceFile },
        sourcePaths,
    });
    return {
        edges: facts.edges.filter((edge) => edge.rel === "calls"),
        unresolvedCalls: facts.unresolvedCalls,
    };
}

function call(from: string, to: string): EdgeFactType {
    return { from, to, rel: "calls", confidence: "static" };
}

describe("call edges", () => {
    it("resolves a method call through an injected property's type", () => {
        expect(
            callFacts(
                [
                    'import { Service } from "./service";',
                    "export class Controller {",
                    "    constructor(private readonly service: Service) {}",
                    "    show(id: string): string { return this.service.find(id); }",
                    "}",
                ].join("\n"),
            ),
        ).toEqual({
            edges: [
                call(
                    "src/subject.ts#Controller.show",
                    "src/service.ts#Service.find",
                ),
            ],
            unresolvedCalls: undefined,
        });
    });

    it("keys a call through a barrel, a const arrow, a default export and an overload by the definition", () => {
        expect(
            callFacts(
                [
                    'import { double, overloaded } from "./barrel";',
                    'import increment from "./service";',
                    "export function run(): number {",
                    "    overloaded(1);",
                    "    return increment(double(2));",
                    "}",
                ].join("\n"),
            ).edges,
        ).toEqual([
            call("src/subject.ts#run", "src/service.ts#default"),
            call("src/subject.ts#run", "src/service.ts#double"),
            call("src/subject.ts#run", "src/service.ts#overloaded"),
        ]);
    });

    it("gives a top-level call the file as caller, and a property initializer the class", () => {
        expect(
            callFacts(
                [
                    'import { double } from "./service";',
                    "double(1);",
                    "export class Holder { value = double(2); }",
                ].join("\n"),
            ).edges,
        ).toEqual([
            call("src/subject.ts", "src/service.ts#double"),
            call("src/subject.ts#Holder", "src/service.ts#double"),
        ]);
    });

    it("counts calls it cannot resolve: an any value, a missing package, an interface method, a callback", () => {
        expect(
            callFacts(
                [
                    'import type { Finder } from "./service";',
                    'import { missing } from "not-installed";',
                    "declare const loose: any;",
                    "export function run(finder: Finder, done: () => void): void {",
                    "    loose.anything();",
                    "    missing();",
                    '    finder.find("a");',
                    "    done();",
                    "}",
                ].join("\n"),
            ),
        ).toEqual({ edges: [], unresolvedCalls: 4 });
    });

    it("counts a top-level unresolved call, and a call to an export = function, which has no id", () => {
        const files = createInMemorySourceFiles({
            "/repo/src/legacy.ts":
                "export = function legacy(): number { return 1; };",
            "/repo/src/subject.ts": [
                'import legacy = require("./legacy");',
                "declare const loose: any;",
                "loose.top();",
                "export function run(): number { return legacy(); }",
            ].join("\n"),
        });
        const sourceFile = files.at(-1);
        if (sourceFile === undefined) {
            throw new Error("The subject was created.");
        }
        const facts = extractFileFacts({
            root: "/repo",
            entry: { path: "src/subject.ts", sourceFile },
        });

        expect(facts.edges.filter((edge) => edge.rel === "calls")).toEqual([]);
        expect(facts.unresolvedCalls).toBe(2);
    });

    it("drops without counting a call into a package, TypeScript's lib or an excluded file", () => {
        expect(
            callFacts(
                [
                    'import { fromDep } from "../node_modules/dep/index";',
                    'import { fetchAll } from "./generated/client";',
                    "export function run(): string {",
                    "    fromDep();",
                    "    fetchAll();",
                    '    return [1, 2].map(String).join(",");',
                    "}",
                ].join("\n"),
                new Set(["src/subject.ts", "src/service.ts"]),
            ),
        ).toEqual({ edges: [], unresolvedCalls: undefined });
    });

    it("skips a local helper, an immediately invoked arrow, a call to itself and a dynamic import", () => {
        expect(
            callFacts(
                [
                    "export function countdown(value: number): number {",
                    "    function step(current: number): number { return current - 1; }",
                    "    const half = (current: number): number => current / 2;",
                    "    if (value <= 0) { return 0; }",
                    '    void import("./service");',
                    "    const third = ((current: number): number => current / 3)(value);",
                    "    return countdown(step(half(third)));",
                    "}",
                ].join("\n"),
            ),
        ).toEqual({ edges: [], unresolvedCalls: undefined });
    });

    describe("constructor calls", () => {
        it("points new X() to the constructor when the class declares one, else to the class", () => {
            expect(
                callFacts(
                    [
                        'import { Plain, WithConstructor } from "./shapes";',
                        "export function build(): number {",
                        "    return new WithConstructor(1).size + new Plain().size;",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({
                edges: [
                    call("src/subject.ts#build", "src/shapes.ts#Plain"),
                    call(
                        "src/subject.ts#build",
                        "src/shapes.ts#WithConstructor.constructor",
                    ),
                ],
                unresolvedCalls: undefined,
            });
        });

        it("points new Child() to the class when the constructor is only inherited", () => {
            expect(
                callFacts(
                    [
                        'import { Child, PlainChild } from "./shapes";',
                        "export function build(): number {",
                        "    return new Child(1).size + new PlainChild().size;",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({
                edges: [
                    call("src/subject.ts#build", "src/shapes.ts#Child"),
                    call("src/subject.ts#build", "src/shapes.ts#PlainChild"),
                ],
                unresolvedCalls: undefined,
            });
        });

        it("points super() to the parent constructor, else to the parent class", () => {
            expect(
                callFacts(
                    [
                        'import { Plain, WithConstructor } from "./shapes";',
                        "export class A extends WithConstructor {",
                        "    constructor() { super(1); }",
                        "}",
                        "export class B extends Plain {",
                        "    constructor() { super(); }",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({
                edges: [
                    call(
                        "src/subject.ts#A.constructor",
                        "src/shapes.ts#WithConstructor.constructor",
                    ),
                    call("src/subject.ts#B.constructor", "src/shapes.ts#Plain"),
                ],
                unresolvedCalls: undefined,
            });
        });

        it("points super() in a class expression to that expression's parent", () => {
            expect(
                callFacts(
                    [
                        'import { Plain, WithConstructor } from "./shapes";',
                        "export class Outer extends WithConstructor {",
                        "    make(): unknown {",
                        "        return class extends Plain { constructor() { super(); } };",
                        "    }",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({
                edges: [
                    call(
                        "src/subject.ts#Outer",
                        "src/shapes.ts#WithConstructor.constructor",
                    ),
                    call("src/subject.ts#Outer.make", "src/shapes.ts#Plain"),
                ],
                unresolvedCalls: undefined,
            });
        });

        it("finds the class of a name that also declares an interface", () => {
            expect(
                callFacts(
                    [
                        "export interface Merged { extra?: number }",
                        "export class Merged { size = 1; }",
                        "export function build(): number {",
                        "    return new Merged().size;",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({
                edges: [call("src/subject.ts#build", "src/subject.ts#Merged")],
                unresolvedCalls: undefined,
            });
        });

        it("gives no edge and no count for a class off the map or from lib", () => {
            expect(
                callFacts(
                    [
                        'import { Plain } from "./shapes";',
                        "export function build(): unknown {",
                        "    return [new Map(), new Plain()];",
                        "}",
                    ].join("\n"),
                    new Set(["src/subject.ts", "src/service.ts"]),
                ),
            ).toEqual({ edges: [], unresolvedCalls: undefined });
        });

        it("counts new on an any value as unresolved, and skips a self-construction", () => {
            expect(
                callFacts(
                    [
                        "declare const Loose: any;",
                        "export class Node2 {",
                        "    constructor() { void new Node2(); }",
                        "    make(): unknown { return new Loose(); }",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({ edges: [], unresolvedCalls: 1 });
        });

        it("keeps a class declared inside the caller local", () => {
            expect(
                callFacts(
                    [
                        "export function run(): unknown {",
                        "    class Inner {}",
                        "    return new Inner();",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual({ edges: [], unresolvedCalls: undefined });
        });
    });
});

describe("component tags", () => {
    const components = {
        "/repo/src/card.tsx": [
            "export function Card() { return <div />; }",
            "export default function Panel() { return <div />; }",
            "export class Legacy { render() { return <div />; } }",
            "export const Lazy = 1 as unknown as () => null;",
        ].join("\n"),
        "/repo/src/memo.tsx": [
            'import { memo } from "react";',
            "function Row() { return <li />; }",
            "export default memo(Row);",
        ].join("\n"),
    };

    function tagFacts(text: string): ReturnType<typeof callFacts> {
        const files = createInMemorySourceFiles({
            ...components,
            "/repo/src/subject.tsx": text,
        });
        const facts = extractFileFacts({
            root: "/repo",
            entry: {
                path: "src/subject.tsx",
                sourceFile: files.at(-1) as (typeof files)[number],
            },
        });
        return {
            edges: facts.edges.filter((edge) => edge.rel === "calls"),
            unresolvedCalls: facts.unresolvedCalls,
        };
    }

    it("calls the component a tag names, from the declaration that renders it", () => {
        expect(
            tagFacts(
                [
                    'import Panel, { Card, Legacy, Lazy } from "./card";',
                    'import Row from "./memo";',
                    "export function Page() {",
                    "    return <Panel><Card /><Card></Card><Legacy /><Lazy /><Row /></Panel>;",
                    "}",
                ].join("\n"),
            ).edges,
        ).toEqual(
            [
                "src/card.tsx#Card",
                "src/card.tsx#Lazy",
                "src/card.tsx#Legacy",
                "src/card.tsx#default",
                "src/memo.tsx#Row",
            ].map((to) => call("src/subject.tsx#Page", to)),
        );
    });

    it("adds no edge for HTML elements, fragments or a component's own tag", () => {
        expect(
            tagFacts(
                [
                    "export function Tree(): unknown {",
                    "    return <><div><my-element /><svg:path /></div><Tree /></>;",
                    "}",
                ].join("\n"),
            ),
        ).toEqual({ edges: [], unresolvedCalls: undefined });
    });

    it("counts a tag it cannot tie to a declaration, a local one aside", () => {
        expect(
            tagFacts(
                [
                    "export function Page({ Slot }: { Slot: () => null }) {",
                    "    const Local = () => null;",
                    "    return <div><Slot /><Missing /><Local /></div>;",
                    "}",
                ].join("\n"),
            ),
        ).toEqual({ edges: [], unresolvedCalls: 2 });
    });

    describe("uses that are not written as calls", () => {
        const members = [
            "export class Counter {",
            "    get total(): number { return 1; }",
            "    set total(value: number) {}",
            "    static get zero(): number { return 0; }",
            "}",
            "export function sql(parts: TemplateStringsArray): string { return parts[0] ?? ''; }",
            "export const logged = <T>(target: T): T => target;",
            "export class Base {}",
            "export class Built { constructor() {} }",
        ].join("\n");

        function uses(text: string): EdgeFactType[] {
            const files = createInMemorySourceFiles({
                "/repo/src/members.ts": members,
                "/repo/src/subject.ts": text,
            });
            return extractFileFacts({
                root: "/repo",
                entry: {
                    path: "src/subject.ts",
                    sourceFile: files.at(-1) as (typeof files)[number],
                },
            }).edges.filter((edge) => edge.rel === "calls");
        }

        it.each([
            ["a setter", "c.total = 2;", "Counter.total"],
            ["a getter", "return c.total;", "Counter.total"],
            ["a static getter", "return Counter.zero;", "Counter.zero"],
            ["a tagged template", "return sql`select 1`;", "sql"],
        ])("follows %s", (_, statement, member) => {
            expect(
                uses(
                    [
                        'import { Counter, sql } from "./members";',
                        "export function run(c: Counter): unknown {",
                        `    ${statement}`,
                        "}",
                    ].join("\n"),
                ),
            ).toEqual([call("src/subject.ts#run", `src/members.ts#${member}`)]);
        });

        it("follows a decorator written without parentheses", () => {
            expect(
                uses(
                    [
                        'import { logged } from "./members";',
                        'import * as members from "./members";',
                        "@logged export class Model {}",
                        "export class Other { @members.logged run(): void {} }",
                    ].join("\n"),
                ),
            ).toEqual([
                call("src/subject.ts#Model", "src/members.ts#logged"),
                call("src/subject.ts#Other.run", "src/members.ts#logged"),
            ]);
        });

        it("makes a class without a constructor call its base class's", () => {
            expect(
                uses(
                    [
                        'import { Base, Built } from "./members";',
                        "export class Sub extends Base {}",
                        "export class Ready extends Built {}",
                        "export class Failed extends Error {}",
                        "export function make(): unknown {",
                        "    class Local extends Base {}",
                        "    return Local;",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual([
                call(
                    "src/subject.ts#Ready",
                    "src/members.ts#Built.constructor",
                ),
                call("src/subject.ts#Sub", "src/members.ts#Base"),
                call("src/subject.ts#make", "src/members.ts#Base"),
            ]);
        });

        it("adds nothing for a property that is no accessor", () => {
            expect(
                uses(
                    [
                        "export function run(value: any, o: { get a(): number }) {",
                        "    return [value.total, o.a, [1].length];",
                        "}",
                    ].join("\n"),
                ),
            ).toEqual([]);
        });
    });
});

describe("calls of typed and wrapped constants", () => {
    const constants = {
        "/repo/node_modules/dep/index.d.ts": [
            "export type Handler = (value: number) => number;",
            "export declare function wrap<Value>(value: Value): Value;",
        ].join("\n"),
        "/repo/src/constants.ts": [
            'import { wrap } from "../node_modules/dep";',
            'import type { Handler as Packaged } from "../node_modules/dep";',
            "export type Handler = (value: number) => number;",
            "export const typed: Handler = (value) => value;",
            "export const annotated: (value: number) => number = (value) => value;",
            "export const satisfied = ((value: number) => value) satisfies Handler;",
            "export const cached = wrap(async (value: number) => value);",
            "export function raw(value: number) { return value; }",
            "export const wrapped = wrap(raw);",
            "export const packaged: Packaged = (value) => value;",
            "export const alias = raw;",
            "export const list = [1].map(raw);",
        ].join("\n"),
        "/repo/src/barrel.ts": [
            'export * from "./constants";',
            'export { typed as renamed } from "./constants";',
        ].join("\n"),
    };
    const NAMES = [
        "typed",
        "annotated",
        "satisfied",
        "cached",
        "wrapped",
        "packaged",
    ];

    function readCalls(subject: string, filePath = "/repo/src/subject.ts") {
        const files = createInMemorySourceFiles({
            ...constants,
            [filePath]: subject,
        });
        const sourceFile = files.find(
            (file) => file.getFilePath() === filePath,
        );
        if (sourceFile === undefined) {
            throw new Error("The subject was created.");
        }
        const facts = extractFileFacts({
            root: "/repo",
            entry: { path: filePath.slice("/repo/".length), sourceFile },
        });
        return {
            targets: facts.edges
                .filter((edge) => edge.rel === "calls")
                .map((edge) => `${edge.from.split("#")[1]} ${edge.to}`),
            unresolvedCalls: facts.unresolvedCalls,
        };
    }

    const expected = NAMES.map((name) => `run src/constants.ts#${name}`);

    it.each([
        ["an import", `import { ${NAMES.join(", ")} } from "./constants";`, ""],
        ["a re-export", `import { ${NAMES.join(", ")} } from "./barrel";`, ""],
        ["a namespace import", 'import * as ns from "./constants";', "ns."],
        ["a namespace of a barrel", 'import * as ns from "./barrel";', "ns."],
    ])("goes to the constant through %s", (_name, importLine, prefix) => {
        const calls = NAMES.map((name) => `void ${prefix}${name}(1);`);
        const { targets, unresolvedCalls } = readCalls(
            `${importLine}\nexport function run() { ${calls.join(" ")} }`,
        );
        expect(targets.sort()).toEqual([...expected].sort());
        expect(unresolvedCalls).toBeUndefined();
    });

    it("follows a renamed re-export and brackets around the name", () => {
        expect(
            readCalls(
                'import { renamed } from "./barrel";\nexport function run() { (renamed)!(1); }',
            ).targets,
        ).toEqual(["run src/constants.ts#typed"]);
    });

    it("finds a constant of the same file", () => {
        expect(
            readCalls(
                "const inner: () => void = () => {};\nexport function run() { inner(); }",
            ).targets,
        ).toEqual(["run src/subject.ts#inner"]);
    });

    it("links a wrapping or renaming constant to the function it stands for", () => {
        const { targets } = readCalls(
            constants["/repo/src/constants.ts"],
            "/repo/src/constants.ts",
        );
        expect(targets).toEqual([
            "alias src/constants.ts#raw",
            "wrapped src/constants.ts#raw",
        ]);
    });
});
