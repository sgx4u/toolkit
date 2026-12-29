import type { FactsWriteResultType } from "./write-facts-file.type.js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
    FACTS_GENERATED_BY,
    FACTS_SCHEMA_VERSION,
} from "../../constants/facts.constants.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { readTextIfExists } from "../../utils/file-system.util.js";
import { toLf } from "../../utils/line-ending.util.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import { toFactsFilePath } from "../to-facts-file-path/to-facts-file-path.js";

/**
 * Writes one source file's facts to `<factsDirectory>/<file>.json`, unless the
 * file already holds exactly that text.
 * @throws {Error} When the source path would land outside the facts folder.
 */
export async function writeFactsFile(options: {
    factsDirectory: string;
    facts: FileFactsType;
}): Promise<FactsWriteResultType> {
    const { factsDirectory, facts } = options;
    const factsFilePath = toFactsFilePath({ factsDirectory, file: facts.file });
    const text = formatFactsFile(facts);
    const existing = await readTextIfExists(factsFilePath);
    if (existing !== undefined && toLf(existing) === text) {
        return "kept";
    }

    await mkdir(path.dirname(factsFilePath), { recursive: true });
    await writeFile(factsFilePath, text, "utf8");

    return "written";
}

/**
 * The exact text of a facts file: `schema`, `generatedBy` and the file's facts,
 * `unresolvedCalls` only when above zero, with keys sorted at every depth, tab
 * indented, ending in one newline.
 */
export function formatFactsFile(facts: FileFactsType): string {
    const content = {
        schema: FACTS_SCHEMA_VERSION,
        generatedBy: FACTS_GENERATED_BY,
        file: facts.file,
        fileHash: facts.fileHash,
        nodes: facts.nodes,
        edges: facts.edges,
        unresolvedCalls: facts.unresolvedCalls,
    };

    return `${toStableJson(content, "\t")}\n`;
}
