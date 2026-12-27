import { beforeAll, describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import { buildGraph } from "../../graph/build-graph/build-graph.js";
import type {
    GraphNodeType,
    GraphType,
} from "../../graph/build-graph/build-graph.type.js";
import { indexMembers } from "../index-members/index-members.js";
import { listUses } from "./list-uses.js";
import type { UsesType } from "./list-uses.type.js";

let graph: GraphType;

beforeAll(async () => {
    graph = await buildShelfGraph();
});

function list(id: string, from: GraphType = graph): UsesType {
    return listUses({ graph: from, members: indexMembers(from), id });
}

describe("listUses", () => {
    it("names the exact declarations around a method, and the route it handles", () => {
        const { uses, usedBy } = list(
            "src/bookmarks/bookmarks.controller.ts#BookmarksController.show",
        );
        expect(uses.map(({ label }) => label)).toContain(
            "BookmarksService.show",
        );
        expect(usedBy).toEqual([
            {
                id: "route:GET /bookmarks/:id",
                kind: "route",
                label: "GET /bookmarks/:id",
                rel: "handles",
            },
        ]);
    });

    it("gives each neighbour its summary", () => {
        expect(
            list("src/search/search.ts#SearchIndex.search").uses,
        ).toMatchObject([
            { label: "matchesWords" },
            {
                label: "toWords",
                summary: "Splits a query into lowercase words.",
                rel: "calls",
            },
        ]);
    });

    it("lists every caller of a service method with its summary", () => {
        const id = "src/bookmarks/bookmarks.service.ts#BookmarksService.show";
        const noted = structuredClone(graph);
        for (const { nodes } of Object.values(noted.layers)) {
            for (const node of nodes) {
                node.summary = `About ${node.label}.`;
            }
        }
        const callers = (noted.layers[id]?.edges ?? [])
            .filter(({ to, rel }) => to === id && rel === "calls")
            .map(({ from }) => from);

        expect(callers.length).toBeGreaterThan(0);

        const { usedBy } = list(id, noted);
        expect(usedBy.map((use) => use.id)).toEqual(
            expect.arrayContaining(callers),
        );

        for (const { label, summary } of usedBy) {
            expect(summary).toBe(`About ${label}.`);
        }
    });

    it("reads a folder from the layer around it", () => {
        expect(list("dir:src/search").uses.map(({ label }) => label)).toEqual([
            "bookmarks",
        ]);
        expect(list("dir:gone")).toEqual({ uses: [], usedBy: [] });
    });

    it("leaves out that a class holds a method, and follows a layer that was folded", () => {
        const node = (id: string, extra = {}): GraphNodeType => ({
            id,
            kind: "function",
            label: id,
            group: "a",
            ...extra,
        });
        const folded: GraphType = {
            project: { name: "demo", root: "a.ts" },
            layers: {
                "a.ts#run": {
                    nodes: [
                        node("a.ts#run", { opener: true }),
                        node("b.ts#one", { ghost: true }),
                        node("more:a.ts#run", { kind: "more" }),
                    ],
                    edges: [
                        {
                            from: "b.ts#one",
                            to: "a.ts#run",
                            rel: "calls",
                            count: 1,
                        },
                        {
                            from: "more:a.ts#run",
                            to: "a.ts#run",
                            rel: "calls",
                            count: 2,
                        },
                        {
                            from: "a.ts#run",
                            to: "a.ts#run.x",
                            rel: "contains",
                            count: 1,
                        },
                    ],
                },
                "more:a.ts#run": {
                    nodes: [
                        node("a.ts#run", { ghost: true }),
                        node("b.ts#two", { ghost: true }),
                        node("b.ts#three", { ghost: true }),
                    ],
                    edges: [
                        {
                            from: "b.ts#two",
                            to: "a.ts#run",
                            rel: "calls",
                            count: 1,
                        },
                        {
                            from: "b.ts#three",
                            to: "b.ts#two",
                            rel: "calls",
                            count: 1,
                        },
                    ],
                },
            },
        };
        const { uses, usedBy } = list("a.ts#run", folded);

        expect(uses).toEqual([]);
        expect(usedBy.map(({ id }) => id)).toEqual(["b.ts#one", "b.ts#two"]);
    });

    it("finds every neighbour of a file in a layer that was folded", () => {
        const names = Array.from(
            { length: 8 },
            (_, index) => `src/f${index}.ts`,
        );
        const folded = buildGraph({
            config: {
                require: { summary: ["file"] },
                layout: { maxNodesPerLayer: 4 },
                packages: [
                    {
                        id: "pkg:demo",
                        name: "demo",
                        path: ".",
                        directory: "",
                        tsconfig: "",
                    },
                ],
            },
            facts: names.map((name, index) =>
                createFacts(
                    name,
                    {},
                    index < 7
                        ? [[name, "imports", names[index + 1] ?? ""]]
                        : [],
                ),
            ),
            notes: [],
        });

        for (const [index, name] of names.entries()) {
            const { uses, usedBy } = list(name, folded);
            expect(
                uses.map(({ id }) => id),
                name,
            ).toEqual(index < 7 ? [names[index + 1]] : []);
            expect(
                usedBy.map(({ id }) => id),
                name,
            ).toEqual(index > 0 ? [names[index - 1]] : []);
        }
    });

    it("reads a file whose path has a # as a file, not a declaration", () => {
        const file = "src/a#b.ts";
        const built = buildGraph({
            config: {
                require: { summary: ["file"] },
                layout: { maxNodesPerLayer: 300 },
                packages: [
                    {
                        id: "pkg:demo",
                        name: "demo",
                        path: ".",
                        directory: "",
                        tsconfig: "",
                    },
                ],
            },
            facts: [
                createFacts(file, {}, [[file, "imports", "src/c.ts"]]),
                createFacts("src/c.ts"),
            ],
            notes: [],
        });

        expect(list(file, built).uses.map(({ id }) => id)).toEqual([
            "src/c.ts",
        ]);
        expect(list("src/c.ts", built).usedBy.map(({ id }) => id)).toEqual([
            file,
        ]);
    });
});
