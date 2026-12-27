import { describe, expect, it } from "vitest";
import { copyForest, foldForest } from "./fold.util.js";
import { walkForest } from "./walk.util.js";

type Node = { id: number; children?: Node[] };

const forest: Node[] = [{ id: 1, children: [{ id: 2 }, { id: 3 }] }, { id: 4 }];

describe("foldForest", () => {
    it("combines children before their parent, in sibling order", () => {
        const result = foldForest<Node, string>(
            walkForest(forest, (node) => node.children),
            (entry, children) => `${entry.node.id}(${children.join(",")})`,
        );

        expect(result).toEqual(["1(2(),3())", "4()"]);
    });

    it("leaves out a node whose result is undefined", () => {
        const result = foldForest<Node, number>(
            walkForest(forest, (node) => node.children),
            (entry) => (entry.node.id === 1 ? undefined : entry.node.id),
        );

        expect(result).toEqual([4]);
    });

    it("copies every node with its own children array", () => {
        const copy = copyForest(forest, (node) => node.children, "children");

        expect(copy[0]).not.toBe(forest[0]);
        expect(copy[1]).toEqual({ id: 4, children: [] });
    });
});
