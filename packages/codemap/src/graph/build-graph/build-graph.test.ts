import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { MINIMUM_NODES_PER_LAYER } from "../../config/config-schema/config-schema.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { layoutGraph } from "../layout-graph/layout-graph.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import { indexMembers } from "../../viewer/index-members/index-members.js";
import { listUses } from "../../viewer/list-uses/list-uses.js";
import { buildGraph } from "./build-graph.js";
import type { GraphLayerType, GraphType } from "./build-graph.type.js";

const CONTROLLER = "src/bookmarks/bookmarks.controller.ts";

let config: CodemapConfigType;
let facts: FileFactsType[];
let graph: GraphType;

beforeAll(async () => {
    config = await loadConfig({
        cwd: path.join(import.meta.dirname, "../../../test/fixtures/shelf"),
    });
    facts = extractProjectFacts(config);
    graph = buildGraph({ config, facts, notes: [] });
});

function layer(id: string, from: GraphType = graph): GraphLayerType {
    const found = from.layers[id];
    if (found === undefined) {
        throw new Error(`No layer ${id}.`);
    }
    return found;
}

function memberIds(id: string, from: GraphType = graph): string[] {
    return layer(id, from)
        .nodes.filter((node) => !node.ghost && !node.opener)
        .map((node) => node.id);
}

