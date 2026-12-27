import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { buildUsageGraph } from "../usage-graph/usage-graph.js";
import { listImpact } from "./list-impact.js";

const graph = buildUsageGraph([
    createFacts("a.ts", { base: {} }),
    createFacts("b.ts", { middle: {} }, [
        ["b.ts#middle", "calls", "a.ts#base"],
    ]),
    createFacts("c.ts", { top: {} }, [
        ["c.ts#top", "calls", "b.ts#middle"],
        ["c.ts#top", "calls", "a.ts#base"],
        ["c.ts", "imports", "a.ts"],
    ]),
    createFacts("d.ts", {}, [["d.ts", "imports", "c.ts"]]),
]);

describe("listImpact", () => {
    it("lists each dependent once, at its shortest distance", () => {
        expect(listImpact(graph, ["a.ts#base"])).toEqual([
            {
                id: "b.ts#middle",
                distance: 1,
                rel: "calls",
                through: "a.ts#base",
            },
            { id: "c.ts#top", distance: 1, rel: "calls", through: "a.ts#base" },
        ]);
    });

    it("counts a file with its declarations and follows its importers", () => {
        expect(
            listImpact(graph, ["a.ts"]).map(
                ({ id, distance }) => `${distance} ${id}`,
            ),
        ).toEqual(["1 b.ts#middle", "1 c.ts", "1 c.ts#top", "2 d.ts"]);
    });

    it("leaves every target out and ends on a cycle", () => {
        const loop = buildUsageGraph([
            createFacts("a.ts", { one: {}, two: {} }, [
                ["a.ts#one", "calls", "a.ts#two"],
                ["a.ts#two", "calls", "a.ts#one"],
            ]),
        ]);

        expect(listImpact(loop, ["a.ts#one"]).map(({ id }) => id)).toEqual([
            "a.ts#two",
        ]);
        expect(listImpact(loop, ["a.ts#one", "a.ts#two"])).toEqual([]);
    });

    it("follows a component to the files that load its file with import()", () => {
        const card = createFacts("card.tsx", {
            Card: { kind: "react-component" },
            format: {},
        });
        const page = createFacts("page.ts", {});
        page.edges.push({
            from: "page.ts",
            to: "card.tsx",
            rel: "imports",
            dynamic: true,
        });
        const lazy = buildUsageGraph([
            card,
            page,
            createFacts("other.ts", {}, [["other.ts", "imports", "card.tsx"]]),
        ]);

        expect(listImpact(lazy, ["card.tsx#Card"]).map(({ id }) => id)).toEqual(
            ["page.ts"],
        );
        expect(listImpact(lazy, ["card.tsx#format"])).toEqual([]);
    });
});
