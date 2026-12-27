import { describe, expect, it } from "vitest";
import { aggregateTree } from "./aggregate-tree.js";

type Folder = { name: string; size?: number; children?: Folder[] };

/** Adds the sizes of a folder and everything under it. */
function sizes(array: Folder[]) {
    return aggregateTree<Folder, number>({
        array,
        aggregator: ({ node, childResults }) =>
            childResults.reduce((total, size) => total + size, node.size ?? 0),
    });
}

describe("aggregateTree", () => {
    const forest: Folder[] = [
        {
            name: "root",
            children: [
                { name: "a", size: 2 },
                { name: "b", children: [{ name: "c", size: 3 }] },
            ],
        },
        { name: "other", size: 1 },
    ];

    it("totals from the leaves up and keeps the shape", () => {
        const result = sizes(forest);

        expect(result.map((entry) => entry.value)).toEqual([5, 1]);
        expect(result[0]?.node).toBe(forest[0]);
        expect(result[0]?.children.map((entry) => entry.value)).toEqual([2, 3]);
        expect(result[1]?.children).toEqual([]);
    });

    it("gives the aggregator the position and child values in order", () => {
        const result = aggregateTree<Folder, string>({
            array: forest,
            aggregator: ({ node, childResults, depth, parent, index }) =>
                `${node.name}@${depth}.${index}<${parent?.name ?? ""}[${childResults.join(";")}]`,
        });

        expect(result[0]?.value).toBe(
            "root@0.0<[a@1.0<root[];b@1.1<root[c@2.0<b[]]]",
        );
    });

    it("gives [] for an empty forest", () => {
        expect(sizes([])).toEqual([]);
    });

    it("handles 100,000 levels", () => {
        let root: Folder = { name: "0", size: 1 };
        const array = [root];
        for (let depth = 1; depth < 100_000; depth += 1) {
            const child: Folder = { name: "x", size: 1 };
            root.children = [child];
            root = child;
        }

        expect(sizes(array)[0]?.value).toBe(100_000);
    });
});
