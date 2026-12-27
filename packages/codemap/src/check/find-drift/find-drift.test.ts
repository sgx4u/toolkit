import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { formatFactsFile } from "../../facts/write-facts-file/write-facts-file.js";
import { findDrift } from "./find-drift.js";

const facts: FileFactsType = {
    file: "src/a.ts",
    fileHash: "0123456789ab",
    nodes: [{ id: "src/a.ts", kind: "file", line: 1 }],
    edges: [],
};

async function writeFacts(directory: string, text: string): Promise<void> {
    const filePath = path.join(directory, "src", "a.ts.json");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, text, "utf8");
}

describe("findDrift", () => {
    it("reports a missing, a differing and a leftover facts file", async () => {
        const factsDirectory = await createTemporaryDirectory();
        expect(await findDrift({ factsDirectory, facts: [facts] })).toEqual([
            { id: "src/a.ts", reason: "facts file missing" },
        ]);

        await writeFacts(factsDirectory, "{}\n");
        expect(await findDrift({ factsDirectory, facts: [facts] })).toEqual([
            { id: "src/a.ts", reason: "facts file differs" },
        ]);
        await writeFacts(factsDirectory, formatFactsFile(facts));
        expect(await findDrift({ factsDirectory, facts: [] })).toEqual([
            { id: "src/a.ts", reason: "no source file" },
        ]);
    });

    it("does not count CRLF line endings as drift", async () => {
        const factsDirectory = await createTemporaryDirectory();
        await writeFacts(
            factsDirectory,
            formatFactsFile(facts).replaceAll("\n", "\r\n"),
        );
        expect(await findDrift({ factsDirectory, facts: [facts] })).toEqual([]);
    });
});
