import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
    FACTS_GENERATED_BY,
    FACTS_SCHEMA_VERSION,
} from "../../constants/facts.constants.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import { toFactsFilePath } from "../to-facts-file-path/to-facts-file-path.js";

/** Whether `writeFactsFile` changed the file on disk. */
export type FactsWriteResultType = "written" | "kept";

/**
 * Writes one source file's facts to `<factsDirectory>/<file>.json`, unless
 * the file already holds exactly those bytes.
 *
 * The text is `formatFactsFile`'s: sorted keys, tab indented, a final
 * newline, and no timestamp or absolute path, so the same facts give the
 * same bytes on every run and every machine.
 *
 * @param options - The absolute facts folder (`out.facts`) and the facts to write.
 * @returns `written` when the file was created or changed, `kept` when it was already identical.
 * @throws {Error} When the source path would land outside the facts folder.
 */
export async function writeFactsFile(options: {
    factsDirectory: string;
    facts: FileFactsType;
}): Promise<FactsWriteResultType> {
    const { factsDirectory, facts } = options;
    const factsFilePath = toFactsFilePath({ factsDirectory, file: facts.file });
    const text = formatFactsFile(facts);
    if ((await readExistingText(factsFilePath)) === text) {
        return "kept";
    }
    await mkdir(path.dirname(factsFilePath), { recursive: true });
    await writeFile(factsFilePath, text, "utf8");
    return "written";
}

/**
 * The exact text of a facts file: `schema`, `generatedBy` and the file's
 * facts, `unresolvedCalls` only when above zero, with keys sorted at
 * every depth, tab indented, ending in one newline.
 *
 * @param facts - One source file's facts.
 * @returns The file text.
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

async function readExistingText(filePath: string): Promise<string | undefined> {
    try {
        return await readFile(filePath, "utf8");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return undefined;
        }
        throw error;
    }
}
