import type { SourceFile } from "ts-morph";
import { isInNodeModules } from "../../utils/is-in-node-modules.util.js";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";

/**
 * The repository path of a source file when the map covers it, so an edge may
 * point at it; otherwise `undefined`.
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
        isInNodeModules(filePath) ||
        (sourcePaths !== undefined && !sourcePaths.has(filePath))
    ) {
        return undefined;
    }

    return filePath;
}
