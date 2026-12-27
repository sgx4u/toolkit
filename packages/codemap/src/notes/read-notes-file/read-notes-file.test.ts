import { describe, expect, it } from "vitest";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import { readNotesFile } from "./read-notes-file.js";

const fileTarget = { kind: "file", file: "src/a.ts" } as const;

describe("readNotesFile", () => {
    it.each([["~"], ["null"], ["Null"], ["NULL"]])(
        "reads a plain %s as an empty value, and a quoted one as text",
        (word) => {
            const read = (written: string): ReturnType<typeof readNotesFile> =>
                readNotesFile({
                    text: [
                        "schema: 1",
                        "file:",
                        `    summary: ${written}`,
                        `    outputs: ${written}`,
                        "    inputs:",
                        `        price: ${written}`,
                        "    rules:",
                        `        - ${written}`,
                        "",
                    ].join("\n"),
                    notesFilePath: "/notes/src/a.ts.yml",
                    target: fileTarget,
                });
            expect(read(word)).toMatchObject({
                fileEntry: {
                    summary: "",
                    outputs: "",
                    inputs: { price: "" },
                    rules: [""],
                },
            });
            expect(read(`"${word}"`)).toMatchObject({
                fileEntry: {
                    summary: word,
                    outputs: word,
                    inputs: { price: word },
                    rules: [word],
                },
            });
        },
    );

    it("reads a plain null summary of a folder and the project as empty", () => {
        for (const target of [
            { kind: "folder", folder: "src" },
            { kind: "project" },
        ] as const) {
            expect(
                readNotesFile({
                    text: "schema: 1\nsummary: ~\npackages:\n    - id: pkg:a\n      summary: null\n",
                    notesFilePath: "/notes/_x.yml",
                    target,
                }),
            ).toMatchObject({ summary: "" });
        }
    });

    it.each(["", " ~", " null"])(
        'reads "reviewed:%s" as no hashes',
        (value) => {
            const file = readNotesFile({
                text: `schema: 1\nfile:\n    reviewed:${value}\n`,
                notesFilePath: "/notes/src/a.ts.yml",
                target: fileTarget,
            });
            expect(file).toMatchObject({ fileEntry: { reviewed: {} } });
        },
    );

    it("refuses an empty file, and one with an anchor, an alias or a merge key, naming the file", () => {
        const read = (text: string): void => {
            readNotesFile({
                text,
                notesFilePath: "/notes/src/a.ts.yml",
                target: fileTarget,
            });
        };
        expect(() => read("")).toThrow(CodemapNotesError);
        expect(() => read("")).toThrow("/notes/src/a.ts.yml is empty");
        for (const text of [
            "schema: 1\nfile: &o\n    summary: A.\nnodes:\n    x: *o\n",
            "schema: 1\nfile:\n    summary: &s A.\n",
            "schema: 1\nfile:\n    <<: {summary: A.}\n",
        ]) {
            expect(() => read(text)).toThrow(CodemapNotesError);
            expect(() => read(text)).toThrow(
                "/notes/src/a.ts.yml uses a YAML anchor, alias or merge key",
            );
        }
    });

    it("reads each note's fields and reviewed hashes as text, leading zeros kept", () => {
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
                    "        outputs: The gross price.",
                    "        rules:",
                    "            - The rate is 20.",
                    "        reviewed: { body: 123456789012, facts: abcdefabcdef, extra: x }",
                    '    "src/a.ts#empty":',
                    '    "src/a.ts#stub":',
                    "        summary:",
                    "        inputs: {}",
                    "        outputs:",
                    "        rules: []",
                    '    "src/a.ts#blank":',
                    "        inputs:",
                    "        rules:",
                ].join("\n"),
                notesFilePath: "/notes/src/a.ts.yml",
                target: fileTarget,
            }),
        ).toEqual({
            kind: "file",
            file: "src/a.ts",
            fileEntry: createNoteEntry({
                summary: "Prices with tax.",
                reviewed: { file: "012345678901" },
            }),
            nodes: new Map([
                [
                    "src/a.ts#withTax",
                    {
                        summary: "Adds VAT.",
                        inputs: { price: "The net price." },
                        outputs: "The gross price.",
                        rules: ["The rate is 20."],
                        reviewed: {
                            body: "123456789012",
                            facts: "abcdefabcdef",
                        },
                    },
                ],
                ["src/a.ts#empty", createNoteEntry()],
                ["src/a.ts#stub", createNoteEntry()],
                ["src/a.ts#blank", createNoteEntry()],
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

    it("reads folder and project notes, unknown fields left to the agent", () => {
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
            rules: ["One."],
        });
        expect(
            readNotesFile({
                text: "schema: 1\npackages:\n    - id: pkg:shelf\n      summary: The API.\n    - id: pkg:web\nlayers:\n    - { id: data, name: Data layer, nodes: [dir:src/data] }\n    - id: other\nowner: Team A\n",
                notesFilePath: "/n.yml",
                target: { kind: "project" },
            }),
        ).toEqual({
            kind: "project",
            summary: "",
            rules: [],
            packages: [
                { id: "pkg:shelf", summary: "The API." },
                { id: "pkg:web", summary: "" },
            ],
            layers: [
                { name: "Data layer", nodes: ["dir:src/data"] },
                { name: "other", nodes: [] },
            ],
        });
    });

    it("throws CodemapNotesError naming the file for bad YAML or a bad shape", () => {
        const cases = [
            ["schema: [1", "is not valid YAML"],
            ["schema: 2\n", "is not a notes file"],
            ["schema: 1\nnodes:\n    a: Just text.\n", "is not a notes file"],
            [
                "schema: 1\nfile:\n    rules: Just text.\n",
                "is not a notes file",
            ],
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

    it("names the field that is wrong, also inside a field that may be empty", () => {
        const read = (text: string): unknown =>
            readNotesFile({
                text,
                notesFilePath: "/n.yml",
                target: { kind: "project" },
            });

        expect(() => read("schema: 1\nlayers:\n    - name: Extract\n")).toThrow(
            "expected string, received undefined\n  → at layers[0].id",
        );
        expect(() => read("schema: 1\nrules: Just text.\n")).toThrow(
            "expected array, received string\n  → at rules",
        );
    });
});
