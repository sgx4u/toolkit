import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { findImportCycles } from "./find-import-cycles.js";

/** Facts of files that import the named files. */
function files(
    imports: Readonly<Record<string, readonly string[]>>,
    flags: { typeOnly?: true; dynamic?: true } = {},
): FileFactsType[] {
    return Object.entries(imports).map(([file, targets]) => ({
        ...createFacts(file),
        edges: targets.map((to) => ({
            from: file,
            to,
            rel: "imports" as const,
            ...flags,
        })),
    }));
}

describe("findImportCycles", () => {
    it("reports each group of files once, with the way round its first file", () => {
        expect(
            findImportCycles(
                files({
                    "b.ts": ["a.ts"],
                    "a.ts": ["b.ts", "leaf.ts"],
                    "leaf.ts": [],
                    "y.ts": ["z.ts"],
                    "z.ts": ["x.ts"],
                    "x.ts": ["y.ts", "a.ts"],
                }),
            ),
        ).toEqual([
            { id: "a.ts", reason: "import cycle: a.ts -> b.ts -> a.ts" },
            {
                id: "x.ts",
                reason: "import cycle: x.ts -> y.ts -> z.ts -> x.ts",
            },
        ]);
    });

    it("says how large a group is when the way round is shorter", () => {
        expect(
            findImportCycles(
                files({
                    "a.ts": ["b.ts"],
                    "b.ts": ["a.ts", "c.ts"],
                    "c.ts": ["b.ts"],
                }),
            ),
        ).toEqual([
            {
                id: "a.ts",
                reason: "import cycle: a.ts -> b.ts -> a.ts (3 files import each other)",
            },
        ]);
    });

    it("leaves out type-only and dynamic imports, and calls", () => {
        const loop = { "a.ts": ["b.ts"], "b.ts": ["a.ts"] };
        expect(findImportCycles(files(loop, { typeOnly: true }))).toEqual([]);
        expect(findImportCycles(files(loop, { dynamic: true }))).toEqual([]);
        expect(findImportCycles([])).toEqual([]);
    });

    it("handles a long ring without overflowing the stack", () => {
        const ring = Object.fromEntries(
            Array.from({ length: 20_000 }, (_, index) => [
                `f${index}.ts`,
                [`f${(index + 1) % 20_000}.ts`],
            ]),
        );
        expect(findImportCycles(files(ring))).toHaveLength(1);
    });
});
