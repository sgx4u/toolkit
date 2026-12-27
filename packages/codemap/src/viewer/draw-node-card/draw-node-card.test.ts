import { describe, expect, it } from "vitest";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import { drawNodeCard } from "./draw-node-card.js";

const base: GraphNodeType = {
    id: "a.ts#run",
    kind: "function",
    label: "run",
    group: "a.ts",
};

/** The texts of a card, top to bottom. */
function readTexts(node: Partial<GraphNodeType>): string[] {
    const svg = decodeURIComponent(drawNodeCard({ ...base, ...node }));
    return [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/gu)].map(
        ([, text = ""]) => text,
    );
}

describe("drawNodeCard", () => {
    it("shows the name, the kind, the signature and the first line of the summary", () => {
        expect(
            readTexts({
                summary: "Runs the job.\nMore about it.",
                params: [{ name: "job", type: "Job" }],
                returns: "void",
            }),
        ).toEqual(["run", "function", "1 param → void", "Runs the job."]);
    });

    it("counts a component's props, and shows a constant's type", () => {
        expect(
            readTexts({
                kind: "react-component",
                props: [
                    { name: "a", type: "string" },
                    { name: "b", type: "string" },
                ],
                returns: "Element",
            }),
        ).toEqual(["run", "component", "2 props"]);
        expect(readTexts({ kind: "const", type: "number" })).toEqual([
            "run",
            "constant",
            "number",
        ]);
        expect(readTexts({ kind: "folder" })).toEqual(["run", "folder"]);
    });

    it("cuts a text that is too long and keeps markup as text", () => {
        const [label = "", , signature] = readTexts({
            label: "BookmarksController.listEveryBookmark",
            returns: "Promise<Page<Bookmark & { tags: string[] }>>",
        });
        expect(label).toMatch(/^BookmarksController.*…$/u);
        expect(signature).toMatch(/^→ Promise&lt;Page.*…$/u);
    });

    it("draws a hatched frame only when the note needs attention", () => {
        expect(drawNodeCard({ ...base, attention: "stale" })).toContain(
            "hatch",
        );
        expect(drawNodeCard(base)).not.toContain("hatch");
    });

    it("draws a card for a text with a lone surrogate or a control character", () => {
        const card = drawNodeCard({
            ...base,
            label: "a\uD83Db\u0000c\u000Bd\u001Fe\tf",
            summary: "x\uDE00y\u0008\uFFFEz\uFFFF",
        });

        const svg = decodeURIComponent(card);
        expect(svg).toContain("a\uFFFDbcde\tf");
        expect(svg).toContain("x\uFFFDyz");
        // The card has to be an XML document.
        expect(svg).not.toMatch(
            // eslint-disable-next-line no-control-regex
            /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/u,
        );
    });

    it("never cuts a character in two", () => {
        const [label = ""] = readTexts({ label: "😀".repeat(60) });
        expect(label).toMatch(/^(😀)+…$/u);
    });
});
