import prettierConfig from "@sgx4u/prettier-config";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import { stampReviewed } from "./stamp-reviewed.js";
import type { StampedHashesType } from "./stamp-reviewed.type.js";

const nodeHashes: StampedHashesType = [
    ["body", "aaaaaaaaaaaa"],
    ["facts", "bbbbbbbbbbbb"],
];

function stamp(
    text: string,
    hashes: Record<string, StampedHashesType> = { a: nodeHashes },
): string {
    return stampReviewed({
        text,
        notesFilePath: "/notes/a.ts.yml",
        hashes: new Map(Object.entries(hashes)),
    });
}

describe("stampReviewed", () => {
    it("refuses an aliased entry as an alias, not as a missing note", () => {
        expect(() =>
            stamp("schema: 1\nfile: &o\n    summary: A.\nnodes:\n    a: *o\n"),
        ).toThrow("/notes/a.ts.yml uses a YAML anchor, alias or merge key");
    });

    it("adds reviewed as the last key and changes nothing else, odd order and comments included", async () => {
        const text = [
            "# Prices.",
            "schema: 1",
            "nodes:",
            "    b:",
            "        rules: []",
            "        summary: Second. # why",
            "",
            "    # About a.",
            "    a:",
            "        outputs:",
            "        summary: >-",
            "            Folded",
            "            text.",
            "    # The end.",
            "file:",
            "    summary: The file.",
            "",
        ].join("\n");
        const stamped = stamp(text, {
            a: nodeHashes,
            b: nodeHashes,
            file: [["file", "cccccccccccc"]],
        });
        const reviewed =
            "reviewed:\n            body: aaaaaaaaaaaa\n            facts: bbbbbbbbbbbb";

        expect(stamped).toBe(
            text
                .replace("# why\n", `# why\n        ${reviewed}\n`)
                .replace("text.\n", `text.\n        ${reviewed}\n`)
                .replace(
                    "The file.\n",
                    "The file.\n    reviewed:\n        file: cccccccccccc\n",
                ),
        );
        expect(
            await format(stamped, { ...prettierConfig, parser: "yaml" }),
        ).toBe(stamped);
        expect(
            stamp(stamped, {
                a: nodeHashes,
                b: nodeHashes,
                file: [["file", "cccccccccccc"]],
            }),
        ).toBe(stamped);
    });

    it("replaces only the hashes of an existing reviewed, in block and flow style", () => {
        expect(
            stamp(
                "schema: 1\nnodes:\n    a:\n        reviewed:\n            facts: old # f\n            body: aaaaaaaaaaaa\n        summary: A.\n",
            ),
        ).toBe(
            "schema: 1\nnodes:\n    a:\n        reviewed:\n            facts: bbbbbbbbbbbb # f\n            body: aaaaaaaaaaaa\n        summary: A.\n",
        );
        expect(
            stamp(
                'schema: 1\nnodes: { a: { summary: A., reviewed: { facts: "1", body: "2" } } }\n',
            ),
        ).toBe(
            "schema: 1\nnodes: { a: { summary: A., reviewed: { facts: bbbbbbbbbbbb, body: aaaaaaaaaaaa } } }\n",
        );
    });

    it.each([
        ["reviewed:", "", "\n        summary: A.\n"],
        ["reviewed: {}", "", "\n        summary: A.\n"],
        ["reviewed: { facts: old }", " # why", "\n        summary: A.\n"],
        ["reviewed:\n            facts: old", "", "\n        summary: A.\n"],
        ["reviewed:", "", "\n"],
    ])(
        "writes a whole reviewed over an empty or partial one: %s",
        (reviewed, comment, rest) => {
            expect(
                stamp(
                    `schema: 1\nnodes:\n    a:\n        ${reviewed}${comment}${rest}`,
                ),
            ).toBe(
                `schema: 1\nnodes:\n    a:\n        reviewed:\n            body: aaaaaaaaaaaa\n            facts: bbbbbbbbbbbb${comment}${rest}`,
            );
        },
    );

    it("adds the hash of the words to a reviewed that has none, as a formatter keeps it", async () => {
        const stamped = stamp(
            "schema: 1\nnodes:\n    a:\n        summary: A.\n        reviewed: { body: aaaaaaaaaaaa, facts: bbbbbbbbbbbb }\n",
            { a: [...nodeHashes, ["text", "cccccccccccc"]] },
        );

        expect(stamped).toBe(
            "schema: 1\nnodes:\n    a:\n        summary: A.\n        reviewed:\n            body: aaaaaaaaaaaa\n            facts: bbbbbbbbbbbb\n            text: cccccccccccc\n",
        );
        expect(
            await format(stamped, { ...prettierConfig, parser: "yaml" }),
        ).toBe(stamped);
    });

    it("adds reviewed inside a flow entry", () => {
        expect(
            stamp(
                "schema: 1\nfile: { summary: A. }\nnodes: { a: { summary: A., rules: [] } }\n",
                {
                    file: [["file", "cccccccccccc"]],
                    a: nodeHashes,
                },
            ),
        ).toBe(
            "schema: 1\nfile: { summary: A., reviewed: { file: cccccccccccc } }\nnodes: { a: { summary: A., rules: [], reviewed: { body: aaaaaaaaaaaa, facts: bbbbbbbbbbbb } } }\n",
        );
    });

    it("quotes a hash that reads as a number, and keeps CRLF and a missing final newline", () => {
        expect(
            stamp("schema: 1\r\nfile:\r\n    summary: A.", {
                file: [["file", "123456789012"]],
            }),
        ).toBe(
            'schema: 1\r\nfile:\r\n    summary: A.\r\n    reviewed:\r\n        file: "123456789012"\r\n',
        );
        expect(
            stamp("schema: 1\nfile:\n    summary: A.\n", {
                file: [["file", "12345678e012"]],
            }),
        ).toContain('"12345678e012"');
    });

    it("throws for an entry that is not there or has no fields", () => {
        expect(() => stamp("schema: 1\nnodes:\n    b: {}\n")).toThrow(
            CodemapNotesError,
        );
        expect(() => stamp("schema: 1\nnodes:\n    a:\n")).toThrow(
            '/notes/a.ts.yml has no note to stamp for "a".',
        );
    });

    it("writes `reviewed` after the blank lines a >+ value ends with", () => {
        const note = "schema: 1\nfile:\n    summary: >+\n        Text.\n\n";

        const result = stampReviewed({
            text: note,
            notesFilePath: "/notes/src/a.ts.yml",
            hashes: new Map([["file", nodeHashes]]),
        });

        expect(result.startsWith(`${note}    reviewed:\n`)).toBe(true);
    });
});

describe("stampReviewed after a kept block with no final newline", () => {
    it("starts reviewed on a new line", () => {
        const text = "schema: 1\nfile:\n    summary: |+\n        Line.";
        const result = stampReviewed({
            text,
            notesFilePath: "/notes/src/a.ts.yml",
            hashes: new Map([["file", [["body", "abc123"]]]]),
        });
        expect(result).toBe(`${text}\n    reviewed:\n        body: abc123\n`);
    });
});

describe("stampReviewed on a file it cannot stamp safely", () => {
    it("throws rather than drop a key under reviewed that is no hash", () => {
        expect(() =>
            stamp(
                "schema: 1\nnodes:\n    a:\n        reviewed:\n            by: Sam\n",
            ),
        ).toThrow("cannot be stamped without changing its notes");
    });
});
