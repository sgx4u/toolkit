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
});
