import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { listImportedPackages } from "../../../test/list-imported-packages.js";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import type {
    GraphNodeType,
    GraphType,
} from "../../graph/build-graph/build-graph.type.js";
import { indexMembers } from "../index-members/index-members.js";
import { createNavigation } from "./create-navigation.js";
import type { NavigationType } from "./create-navigation.type.js";

const controller = "src/bookmarks/bookmarks.controller.ts";

let graph: GraphType;
let navigation: NavigationType;

beforeAll(async () => {
    graph = await buildShelfGraph();
    navigation = createNavigation(graph, indexMembers(graph));
});

function findNode(layer: string, id: string): GraphNodeType {
    const node = graph.layers[layer]?.nodes.find((entry) => entry.id === id);
    if (node === undefined) {
        throw new Error(`no node ${id} in ${layer}`);
    }
    return node;
}

function readCrumbs(hash: string): string[] {
    const view = navigation.readAddress(hash);
    return view.kind === "layer" ? view.crumbs.map(({ label }) => label) : [];
}

describe("createNavigation", () => {
    it("reaches a function from the project in four steps, and lists every step", () => {
        const steps = [
            "dir:src",
            "dir:src/bookmarks",
            controller,
            `${controller}#BookmarksController.show`,
        ];
        let layer = graph.project.root;
        let hash = "";
        for (const id of steps) {
            hash = navigation.goInside(findNode(layer, id), layer) ?? "";
            expect(navigation.readAddress(hash)).toMatchObject({ id });

            layer = id;
        }

        expect(readCrumbs(hash)).toEqual([
            "shelf",
            "src",
            "bookmarks",
            "bookmarks.controller.ts",
            "BookmarksController.show",
        ]);
    });

    it("shows the project for an empty address, and opens a pasted one directly", () => {
        expect(navigation.readAddress("")).toEqual({
            kind: "layer",
            id: "project:root",
            crumbs: [{ id: "project:root", label: "shelf" }],
        });
        expect(readCrumbs("#dir:src/search")).toEqual([
            "shelf",
            "src",
            "search",
        ]);
    });

    it("opens the layer behind a ghost and remembers where it was clicked", () => {
        const ghost = findNode("dir:src/bookmarks", "dir:src/search");
        expect(ghost.ghost).toBe(true);

        const hash = navigation.goInside(ghost, "dir:src/bookmarks") ?? "";
        expect(hash).toBe("#dir:src/search&from=dir:src/bookmarks");
        expect(navigation.readAddress(hash)).toMatchObject({
            id: "dir:src/search",
            origin: { id: "dir:src/bookmarks", label: "bookmarks" },
        });
        expect(
            navigation.readAddress("#dir:src/search&from=dir:gone"),
        ).not.toHaveProperty("origin");
    });

    it("offers nothing inside a leaf, a lone function or the node that opened the layer", () => {
        const search = "src/search/search.ts";
        expect(
            navigation.goInside(
                findNode(search, `${search}#SearchMode`),
                search,
            ),
        ).toBeUndefined();

        const tagList = "src/components/tag-list.tsx";
        expect(
            navigation.goInside(
                findNode(tagList, `${tagList}#SearchBox`),
                tagList,
            ),
        ).toBeUndefined();

        const show = `${controller}#BookmarksController.show`;
        expect(navigation.goInside(findNode(show, show), show)).toBeUndefined();
    });

    it("tells an address the map does not have", () => {
        for (const id of ["dir:gone", "toString"]) {
            expect(navigation.readAddress(`#${id}`)).toEqual({
                kind: "unknown",
                id,
            });
        }
    });

    it("needs neither a page nor Cytoscape", async () => {
        expect(
            await listImportedPackages(
                fileURLToPath(new URL("create-navigation.ts", import.meta.url)),
            ),
        ).toEqual([]);
        expect(typeof document).toBe("undefined");
    });
});
