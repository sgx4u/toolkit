import type { SourceFile } from "ts-morph";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";

/**
 * The repository path of a source file when the map covers it, so an edge
 * may point at it; otherwise `undefined`.
 *
 * A file is off the map when it is outside the root, inside `node_modules`,
 * a `.d.ts` file, or, when `sourcePaths` is given, not one of the listed
 * source files (such as a file the config excludes).
 *
 * @param options - The absolute root, the source file, and optionally every source path the map lists.
 * @returns The repository path with `/`, or `undefined`.
 */
export function toMappedFilePath(options: {
    root: string;
    sourceFile: SourceFile;
    sourcePaths?: ReadonlySet<string> | undefined;
}): string | undefined {
    const { root, sourceFile, sourcePaths } = options;
    if (sourceFile.isDeclarationFile()) {
        return undefined;
    }
    const filePath = toRepoPath({ root, filePath: sourceFile.getFilePath() });
    if (
        filePath === undefined ||
        filePath.split("/").includes("node_modules") ||
        (sourcePaths !== undefined && !sourcePaths.has(filePath))
    ) {
        return undefined;
    }
    return filePath;
}
