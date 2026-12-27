import { describe, expect, it } from "vitest";
import { readPosition, walkForest } from "./walk.util.js";

type Node = { id: number; children?: Node[] };

const forest: Node[] = [
    { id: 1, children: [{ id: 2, children: [{ id: 3 }] }, { id: 4 }] },
    { id: 5 },
];

describe("walkForest", () => {
    it("lists entries in pre-order with their positions", () => {
        const entries = walkForest(forest, (node) => node.children);

        expect(entries.map((entry) => entry.node.id)).toEqual([1, 2, 3, 4, 5]);
        expect(readPosition(entries[3]!)).toEqual({
            depth: 1,
            parent: forest[0],
            index: 1,
        });
        expect(entries[3]).toMatchObject({ parentEntry: 0, siblingCount: 2 });
    });

    it("skips descendants and stops when asked", () => {
        const skipped = walkForest(
            forest,
            (node) => node.children,
            (entry) => (entry.node.id === 2 ? "skip" : undefined),
        );
        const stopped = walkForest(
            forest,
            (node) => node.children,
            (entry) => (entry.node.id === 2 ? "stop" : undefined),
        );

        expect(skipped.map((entry) => entry.node.id)).toEqual([1, 2, 4, 5]);
        expect(stopped.map((entry) => entry.node.id)).toEqual([1, 2]);
    });
});