describe("buildGraph on Shelf", () => {
    it("opens on the folders, then folders and files, then declarations", () => {
        expect(graph.project).toEqual({
            name: "shelf",
            root: "project:root",
            attention: "missing",
        });
        expect(memberIds("project:root")).toEqual(["dir:src"]);
        expect(memberIds("dir:src")).toContain("dir:src/bookmarks");
        expect(memberIds("dir:src/bookmarks")).toContain(CONTROLLER);

        const declared = facts
            .filter(({ file }) => file === CONTROLLER)
            .flatMap(({ nodes }) => nodes.map((node) => node.id))
            .filter((id) => id !== CONTROLLER);
        expect(declared.length).toBeGreaterThan(1);
        expect(
            memberIds(CONTROLLER).filter((id) => !id.startsWith("route:")),
        ).toEqual(declared.sort());
    });

    it("makes every node a member of one layer, and gives every layer an opener", () => {
        const members = Object.keys(graph.layers).flatMap((id) =>
            memberIds(id),
        );
        expect(new Set(members).size).toBe(members.length);

        const extracted = facts.flatMap(({ nodes }) =>
            nodes.map((node) => node.id),
        );
        expect(members).toEqual(expect.arrayContaining(extracted));

        const known = new Set(["project:root", ...members]);
        for (const [id, { nodes, edges }] of Object.entries(graph.layers)) {
            expect(known.has(id), id).toBe(true);

            const ids = new Set(nodes.map((node) => node.id));
            for (const node of nodes) {
                expect(known.has(node.id), node.id).toBe(true);

                if (node.ghost) {
                    expect(graph.layers).toHaveProperty([node.layer ?? ""]);
                }
            }
            for (const { from, to } of edges) {
                expect(ids.has(from) && ids.has(to), `${from} ${to}`).toBe(
                    true,
                );
            }
        }
    });

    it("joins the imports between two folders, with their count", () => {
        const isInside = (file: string, folder: string): boolean =>
            file.startsWith(`src/${folder}/`);
        const count = facts
            .flatMap((file) => file.edges)
            .filter(
                ({ from, to, rel }) =>
                    rel === "imports" &&
                    isInside(from, "bookmarks") &&
                    isInside(to, "common"),
            ).length;

        expect(count).toBeGreaterThan(1);
        expect(layer("dir:src").edges).toContainEqual({
            from: "dir:src/bookmarks",
            to: "dir:src/common",
            rel: "imports",
            count,
        });
        expect(
            layer("dir:src/bookmarks").nodes.find(
                (node) => node.id === "dir:src/common",
            ),
        ).toEqual({
            id: "dir:src/common",
            kind: "folder",
            label: "common",
            group: "common",
            ghost: true,
            layer: "dir:src/common",
        });
    });

    it("shows a call to another file as a ghost, in the file and in the function", () => {
        const service = "src/bookmarks/bookmarks.service.ts";
        const handler = `${CONTROLLER}#BookmarksController.create`;
        expect(layer(CONTROLLER).nodes).toContainEqual({
            id: service,
            kind: "file",
            label: "bookmarks.service.ts",
            group: service,
            ghost: true,
            layer: service,
        });

        const inside = layer(handler);
        expect(inside.nodes.find((node) => node.id === handler)).toMatchObject({
            opener: true,
        });
        expect(inside.edges).toContainEqual({
            from: handler,
            to: `${service}#BookmarksService.create`,
            rel: "calls",
            count: 1,
        });
    });

    it("links each route to its handler in the handler's file", () => {
        const id = "route:POST /bookmarks";
        expect(layer(CONTROLLER).edges).toContainEqual({
            from: id,
            to: `${CONTROLLER}#BookmarksController.create`,
            rel: "handles",
            count: 1,
        });
        expect(graph.layers).not.toHaveProperty([id]);
    });

    it("gives a constant or type with no line no layer", () => {
        const leaves = facts
            .flatMap(({ nodes }) => nodes)
            .filter(({ kind }) => kind === "type");
        expect(leaves.length).toBeGreaterThan(0);

        for (const { id } of leaves) {
            expect(graph.layers).not.toHaveProperty([id]);
        }
    });

    it("gives a called constant a layer of its own, so the page lists its uses", () => {
        const app = createFacts(
            "src/app.ts",
            {
                save: {},
                soon: { kind: "const" },
                a: {},
                idle: { kind: "const" },
            },
            [
                ["src/app.ts#soon", "calls", "src/app.ts#save"],
                ["src/app.ts#a", "calls", "src/app.ts#soon"],
                ["src/use.ts#b", "calls", "src/app.ts#soon"],
            ],
        );
        const other = createFacts("src/use.ts", { b: {} });
        const built = buildGraph({
            config,
            facts: [app, other],
            notes: [],
        });
        const uses = listUses({
            graph: built,
            members: indexMembers(built),
            id: "src/app.ts#soon",
        });

        expect(uses.uses.map(({ id }) => id)).toEqual(["src/app.ts#save"]);
        expect(uses.usedBy.map(({ id }) => id)).toEqual([
            "src/app.ts#a",
            "src/use.ts#b",
        ]);
        expect(built.layers).not.toHaveProperty(["src/app.ts#idle"]);
    });

    it("folds a layer over the limit into a layer of its own", () => {
        const folded = buildGraph({
            config: { ...config, layout: { maxNodesPerLayer: 4 } },
            facts,
            notes: [],
        });

        expect(
            layer("dir:src", folded).nodes.filter((node) => !node.ghost),
        ).toHaveLength(4);
        expect(memberIds("dir:src", folded)).toContain("more:dir:src");

        const all = Object.keys(folded.layers)
            .filter((id) => /^(more:)*dir:src$/.test(id))
            .flatMap((id) => memberIds(id, folded))
            .filter((id) => !id.startsWith("more:"));
        expect(all.sort()).toEqual(memberIds("dir:src"));

        for (const { nodes } of Object.values(folded.layers)) {
            expect(
                nodes.filter((node) => !node.ghost).length,
            ).toBeLessThanOrEqual(4);
        }
    });

    it("keeps every layer within the smallest limit the config allows", () => {
        const folded = buildGraph({
            config: {
                ...config,
                layout: { maxNodesPerLayer: MINIMUM_NODES_PER_LAYER },
            },
            facts,
            notes: [],
        });

        expect(Object.keys(folded.layers).length).toBeGreaterThan(
            Object.keys(graph.layers).length,
        );
        for (const [id, { nodes }] of Object.entries(folded.layers)) {
            expect(
                nodes.filter((node) => !node.ghost).length,
                id,
            ).toBeLessThanOrEqual(MINIMUM_NODES_PER_LAYER);
        }

        const members = Object.keys(folded.layers).flatMap((id) =>
            memberIds(id, folded).filter((node) => !node.startsWith("more:")),
        );
        expect(new Set(members).size).toBe(members.length);
        expect(members.sort()).toEqual(
            Object.keys(graph.layers)
                .flatMap((id) => memberIds(id))
                .sort(),
        );
    });

    it("builds the same graph twice, whatever the order of the facts", () => {
        const again = buildGraph({
            config,
            facts: [...facts].reverse(),
            notes: [],
        });

        expect(toStableJson(again)).toBe(toStableJson(graph));
    });
});

