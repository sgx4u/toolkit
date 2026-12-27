import { describe, expect, it } from "vitest";
import type {
    FileFactsType,
    NodeFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import { shortHash } from "../../utils/short-hash.util.js";
import { suggestRenames } from "./suggest-renames.js";

function declaration(id: string, bodyHash: string): NodeFactType {
    return {
        id,
        kind: "function",
        line: 1,
        exported: true,
        factsHash: "facts0000000",
        bodyHash,
    } as NodeFactType;
}

const facts: FileFactsType[] = [
    {
        file: "src/new.ts",
        fileHash: "file11111111",
        edges: [],
        nodes: [
            { id: "src/new.ts", kind: "file", line: 1 },
            declaration("src/new.ts#renamed", "body11111111"),
            declaration("src/new.ts#emptyA", "body00000000"),
            declaration("src/new.ts#emptyB", "body00000000"),
            declaration("src/new.ts#fresh", "body22222222"),
        ],
    },
];

const notes: NotesFileType[] = [
    {
        kind: "file",
        file: "src/old.ts",
        fileEntry: createNoteEntry({
            summary: "Old.",
            reviewed: { file: "file11111111" },
        }),
        nodes: new Map([
            [
                "src/old.ts#original",
                createNoteEntry({
                    summary: "X.",
                    reviewed: { body: "body11111111" },
                }),
            ],
            [
                "src/old.ts#empty",
                createNoteEntry({
                    summary: "X.",
                    reviewed: { body: "body00000000" },
                }),
            ],
            [
                "src/old.ts#unreviewed",
                createNoteEntry({ summary: "X.", reviewed: {} }),
            ],
        ]),
    },
    { kind: "folder", folder: "lib", summary: "Old.", rules: [] },
];

describe("suggestRenames", () => {
    it("pairs a file and a declaration by hash, only when the hash is unique on both sides", () => {
        expect(
            suggestRenames({
                missing: [
                    { id: "src/new.ts", reason: "no note" },
                    { id: "src/new.ts#emptyA", reason: "no note" },
                    { id: "src/new.ts#emptyB", reason: "no note" },
                    { id: "src/new.ts#fresh", reason: "empty summary" },
                    { id: "src/new.ts#renamed", reason: "no note" },
                    { id: "project:root", reason: "no note" },
                ],
                orphan: [
                    { id: "dir:lib", reason: "node removed" },
                    { id: "src/old.ts", reason: "source file deleted" },
                ],
                facts,
                notes,
            }),
        ).toEqual({
            renames: [
                { from: "src/old.ts", to: "src/new.ts" },
                { from: "src/old.ts#original", to: "src/new.ts#renamed" },
            ],
            missing: [
                { id: "src/new.ts#emptyA", reason: "no note" },
                { id: "src/new.ts#emptyB", reason: "no note" },
                { id: "src/new.ts#fresh", reason: "empty summary" },
                { id: "project:root", reason: "no note" },
            ],
            orphan: [{ id: "dir:lib", reason: "node removed" }],
        });
    });
});

describe("suggestRenames on code that says nothing", () => {
    it("gives no hint for an empty body, or a hash another node of the project has", () => {
        const empty = shortHash("[]");
        const braces = shortHash(JSON.stringify(["{", "}"]));
        const orphan = [
            { id: "src/a.ts#Money", reason: "node removed" as const },
            { id: "src/a.ts#noop", reason: "node removed" as const },
            { id: "src/a.ts#twice", reason: "node removed" as const },
        ];
        const missing = [
            { id: "src/b.ts#UserProfile", reason: "no note" as const },
            { id: "src/b.ts#idle", reason: "no note" as const },
            { id: "src/b.ts#copy", reason: "no note" as const },
        ];

        expect(
            suggestRenames({
                missing,
                orphan,
                facts: [
                    {
                        file: "src/b.ts",
                        fileHash: "file11111111",
                        edges: [],
                        nodes: [
                            declaration("src/b.ts#UserProfile", empty),
                            declaration("src/b.ts#idle", braces),
                            declaration("src/b.ts#copy", "body33333333"),
                            declaration("src/b.ts#original", "body33333333"),
                        ],
                    },
                ],
                notes: [
                    {
                        kind: "file",
                        file: "src/a.ts",
                        fileEntry: undefined,
                        nodes: new Map(
                            [
                                ["src/a.ts#Money", empty],
                                ["src/a.ts#noop", braces],
                                ["src/a.ts#twice", "body33333333"],
                            ].map(([id = "", body = ""]) => [
                                id,
                                createNoteEntry({
                                    summary: "X.",
                                    reviewed: { body },
                                }),
                            ]),
                        ),
                    },
                ],
            }),
        ).toEqual({ renames: [], missing, orphan });
    });
});
