import { describe, expect, it } from "vitest";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import { readNotesFile } from "./read-notes-file.js";

const fileTarget = { kind: "file", file: "src/a.ts" } as const;

describe("readNotesFile", () => {
    it("reads each note's summary and reviewed hashes as text, leading zeros kept", () => {
        expect(
            readNotesFile({
                text: [
                    "schema: 1",
                    "file:",
                    "    summary: Prices with tax.",
                    "    reviewed: { file: 012345678901 }",
                    "nodes:",
                    '    "src/a.ts#withTax":',
                    "        summary: Adds VAT.",
                    "        inputs:",
                    "            price: The net price.",
                    "        reviewed: { body: 123456789012, facts: abcdefabcdef, extra: x }",
                    '    "src/a.ts#empty":',
                    '    "src/a.ts#stub":',
                    "        summary:",
                ].join("\n"),
                notesFilePath: "/notes/src/a.ts.yml",
                target: fileTarget,
            }),
        ).toEqual({
            kind: "file",
            file: "src/a.ts",
            fileEntry: {
                summary: "Prices with tax.",
                reviewed: { file: "012345678901" },
            },
            nodes: new Map([
                [
                    "src/a.ts#withTax",
                    {
                        summary: "Adds VAT.",
                        reviewed: {
                            body: "123456789012",
                            facts: "abcdefabcdef",
                        },
                    },
                ],
                ["src/a.ts#empty", { summary: "", reviewed: {} }],
                ["src/a.ts#stub", { summary: "", reviewed: {} }],
            ]),
        });
    });

    it("reads a file with no file note and no nodes", () => {
        expect(
            readNotesFile({
                text: "schema: 1\nnodes:\n",
                notesFilePath: "/n.yml",
                target: fileTarget,
            }),
        ).toEqual({
            kind: "file",
            file: "src/a.ts",
            fileEntry: undefined,
            nodes: new Map(),
        });
    });

    it("reads folder and project summaries, other fields left to the agent", () => {
        expect(
            readNotesFile({
                text: "schema: 1\nsummary: Bookmarks feature.\nrules:\n    - One.\n",
                notesFilePath: "/n.yml",
                target: { kind: "folder", folder: "src/bookmarks" },
            }),
        ).toEqual({
            kind: "folder",
            folder: "src/bookmarks",
            summary: "Bookmarks feature.",
        });
        expect(
            readNotesFile({
                text: "schema: 1\nlayers: {}\n",
                notesFilePath: "/n.yml",
                target: { kind: "project" },
            }),
        ).toEqual({ kind: "project", summary: "" });
    });

    it("throws CodemapNotesError naming the file for bad YAML or a bad shape", () => {
        const cases = [
            ["schema: [1", "is not valid YAML"],
            ["schema: 2\n", "is not a notes file"],
            ["schema: 1\nnodes:\n    a: Just text.\n", "is not a notes file"],
            [
                "schema: 1\nnodes:\n    a:\n        reviewed: [x]\n",
                "is not a notes file",
            ],
        ] as const;
        for (const [text, message] of cases) {
            expect(() =>
                readNotesFile({
                    text,
                    notesFilePath: "/notes/src/a.ts.yml",
                    target: fileTarget,
                }),
            ).toThrow(CodemapNotesError);
            expect(() =>
                readNotesFile({
                    text,
                    notesFilePath: "/notes/src/a.ts.yml",
                    target: fileTarget,
                }),
            ).toThrow(`/notes/src/a.ts.yml ${message}`);
        }
        expect(() =>
            readNotesFile({
                text: "- a\n",
                notesFilePath: "/n.yml",
                target: { kind: "project" },
            }),
        ).toThrow("is not a notes file");
    });
});
