import type { DriftReasonType } from "./find-drift.type.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { listFactsFiles } from "../../facts/list-facts-files/list-facts-files.js";
import { toFactsFilePath } from "../../facts/to-facts-file-path/to-facts-file-path.js";
import { formatFactsFile } from "../../facts/write-facts-file/write-facts-file.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { readTextIfExists } from "../../utils/file-system.util.js";
import { toLf } from "../../utils/line-ending.util.js";

/**
 * Compares freshly extracted facts with the facts files on disk, as text with
 * CRLF line endings read as LF, without writing anything.
 */
export async function findDrift(options: {
    factsDirectory: string;
    facts: readonly FileFactsType[];
}): Promise<Array<{ id: string; reason: DriftReasonType }>> {
    const { factsDirectory, facts } = options;
    const drift: Array<{ id: string; reason: DriftReasonType }> = [];

    for (const fileFacts of facts) {
        const text = await readTextIfExists(
            toFactsFilePath({ factsDirectory, file: fileFacts.file }),
        );
        if (text === undefined) {
            drift.push({ id: fileFacts.file, reason: "facts file missing" });
        } else if (toLf(text) !== formatFactsFile(fileFacts)) {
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
