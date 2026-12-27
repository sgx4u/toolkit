import { describe, expect, it } from "vitest";
import { placeNode } from "./place.util.js";
import { walkForest } from "./walk.util.js";

type Node = { id: number; children?: Node[] };

const entries = walkForest<Node>(
    [{ id: 1, children: [{ id: 2 }] }],
    (node) => node.children,
);

describe("placeNode", () => {
    it("adds a node under an entry and removes another", () => {
        const result = placeNode<Node>({
            entries,
            childrenKey: "children",
            node: { id: 3 },
            targetEntry: 0,
            removedEntry: 1,
        });

        expect(result).toEqual([{ id: 1, children: [{ id: 3 }] }]);
    });

    it("clamps a negative index to the first place", () => {
        const result = placeNode<Node>({
            entries,
            childrenKey: "children",
            node: { id: 3 },
            targetEntry: -1,
            removedEntry: -1,
            index: -5,
        });

        expect(result.map((node) => node.id)).toEqual([3, 1]);
    });
});
