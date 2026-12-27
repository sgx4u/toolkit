import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { updateNotes } from "./update-notes.js";

it("writes the project stub once", async () => {
    const notesDirectory = await createTemporaryDirectory();
    const options = { notesDirectory, facts: [], requiredKinds: [] };

    expect(await updateNotes(options)).toMatchObject({ written: 1, kept: 0 });
    expect(await updateNotes(options)).toMatchObject({ written: 0, kept: 1 });
});

// Only a file system that ignores case can hold one file under two spellings.
it.skipIf(!existsSync(process.execPath.toUpperCase()))(
    "never writes over a notes file spelled in another case",
    async () => {
        const notesDirectory = await createTemporaryDirectory();
        const notesFile = path.join(notesDirectory, "src", "Button.ts.yml");
        await mkdir(path.dirname(notesFile), { recursive: true });
        const text = "schema: 1\nfile:\n    summary: Draws a button.\n";
        await writeFile(notesFile, text);

        await expect(
            updateNotes({
                notesDirectory,
                facts: [createFacts("src/button.ts")],
                requiredKinds: ["file"],
            }),
        ).rejects.toThrow(
            "Will not write src/button.ts.yml: the file is already there as src/Button.ts.yml.",
        );
        expect(await readFile(notesFile, "utf8")).toBe(text);
    },
);

it("asks no notes for folders above a package, which are not on the map", async () => {
    const notesDirectory = await createTemporaryDirectory();
    const { report } = await updateNotes({
        notesDirectory,
        facts: [createFacts("packages/api/src/a.ts")],
        requiredKinds: ["folder"],
        packagePaths: ["packages/api"],
    });

    expect(report.missing.map(({ id }) => id)).toEqual([
        "dir:packages/api/src",
        "project:root",
    ]);
    expect(existsSync(path.join(notesDirectory, "_folders/packages.yml"))).toBe(
        false,
    );
});
