import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { buildUsageGraph, listDependents, listGroup } from "./usage-graph.js";

const facts = [
    createFacts(
        "a.ts",
        {
            Shape: { kind: "type" },
            Box: { kind: "class" },
            "Box.open": { kind: "method" },
            BoxSet: { kind: "class" },
        },
        [],
    ),
    createFacts(
        "b.ts",
        {
            Service: {
                kind: "nest-provider",
                dependencies: [
                    { name: "box", type: "Box", from: "a.ts#Box" },
                    { name: "other", type: "Other" },
                ],
            },
            AppModule: {
                kind: "nest-module",
                module: {
                    providers: [
                        { id: "b.ts#Service" },
                        { text: "useValue", unresolved: true },
                    ],
                },
            },
        },
        [["b.ts", "imports", "a.ts"]],
    ),
];

describe("buildUsageGraph", () => {
    const graph = buildUsageGraph(facts);

    it("links injected dependencies and module lists", () => {
        expect(graph.uses.get("b.ts#Service")).toEqual([
            { id: "a.ts#Box", rel: "injects" },
        ]);
        expect(graph.usedBy.get("b.ts#Service")).toEqual([
            { id: "b.ts#AppModule", rel: "lists" },
        ]);
    });

    it("groups a file with its declarations and a class with its members", () => {
        expect(listGroup(graph, "a.ts#Box")).toEqual([
            "a.ts#Box",
            "a.ts#Box.open",
        ]);
        expect(listGroup(graph, "a.ts")).toHaveLength(5);
        expect(listGroup(graph, "none")).toEqual(["none"]);
    });

    it("adds the importers of the file for a type, not for a method", () => {
        expect(listDependents(graph, "a.ts#Shape")).toEqual([
            { id: "b.ts", rel: "imports" },
        ]);
        expect(listDependents(graph, "a.ts#Box.open")).toEqual([]);
    });

    it("counts importers for every Nest class, and constructor callers for a class", () => {
        const nest = buildUsageGraph([
            createFacts("guard.ts", {
                Guard: { kind: "nest-provider" },
                Module: { kind: "nest-module" },
                Controller: { kind: "nest-controller" },
                "Guard.constructor": { kind: "method" },
            }),
            createFacts("use.ts", { make: {} }, [
                ["use.ts", "imports", "guard.ts"],
                ["use.ts#make", "calls", "guard.ts#Guard.constructor"],
            ]),
        ]);

        for (const name of ["Module", "Controller"]) {
            expect(listDependents(nest, `guard.ts#${name}`)).toEqual([
                { id: "use.ts", rel: "imports" },
            ]);
        }
        expect(listDependents(nest, "guard.ts#Guard")).toEqual([
            { id: "use.ts#make", rel: "calls" },
            { id: "use.ts", rel: "imports" },
        ]);
    });
});
