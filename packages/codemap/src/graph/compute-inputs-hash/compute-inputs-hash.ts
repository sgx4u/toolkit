import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { formatFactsFile } from "../../facts/write-facts-file/write-facts-file.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { toLf } from "../../utils/line-ending.util.js";
import { shortHash } from "../../utils/short-hash.util.js";

/**
 * Hashes everything the map is built from: the config file, the text of every
 * facts file and every notes file.
 */
export function computeInputsHash(options: {
    configText: string;
    facts: readonly FileFactsType[];
    notesTexts: ReadonlyMap<string, string>;
}): string {
    const { configText, facts, notesTexts } = options;
    const factsTexts = facts.map(
        (fileFacts) => [fileFacts.file, formatFactsFile(fileFacts)] as const,
    );
    return shortHash(
        JSON.stringify([
            toLf(configText),
            sortByPath(factsTexts),
            sortByPath([...notesTexts]),
        ]),
    );
}

/** The files sorted by path, with `\n` line endings. */
function sortByPath(
    texts: ReadonlyArray<readonly [string, string]>,
): Array<readonly [string, string]> {
    return texts
        .map(([path, text]) => [path, toLf(text)] as const)
        .sort(([left], [right]) => compareCodeUnits(left, right));
}
