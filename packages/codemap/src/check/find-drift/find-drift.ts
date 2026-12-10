import { readFile } from "node:fs/promises";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { listFactsFiles } from "../../facts/list-facts-files/list-facts-files.js";
import { toFactsFilePath } from "../../facts/to-facts-file-path/to-facts-file-path.js";
import { formatFactsFile } from "../../facts/write-facts-file/write-facts-file.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** Why the committed facts differ from the code. */
export type DriftReasonType =
    "facts file missing" | "facts file differs" | "no source file";

/**
 * Compares freshly extracted facts with the facts files on disk, byte for
 * byte, without writing anything.
 *
 * A source file whose facts file is absent is `facts file missing`, one
 * whose facts file holds other bytes is `facts file differs`, and a facts
 * file whose source file is gone is `no source file`. Each is fixed by
 * running `codemap update`.
 *
 * @param options - The absolute facts folder (`out.facts`) and every source file's facts.
 * @returns One entry per drifted file, by source path, sorted.
 */
export async function findDrift(options: {
    factsDirectory: string;
    facts: readonly FileFactsType[];
}): Promise<Array<{ id: string; reason: DriftReasonType }>> {
    const { factsDirectory, facts } = options;
    const drift: Array<{ id: string; reason: DriftReasonType }> = [];
    for (const fileFacts of facts) {
        const text = await readText(
            toFactsFilePath({ factsDirectory, file: fileFacts.file }),
        );
        if (text === undefined) {
            drift.push({ id: fileFacts.file, reason: "facts file missing" });
        } else if (text !== formatFactsFile(fileFacts)) {
            drift.push({ id: fileFacts.file, reason: "facts file differs" });
        }
    }
    const files = new Set(facts.map((fileFacts) => `${fileFacts.file}.json`));
    for (const relativePath of await listFactsFiles(factsDirectory)) {
        if (!files.has(relativePath)) {
            drift.push({
                id: relativePath.slice(0, -".json".length),
                reason: "no source file",
            });
        }
    }
    return drift.sort((left, right) => compareCodeUnits(left.id, right.id));
}

async function readText(filePath: string): Promise<string | undefined> {
    try {
        return await readFile(filePath, "utf8");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return undefined;
        }
        throw error;
    }
}
