import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { buildTree } from "../build-tree/build-tree.js";
import { deriveRoutes } from "../derive-routes/derive-routes.js";
import { describeNodes } from "./describe-nodes.js";
import type { NodeDescriptionType } from "./describe-nodes.type.js";

function describeAll(
    notes: NotesFileType[],
    packages = [{ id: "pkg:shop", name: "shop", path: "." }],
): Map<string, NodeDescriptionType> {
    const facts = [
        createFacts("src/cart.ts", {
            add: {
                params: [{ name: "item", type: "Item" }],
                returns: "void",
                decorators: ["@Post()"],
                http: { method: "POST", path: "/cart" },
            },
            LIMIT: { kind: "const", type: "number" },
        }),
    ];
    const routes = deriveRoutes(facts, []);
    return describeNodes({
        tree: buildTree({ facts, packages, routes }),
        facts,
        notes,
        report: classifyNotes({
            facts,
            notes,
            requiredKinds: ["function", "file", "folder"],
        }),
        packages,
        routes,
    });
}

describe("describeNodes", () => {
    it("joins the facts a page shows with the note's text", () => {
        const nodes = describeAll([
            {
                kind: "file",
                file: "src/cart.ts",
                fileEntry: createNoteEntry({
                    summary: "The cart.",
                    reviewed: { file: "f00000000000" },
                }),
                nodes: new Map([
                    [
                        "src/cart.ts#add",
                        createNoteEntry({
                            summary: "Adds an item.",
                            inputs: { item: "What to add." },
                            outputs: "Nothing.",
                            rules: ["An item counts once."],
                            reviewed: {
                                facts: "a00000000000",
                                body: "000000000000",
                            },
                        }),
                    ],
                ]),
            },
            { kind: "folder", folder: "src", summary: "Code.", rules: [] },
            {
                kind: "project",
                summary: "A shop.",
                rules: ["Pay first."],
                packages: [],
                layers: [],
            },
        ]);

        expect(nodes.get("src/cart.ts#add")).toEqual({
            id: "src/cart.ts#add",
            kind: "function",
            label: "add",
            line: 1,
            params: [{ name: "item", type: "Item" }],
            returns: "void",
            http: { method: "POST", path: "/cart" },
            summary: "Adds an item.",
            inputs: { item: "What to add." },
            outputs: "Nothing.",
            rules: ["An item counts once."],
            attention: "stale",
            stale: [
                {
                    hash: "body",
                    reviewed: "000000000000",
                    current: "b00000000000",
                },
            ],
        });
        expect(nodes.get("src/cart.ts")).toEqual({
            id: "src/cart.ts",
            kind: "file",
            label: "cart.ts",
            summary: "The cart.",
        });
        expect(nodes.get("dir:src")).toEqual({
            id: "dir:src",
            kind: "folder",
            label: "src",
            summary: "Code.",
        });
        expect(nodes.get("project:root")).toEqual({
            id: "project:root",
            kind: "project",
            label: "shop",
            summary: "A shop.",
            rules: ["Pay first."],
        });
        expect(nodes.get("route:POST /cart")).toEqual({
            id: "route:POST /cart",
            kind: "route",
            label: "POST /cart",
            http: { method: "POST", path: "/cart" },
        });
    });

    it("marks an absent or empty note as missing, only where one is required", () => {
        const nodes = describeAll([
            {
                kind: "file",
                file: "src/cart.ts",
                fileEntry: undefined,
                nodes: new Map([
                    [
                        "src/cart.ts#add",
                        createNoteEntry({ reviewed: { body: "0" } }),
                    ],
                ]),
            },
        ]);
        const attention = (id: string): string | undefined =>
            nodes.get(id)?.attention;

        expect(attention("src/cart.ts#add")).toBe("missing");
        expect(attention("src/cart.ts")).toBe("missing");
        expect(attention("dir:src")).toBe("missing");
        expect(attention("src/cart.ts#LIMIT")).toBeUndefined();
    });

    it("describes the packages when there are several", () => {
        const nodes = describeAll(
            [
                {
                    kind: "project",
                    summary: "",
                    rules: [],
                    packages: [{ id: "pkg:shop", summary: "The shop." }],
                    layers: [],
                },
            ],
            [
                { id: "pkg:shop", name: "shop", path: "." },
                { id: "pkg:docs", name: "docs", path: "docs" },
            ],
        );

        expect(nodes.get("pkg:shop")).toEqual({
            id: "pkg:shop",
            kind: "package",
            label: "shop",
            summary: "The shop.",
        });
        expect(nodes.has("pkg:docs")).toBe(false);
        expect(nodes.get("project:root")).toMatchObject({
            label: "project",
            attention: "missing",
        });
    });
});
