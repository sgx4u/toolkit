import { describe, expect, it } from "vitest";
import type {
    FileFactsType,
    NodeFactType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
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
        fileEntry: { summary: "Old.", reviewed: { file: "file11111111" } },
        nodes: new Map([
            [
                "src/old.ts#original",
                { summary: "X.", reviewed: { body: "body11111111" } },
            ],
            [
                "src/old.ts#empty",
                { summary: "X.", reviewed: { body: "body00000000" } },
            ],
            ["src/old.ts#unreviewed", { summary: "X.", reviewed: {} }],
        ]),
    },
    { kind: "folder", folder: "lib", summary: "Old." },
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
                    { id: "src/old.ts#empty", reason: "node removed" },
                    { id: "src/old.ts#original", reason: "node removed" },
                    { id: "src/old.ts#unreviewed", reason: "node removed" },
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
            orphan: [
                { id: "dir:lib", reason: "node removed" },
                { id: "src/old.ts#empty", reason: "node removed" },
                { id: "src/old.ts#unreviewed", reason: "node removed" },
            ],
        });
    });
});
