import { describe, expect, it } from "vitest";
import type {
    FileFactsType,
    NodeFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type {
    NoteEntryType,
    NotesFileType,
} from "../read-notes-file/read-notes-file.type.js";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import { classifyNotes } from "./classify-notes.js";

function declaration(id: string, kind: string, exported = true): NodeFactType {
    return {
        id,
        kind,
        line: 2,
        exported,
        factsHash: "facts0000000",
        bodyHash: "body00000000",
    } as NodeFactType;
}

function fileFacts(file: string, nodes: NodeFactType[]): FileFactsType {
    return {
        file,
        fileHash: "file00000000",
        edges: [],
        nodes: [{ id: file, kind: "file", line: 1 }, ...nodes],
    };
}

function entry(
    summary: string,
    reviewed: NoteEntryType["reviewed"] = {},
): NoteEntryType {
    return createNoteEntry({ summary, reviewed });
}

const facts = [
    fileFacts("src/a/a.ts", [
        declaration("src/a/a.ts#Good", "class"),
        declaration("src/a/a.ts#Good.run", "method"),
        declaration("src/a/a.ts#helper", "function", false),
        declaration("src/a/a.ts#Shape", "type", false),
    ]),
    fileFacts("src/b.ts", [declaration("src/b.ts#route", "nest-route", false)]),
];

const project: NotesFileType = {
    kind: "project",
    summary: "The app.",
    rules: [],
    packages: [],
    layers: [],
};

describe("classifyNotes", () => {
    it("lists required nodes with no note or an empty summary as missing, the project always", () => {
        expect(
            classifyNotes({
                facts,
                notes: [
                    {
                        kind: "file",
                        file: "src/a/a.ts",
                        fileEntry: entry("  "),
                        nodes: new Map([
                            ["src/a/a.ts#Good", entry("Does good.")],
                        ]),
                    },
                ],
                requiredKinds: ["exported", "nest-route", "file"],
            }),
        ).toEqual({
            missing: [
                { id: "project:root", reason: "no note" },
                { id: "src/a/a.ts", reason: "empty summary" },
                { id: "src/a/a.ts#Good.run", reason: "no note" },
                { id: "src/b.ts", reason: "no note" },
                { id: "src/b.ts#route", reason: "no note" },
            ],
            stale: [],
            orphan: [],
        });
    });

    it("follows the kinds the config requires, folders and internal functions included", () => {
        expect(
            classifyNotes({
                facts,
                notes: [
                    project,
                    {
                        kind: "folder",
                        folder: "src",
                        summary: "Code.",
                        rules: [],
                    },
                ],
                requiredKinds: ["folder", "internal-function"],
            }).missing,
        ).toEqual([
            { id: "dir:src/a", reason: "no note" },
            { id: "src/a/a.ts#helper", reason: "no note" },
        ]);
        expect(
            classifyNotes({
                facts,
                notes: [
                    {
                        kind: "project",
                        summary: "",
                        rules: [],
                        packages: [],
                        layers: [],
                    },
                ],
                requiredKinds: [],
            }).missing,
        ).toEqual([{ id: "project:root", reason: "empty summary" }]);
    });

    it("lists a note as stale for each reviewed hash that differs, and never one without reviewed", () => {
        expect(
            classifyNotes({
                facts,
                notes: [
                    project,
                    {
                        kind: "file",
                        file: "src/a/a.ts",
                        fileEntry: entry("A.", { file: "old000000000" }),
                        nodes: new Map([
                            [
                                "src/a/a.ts#Good",
                                entry("Good.", {
                                    facts: "old000000000",
                                    body: "old000000000",
                                }),
                            ],
                            [
                                "src/a/a.ts#Good.run",
                                entry("Runs.", {
                                    facts: "facts0000000",
                                    body: "body00000000",
                                }),
                            ],
                            ["src/a/a.ts#helper", entry("Helps.")],
                            [
                                "src/a/a.ts#Shape",
                                entry("", { body: "old000000000" }),
                            ],
                        ]),
                    },
                ],
                requiredKinds: [],
            }).stale,
        ).toEqual([
            { id: "src/a/a.ts", reason: "file changed" },
            { id: "src/a/a.ts#Good", reason: "body changed" },
            { id: "src/a/a.ts#Good", reason: "facts changed" },
            { id: "src/a/a.ts#Shape", reason: "body changed" },
        ]);
    });

    it("lists notes of a deleted file, a removed node and a removed folder as orphans", () => {
        expect(
            classifyNotes({
                facts,
                notes: [
                    project,
                    {
                        kind: "file",
                        file: "src/gone.ts",
                        fileEntry: entry("Gone."),
                        nodes: new Map([["src/gone.ts#x", entry("X.")]]),
                    },
                    {
                        kind: "file",
                        file: "src/b.ts",
                        fileEntry: undefined,
                        nodes: new Map([
                            ["src/b.ts#route", entry("Route.")],
                            ["src/b.ts#old", entry("Old.")],
                        ]),
                    },
                    {
                        kind: "folder",
                        folder: "src/a",
                        summary: "A.",
                        rules: [],
                    },
                    {
                        kind: "folder",
                        folder: "lib",
                        summary: "Old.",
                        rules: [],
                    },
                ],
                requiredKinds: [],
            }),
        ).toEqual({
            missing: [],
            stale: [],
            orphan: [
                { id: "dir:lib", reason: "node removed" },
                { id: "src/b.ts#old", reason: "node removed" },
                { id: "src/gone.ts", reason: "source file deleted" },
            ],
        });
    });
});
