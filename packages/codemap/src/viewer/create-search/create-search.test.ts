import { describe, expect, it } from "vitest";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import { indexMembers } from "../index-members/index-members.js";
import { createSearch } from "./create-search.js";

function createNode(
    label: string,
    note: Partial<GraphNodeType> = {},
): GraphNodeType {
    return {
        id: `src/${label}.ts#${label}`,
        kind: "function",
        label,
        group: "src",
        ...note,
    };
}

describe("createSearch", () => {
    it("finds a word that is only in one rule", async () => {
        const members = indexMembers(await buildShelfGraph());
        const search = createSearch(
            [...members.values()].map(({ node }) => node),
        );
        expect(search("dropped")).toEqual([
            {
                id: "src/search/search.ts#toWords",
                kind: "function",
                label: "toWords",
            },
        ]);
    });

    it("ranks a name above a path, a summary and a rule", () => {
        const search = createSearch([
            createNode("a", { rules: ["Saves the tag."] }),
            createNode("b", { summary: "Writes a tag." }),
            createNode("c", { id: "src/tag/c.ts#c" }),
            createNode("hashtag"),
            createNode("tagList"),
            createNode("tag"),
        ]);

        expect(search("TAG").map(({ label }) => label)).toEqual([
            "tag",
            "tagList",
            "hashtag",
            "c",
            "b",
            "a",
        ]);
    });

    it("needs every word, wherever each one is", () => {
        const search = createSearch([
            createNode("save", { summary: "Writes a bookmark." }),
            createNode("load", { summary: "Reads a bookmark." }),
            createNode("more", { kind: "more" }),
        ]);

        expect(search("bookmark save").map(({ label }) => label)).toEqual([
            "save",
        ]);
        expect(search("bookmark nothing")).toEqual([]);
        expect(search("  ")).toEqual([]);
        expect(search("more")).toEqual([]);
    });

    it("answers in under 100 ms over 5,000 nodes", () => {
        const search = createSearch(
            Array.from({ length: 5000 }, (_, index) =>
                createNode(`function${index}`, {
                    summary: `Does the work of step ${index} for one account.`,
                    rules: ["Only the owner may do it.", `Rule ${index}.`],
                }),
            ),
        );
        const durations = Array.from({ length: 5 }, () => {
            const start = performance.now();
            expect(search("account rule")).toHaveLength(5000);
            return performance.now() - start;
        });

        // The fastest run: another process can hold up a single one.
        expect(Math.min(...durations)).toBeLessThan(100);
    });
});
