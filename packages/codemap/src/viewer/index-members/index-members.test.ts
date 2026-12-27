import { expect, it } from "vitest";
import { buildShelfGraph } from "../../../test/shelf-graph.js";
import { indexMembers } from "./index-members.js";

it("finds each node where it has its note, not where it is a ghost or an opener", async () => {
    const graph = await buildShelfGraph();
    const members = indexMembers(graph);
    const search = "src/search/search.ts";
    expect(members.get(`${search}#toWords`)).toMatchObject({
        layer: search,
        node: { summary: "Splits a query into lowercase words." },
    });
    expect(members.get("dir:src/search")?.layer).toBe("dir:src");

    for (const { node } of members.values()) {
        expect(node.ghost ?? node.opener).toBeUndefined();
    }
});
