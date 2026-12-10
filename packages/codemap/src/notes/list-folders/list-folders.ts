import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/**
 * Every folder that holds a source file, directly or below, as a
 * repository path with `/`, sorted. The repository root is the project,
 * not a folder, so it is left out.
 *
 * @param files - Source file repository paths.
 * @returns The folders, sorted by code unit, without duplicates.
 * @example
 * listFolders(["src/a/b.ts", "src/c.ts"]); // ["src", "src/a"]
 */
export function listFolders(files: Iterable<string>): string[] {
    const folders = new Set<string>();
    for (const file of files) {
        const segments = file.split("/").slice(0, -1);
        for (let index = 1; index <= segments.length; index += 1) {
            folders.add(segments.slice(0, index).join("/"));
        }
    }
    return [...folders].sort(compareCodeUnits);
}
