import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import { expectNoSourceCode } from "../../../test/source-code.js";
import type {
    GraphNodeType,
    GraphType,
} from "../../graph/build-graph/build-graph.type.js";
import { indexMembers } from "../index-members/index-members.js";
import type { MemberType } from "../index-members/index-members.type.js";
import { listUses } from "../list-uses/list-uses.js";
import { createDetails } from "./create-details.js";
import type { DetailsType } from "./create-details.type.js";

const controller = "src/bookmarks/bookmarks.controller.ts";

let graph: GraphType;
let members: Map<string, MemberType>;

beforeAll(async () => {
    graph = await buildShelfGraph();
    members = indexMembers(graph);
});

/** The details of a Shelf node, with fields of a note written over it. */
function describeNode(
    id: string,
    note: Partial<GraphNodeType> = {},
): DetailsType {
    const member = members.get(id);
    if (member === undefined) {
        throw new Error(`no node ${id}`);
    }
    return createDetails(
        { ...member.node, ...note },
        listUses({ graph, members, id }),
    );
}

describe("createDetails", () => {
    it("says why a +N more node is marked", () => {
        const details = createDetails(
            {
                id: "more:x",
                kind: "more",
                label: "+2 more",
                group: "more",
                attention: "missing",
            },
            { uses: [], usedBy: [] },
        );

        expect(details.notice).toEqual([
            "A node folded in here needs attention.",
        ]);
    });

    it("lists a controller route with its inputs, return type, rules and services", () => {
        const details = describeNode(`${controller}#BookmarksController.list`, {
            summary: "Lists the bookmarks of an account.",
            inputs: { account: "Who is signed in.", query: "The filters." },
            outputs: "One page of bookmarks.",
            rules: ["Newest first.", "Only your own."],
        });

        expect(details).toMatchObject({
            title: "BookmarksController.list",
            kind: "route handler",
            location: `${controller}:36`,
            summary: "Lists the bookmarks of an account.",
            address: "GET /bookmarks",
            fields: {
                heading: "Inputs",
                items: [
                    {
                        name: "account",
                        type: "Account",
                        text: "Who is signed in.",
                    },
                    {
                        name: "query",
                        type: "ListBookmarksQueryDto",
                        text: "The filters.",
                    },
                ],
            },
            output: {
                type: "Promise<Page<Bookmark>>",
                text: "One page of bookmarks.",
            },
            rules: ["Newest first.", "Only your own."],
        });
        expect(details.uses.map(({ label }) => label)).toContain(
            "BookmarksService.list",
        );
    });

    it("lists a component's props with their types and which are optional", () => {
        const { heading, items } = describeNode(
            "src/components/tag-list.tsx#SearchBox",
        ).fields;
        expect(heading).toBe("Props");
        expect(items.length).toBeGreaterThan(0);
        expect(items.every(({ type }) => type !== undefined)).toBe(true);
        expect(items.some(({ optional }) => optional === true)).toBe(true);
    });

    it("says why a note needs attention", () => {
        const stale = describeNode("src/search/search.ts#toWords", {
            attention: "stale",
            stale: [
                { hash: "facts", reviewed: "a", current: "b" },
                { hash: "body", reviewed: "a", current: "b" },
            ],
        });

        expect(stale.notice).toEqual([
            "The signature changed since this note was reviewed.",
            "The body changed since this note was reviewed.",
        ]);
        expect(
            describeNode("src/search/search.ts#matchesWords").notice,
        ).toEqual(["This has no note yet."]);
        expect(describeNode("src/search/search.ts#toWords").notice).toEqual([]);
    });

    it("keeps an input only the note names, and shows places and routes by their path", () => {
        expect(
            describeNode("src/search/search.ts#toWords", {
                inputs: { locale: "The language." },
            }).fields.items,
        ).toEqual([
            { name: "query", type: "string" },
            { name: "locale", text: "The language." },
        ]);
        expect(describeNode("dir:src/search").location).toBe("src/search");
        expect(describeNode("src/search/search.ts").location).toBe(
            "src/search/search.ts",
        );

        const route = describeNode("route:GET /bookmarks");
        expect(route).not.toHaveProperty("address");
        expect(route).not.toHaveProperty("location");
        expect(
            describeNode("src/app/bookmarks/[id]/page.tsx#default").address,
        ).toBe("/bookmarks/[id]");
    });

    it("shows no source code for any node of the Shelf map", () => {
        const files = [...members.values()].flatMap(({ node }) =>
            node.kind === "file" ? [node.id] : [],
        );
        expectNoSourceCode(
            [...members.keys()].map((id) => describeNode(id)),
            fileURLToPath(
                new URL("../../../test/fixtures/shelf/", import.meta.url),
            ),
            files,
        );
    });
});
