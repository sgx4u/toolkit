import { expect, it } from "vitest";
import { createNoteEntry } from "../../../test/create-note-entry.js";
import { indexNotes } from "./index-notes.js";

it("finds the note of a file, declaration, folder, package and the project by its id", () => {
    const byId = indexNotes([
        {
            kind: "file",
            file: "src/a.ts",
            fileEntry: createNoteEntry({ summary: "A file." }),
            nodes: new Map([
                ["src/a.ts#a", createNoteEntry({ summary: "A function." })],
            ]),
        },
        {
            kind: "file",
            file: "src/b.ts",
            fileEntry: undefined,
            nodes: new Map(),
        },
        { kind: "folder", folder: "src", summary: "A folder.", rules: [] },
        {
            kind: "project",
            summary: "A project.",
            rules: [],
            packages: [{ id: "pkg:a", summary: "A package." }],
            layers: [],
        },
    ]);

    expect(
        Object.fromEntries([...byId].map(([id, { summary }]) => [id, summary])),
    ).toEqual({
        "src/a.ts": "A file.",
        "src/a.ts#a": "A function.",
        "dir:src": "A folder.",
        "project:root": "A project.",
        "pkg:a": "A package.",
    });
});
