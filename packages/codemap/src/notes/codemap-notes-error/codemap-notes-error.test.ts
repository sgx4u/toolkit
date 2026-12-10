import { describe, expect, it } from "vitest";
import { CodemapNotesError } from "./codemap-notes-error.js";

describe("CodemapNotesError", () => {
    it("carries its message and the notes file path", () => {
        const error = new CodemapNotesError("bad notes", "/notes/a.yml");
        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("CodemapNotesError");
        expect(error.message).toBe("bad notes");
        expect(error.notesFilePath).toBe("/notes/a.yml");
    });
});
