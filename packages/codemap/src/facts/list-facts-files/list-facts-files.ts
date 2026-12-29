import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { FACTS_GENERATED_BY } from "../../constants/facts.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/**
 * Lists every facts file under the facts folder by its path relative to that
 * folder, with `/`, sorted by code unit.
 */
export async function listFactsFiles(
    factsDirectory: string,
): Promise<string[]> {
    let entries;
    try {
        entries = await readdir(factsDirectory, {
            recursive: true,
            withFileTypes: true,
        });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return [];
        }

        throw error;
    }

    const files: string[] = [];
    for (const entry of entries) {
        const filePath = path.join(entry.parentPath, entry.name);
        if (
            entry.isFile() &&
            entry.name.endsWith(".json") &&
            (await isFactsFile(filePath))
        ) {
            files.push(
                path
                    .relative(factsDirectory, filePath)
                    .split(path.sep)
                    .join("/"),
            );
        }
    }

    return files.sort(compareCodeUnits);
}

/**
 * Whether a file is a facts file codemap wrote: JSON whose `generatedBy` is
 * `@sgx4u/codemap` and whose `file` is a string. `graph.json` has the
 * same `generatedBy` and no `file`.
 */
export async function isFactsFile(filePath: string): Promise<boolean> {
    try {
        const content: unknown = JSON.parse(await readFile(filePath, "utf8"));
        if (typeof content !== "object" || content === null) {
            return false;
        }

        const { generatedBy, file } = content as {
            generatedBy?: unknown;
            file?: unknown;
        };
        return generatedBy === FACTS_GENERATED_BY && typeof file === "string";
    } catch {
        return false;
    }
}
