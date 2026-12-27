import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/**
 * Every folder that holds a source file, directly or below, as a repository
 * path with `/`, sorted. With package paths, a file's package folder and the
 * folders above it are left out, since the map has no node for them.
 */
export function listFolders(
    files: Iterable<string>,
    packagePaths: readonly string[] = [],
): string[] {
    const folders = new Set<string>();
    for (const file of files) {
        const segments = file.split("/").slice(0, -1);
        const depth = Math.max(
            0,
            ...packagePaths
                .filter((path) => file.startsWith(`${path}/`))
                .map((path) => path.split("/").length),
        );
        for (let index = depth + 1; index <= segments.length; index += 1) {
            folders.add(segments.slice(0, index).join("/"));
        }
    }

    return [...folders].sort(compareCodeUnits);
}
