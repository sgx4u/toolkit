import { expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { parseNotesTexts, readNotesTexts } from "./read-notes-directory.js";

it("reads no notes from a folder that is not there", async () => {
    const directory = await createTemporaryDirectory();
    const texts = await readNotesTexts(`${directory}/notes`);

    expect(texts.size).toBe(0);
    expect(parseNotesTexts({ notesDirectory: directory, texts })).toEqual([]);
});
