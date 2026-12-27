import { describe, expect, it } from "vitest";
import { createNoteEntry } from "../../test/create-note-entry.js";
import { toNoteText } from "./note-text.util.js";

describe("toNoteText", () => {
    it("ignores the order of the inputs and the reviewed hashes, not the words", () => {
        const entry = createNoteEntry({ inputs: { a: "A.", b: "B." } });

        expect(
            toNoteText({
                ...entry,
                inputs: { b: "B.", a: "A." },
                reviewed: { body: "aaaaaaaaaaaa" },
            }),
        ).toBe(toNoteText(entry));
        expect(toNoteText({ ...entry, outputs: "A number." })).not.toBe(
            toNoteText(entry),
        );
    });
});
