import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runGit, writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import {
    parseNotesTexts,
    readNotesTexts,
} from "../read-notes-directory/read-notes-directory.js";
import { findEditedEntries } from "./find-edited-entries.js";

async function findEdited(
    directory: string,
): Promise<readonly string[] | undefined> {
    const notesDirectory = path.join(directory, "notes");
    const texts = await readNotesTexts(notesDirectory);
    const edited = await findEditedEntries({
        configDirectory: directory,
        notesDirectory,
        texts,
        notes: parseNotesTexts({ notesDirectory, texts }).filter(
            (notesFile) => notesFile.kind === "file",
        ),
    });
    return edited === undefined ? undefined : [...edited];
}

const noteText =
    'schema: 1\nfile:\n    summary: A.\nnodes:\n    "src/é a.ts#run":\n        summary: Runs.\n        inputs: { b: B., a: A. }\n';

describe("findEditedEntries", () => {
    it("is undefined outside a git repository", async () => {
        const directory = await createTemporaryDirectory();
        await writeFiles(directory, { "notes/src/a.ts.yml": noteText });
        expect(await findEdited(directory)).toBeUndefined();
    });

    it("finds every entry before the first commit, then only the changed ones, in paths with spaces and accents", async () => {
        const directory = await createTemporaryDirectory();
        await writeFiles(directory, { "notes/src/é a.ts.yml": noteText });
        runGit(directory, ["init", "-q"]);
        expect(await findEdited(directory)).toEqual([
            "src/é a.ts",
            "src/é a.ts#run",
        ]);

        runGit(directory, ["add", "-A"]);
        runGit(directory, ["commit", "-q", "-m", "notes"]);
        expect(await findEdited(directory)).toEqual([]);

        const filePath = path.join(directory, "notes", "src", "é a.ts.yml");
        await writeFile(
            filePath,
            noteText.replace("{ b: B., a: A. }", "{ a: A., b: B. }"),
        );

        expect(await findEdited(directory)).toEqual([]);

        await writeFile(filePath, noteText.replace("b: B.", "b: C."));
        expect(await findEdited(directory)).toEqual(["src/é a.ts#run"]);
    });
});
