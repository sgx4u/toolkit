import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import {
    buildOutlineTree,
    describeOutline,
    findFolder,
} from "./build-outline.js";
import type {
    OutlineEntryType,
    OutlineNodeType,
    OutlineViewType,
} from "./build-outline.type.js";

const tree = buildOutlineTree({
    facts: [
        createFacts("packages/a/src/cart.ts", {
            Cart: { kind: "class" },
            "Cart.add": { kind: "method", line: 2 },
            helper: { line: 9, exported: false },
        }),
        createFacts("packages/a/nested/src/b.ts", { b: {} }),
        createFacts("outside.ts", { lost: {} }),
    ],
    packages: [
        { id: "pkg:a", path: "packages/a" },
        { id: "pkg:nested", path: "packages/a/nested" },
        { id: "pkg:empty", path: "packages/empty" },
    ],
});

function describeNode(
    target: OutlineNodeType,
    view: Partial<OutlineViewType> = {},
): OutlineEntryType {
    return describeOutline(target, {
        depth: undefined,
        isNamedFile: false,
        notes: [],
        report: { missing: [], stale: [], orphan: [] },
        isShort: false,
        ...view,
    });
}

const ids = (entry: OutlineEntryType): string[] =>
    entry.entries.map(({ id }) => id);

describe("buildOutlineTree", () => {
    it("puts each file under its deepest package", () => {
        expect(tree.project.children.map(({ id }) => id)).toEqual([
            "pkg:a",
            "pkg:nested",
        ]);
        expect([...tree.files.keys()]).not.toContain("outside.ts");
    });
});

describe("findFolder", () => {
    it("gives a folder with the packages under it", () => {
        expect(
            findFolder(tree, "packages/a")?.children.map(({ id }) => id),
        ).toEqual(["pkg:nested"]);
        expect(findFolder(tree, "packages/a/src")?.id).toBe(
            "dir:packages/a/src",
        );
        expect(findFolder(tree, "unknown")).toBeUndefined();
    });
});

describe("describeOutline", () => {
    it("shows only the packages and folders of the project by default", () => {
        const project = describeNode(tree.project);
        expect(ids(project)).toEqual(["pkg:a", "pkg:nested"]);
        expect(project.entries[0]!.entries[0]).toMatchObject({
            id: "dir:packages/a/src",
            entries: [],
            hidden: 1,
        });
    });

    it("counts what the depth hides", () => {
        const pkg = describeNode(tree.packages.get("pkg:a")!, { depth: 2 });
        const file = pkg.entries[0]!.entries[0]!;
        expect(file).toMatchObject({
            id: "packages/a/src/cart.ts",
            entries: [],
            hidden: 1,
            notExported: 1,
        });
    });

    it("shows a file's members, and private ones when it is named", () => {
        const node = tree.files.get("packages/a/src/cart.ts")!;
        const file = describeNode(node);
        expect(ids(file)).toEqual(["packages/a/src/cart.ts#Cart"]);
        expect(ids(file.entries[0]!)).toEqual([
            "packages/a/src/cart.ts#Cart.add",
        ]);
        expect(file.notExported).toBe(1);

        const named = describeNode(node, { isNamedFile: true });
        expect(ids(named)).toHaveLength(2);
        expect(named.notExported).toBe(0);
    });

    it("adds the summary on one line and why a note needs attention", () => {
        const project = describeNode(tree.project, {
            notes: [
                {
                    kind: "project",
                    summary: "One\n  two",
                    rules: [],
                    packages: [],
                    layers: [],
                },
            ],
            report: {
                missing: [{ id: "pkg:a", reason: "no note" }],
                stale: [],
                orphan: [],
            },
        });
        expect(project.summary).toBe("One two");
        expect(project.entries[0]!.attention).toEqual(["no note"]);
    });
});
