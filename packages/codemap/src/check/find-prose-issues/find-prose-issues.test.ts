import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import {
    parseNotesTexts,
    readNotesTexts,
} from "../../notes/read-notes-directory/read-notes-directory.js";
import { findProseIssues } from "./find-prose-issues.js";

const prose = {
    maxSentenceLength: 140,
    forbid: ["`", "=>", ";", "{", "}", "if ("],
};

describe("findProseIssues", () => {
    it("names the note and field for every kind of notes file, and skips empty fields", () => {
        expect(
            findProseIssues({
                notes: [
                    {
                        kind: "project",
                        summary: "A. B.",
                        rules: [],
                        packages: [
                            { id: "pkg:web", summary: "Uses {}" },
                            { id: "pkg:api", summary: "" },
                        ],
                        layers: [],
                    },
                    {
                        kind: "folder",
                        folder: "src",
                        summary: "",
                        rules: ["Fine.", "a => b"],
                    },
                    {
                        kind: "file",
                        file: "src/a.ts",
                        fileEntry: createNoteEntry({ outputs: "`x`" }),
                        nodes: new Map([
                            [
                                "src/a.ts#run",
                                createNoteEntry({ inputs: { text: "if (a" } }),
                            ],
                        ]),
                    },
                ],
                prose,
            }),
        ).toEqual([
            {
                id: "project:root",
                field: "summary",
                reason: "2 sentences, only one allowed",
            },
            { id: "pkg:web", field: "summary", reason: 'contains "{"' },
            { id: "pkg:web", field: "summary", reason: 'contains "}"' },
            { id: "dir:src", field: "rules[1]", reason: 'contains "=>"' },
            { id: "src/a.ts", field: "outputs", reason: 'contains "`"' },
            {
                id: "src/a.ts#run",
                field: "inputs.text",
                reason: 'contains "if ("',
            },
        ]);
    });

    it("accepts every note of the docs template's Shelf example", async () => {
        const notesDirectory = fileURLToPath(
            new URL("../../../test/fixtures/template-notes/", import.meta.url),
        );
        const notes = parseNotesTexts({
            notesDirectory,
            texts: await readNotesTexts(notesDirectory),
        });

        expect(notes.length).toBe(8);
        expect(findProseIssues({ notes, prose })).toEqual([]);
    });
});
