import path from "node:path";
import { isPlainRelativePath } from "../../utils/plain-relative-path.util.js";

/**
 * Where the facts file of a source file goes: `<factsDirectory>/<file>.json`.
 * @throws {Error} When `file` is not a plain repository-relative path.
 */
export function toFactsFilePath(options: {
    factsDirectory: string;
    file: string;
}): string {
    const { factsDirectory, file } = options;
    if (!isPlainRelativePath(file)) {
        throw new Error(
            `Refusing to write facts for "${file}": it is not a repository-relative path.`,
        );
    }

    return path.join(factsDirectory, ...file.split("/")) + ".json";
}
