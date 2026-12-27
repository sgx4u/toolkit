import { describe, expect, it } from "vitest";
import { formatTree } from "./format-tree.js";

type NodeType = { name: string; children?: NodeType[] };

/** Labels a node with its name. */
const getLabel = (node: NodeType) => node.name;

describe("formatTree", () => {
    it("draws every level with its branches", () => {
        const array: NodeType[] = [
            {
                name: "app",
                children: [
                    {
                        name: "src",
                        children: [{ name: "a.ts" }, { name: "b" }],
                    },
                    { name: "docs", children: [{ name: "c.md" }] },
                ],
            },
            { name: "readme.md" },
        ];
        expect(formatTree({ array, getLabel })).toBe(
            [
                "app",
                "├── src",
                "│   ├── a.ts",
                "│   └── b",
                "└── docs",
                "    └── c.md",
                "readme.md",
            ].join("\n"),
        );
    });

    it("keeps a label of several lines inside its branch", () => {
        const children = [{ name: "a\nb" }, { name: "c\r\nd" }];
        expect(
            formatTree({ array: [{ name: "x\ny", children }], getLabel }),
        ).toBe("x\ny\n├── a\n│   b\n└── c\n    d");
    });

    it("reads children by key or by function", () => {
        const array = [{ id: 1, items: [{ id: 2 }] }];
        const label = (node: { id: number }) => `#${node.id}`;
        expect(
            formatTree({ array, getLabel: label, childrenKey: "items" }),
        ).toBe("#1\n└── #2");
        expect(
            formatTree<{ id: number; items?: { id: number }[] }>({
                array,
                getLabel: label,
                getChildren: (node) => node.items,
            }),
        ).toBe("#1\n└── #2");
    });

    it("draws 10,000 levels without overflowing the stack", () => {
        const root: NodeType = { name: "" };
        let parent = root;
        for (let level = 1; level < 10_000; level += 1) {
            const child: NodeType = { name: "" };
            parent.children = [child];
            parent = child;
        }

        // Each level below the root adds a line break, its indent and a branch.
        expect(formatTree({ array: [root], getLabel })).toHaveLength(
            199_989_999,
        );
    });

    it("gives empty text for an empty forest", () => {
        expect(formatTree({ array: [], getLabel })).toBe("");
    });
});