describe("buildGraph", () => {
    const require = { summary: ["file"] };
    const layout = { maxNodesPerLayer: 300 };

    it("opens on the packages, with their notes and colours", () => {
        const notes: NotesFileType[] = [
            {
                kind: "project",
                summary: "Two packages.",
                rules: ["One rule."],
                packages: [{ id: "pkg:a", summary: "The first." }],
                layers: [{ name: "Core", nodes: ["pkg:a"] }],
            },
        ];
        const built = buildGraph({
            config: {
                require,
                layout,
                packages: ["a", "b"].map((name) => ({
                    id: `pkg:${name}`,
                    name,
                    path: name,
                    directory: "",
                    tsconfig: "",
                })),
            },
            facts: [
                createFacts("a/x.ts", {}, [["a/x.ts", "imports", "b/y.ts"]]),
                createFacts("b/y.ts"),
            ],
            notes,
        });

        expect(built.project).toEqual({
            name: "project",
            root: "project:root",
            summary: "Two packages.",
            rules: ["One rule."],
        });
        expect(layer("project:root", built)).toEqual({
            nodes: [
                {
                    id: "pkg:a",
                    kind: "package",
                    label: "a",
                    group: "Core",
                    summary: "The first.",
                },
                { id: "pkg:b", kind: "package", label: "b", group: "b" },
            ],
            edges: [{ from: "pkg:a", to: "pkg:b", rel: "imports", count: 1 }],
        });
        expect(memberIds("pkg:a", built)).toEqual(["a/x.ts"]);
    });

    it("draws no line to a node that has no description", () => {
        const built = buildGraph({
            config: {
                require,
                layout,
                packages: [
                    {
                        id: "pkg:a",
                        name: "a",
                        path: ".",
                        directory: "",
                        tsconfig: "",
                    },
                ],
            },
            facts: [
                createFacts("src/a.ts", { run: {} }, [
                    ["src/a.ts", "imports", "src/missing.ts"],
                    ["src/a.ts#run", "calls", "src/missing.ts#gone"],
                    ["src/a.ts", "imports", "src/b.ts"],
                ]),
                createFacts("src/b.ts"),
            ],
            notes: [],
        });

        expect(Object.keys(built.layers).length).toBeGreaterThan(1);
        for (const [id, { nodes, edges }] of Object.entries(built.layers)) {
            const ids = new Set(nodes.map((node) => node.id));
            for (const { from, to } of edges) {
                expect(
                    ids.has(from) && ids.has(to),
                    `${id}: ${from} ${to}`,
                ).toBe(true);
            }
        }
        expect(layer("dir:src", built).edges).toEqual([
            { from: "src/a.ts", to: "src/b.ts", rel: "imports", count: 1 },
        ]);
        expect(() => layoutGraph(built)).not.toThrow();
    });

    it("gives an empty project its one empty layer", () => {
        const built = buildGraph({
            config: { require, layout, packages: [] },
            facts: [],
            notes: [],
        });

        expect(built.layers).toEqual({
            "project:root": { nodes: [], edges: [] },
        });
    });
});
