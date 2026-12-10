import path from "node:path";
import type { Project, SourceFile } from "ts-morph";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** One file the map covers. */
export type SourceFileEntryType = {
    /** The repository-relative path with `/`, which is also the file's node id. */
    path: string;

    /** The file in the package's ts-morph project. */
    sourceFile: SourceFile;

    /** The repository-relative path of the package folder the file was listed for, `.` for the root. Next.js routes are read from it. */
    packagePath?: string;
};

/**
 * Lists the source files one package contributes to the map, sorted by repository path.
 *
 * A file is listed when it matches an `include` glob and no `exclude` glob
 * (both relative to the package folder), is not a `.d.ts` file, and lies
 * inside the repository root. Matched files are added to `project`. The
 * order compares paths by UTF-16 code unit, so it is the same on every
 * operating system and locale.
 *
 * @param options - The loaded config, the package, and its project from `createProject`.
 * @returns The listed files, sorted by `path`, without duplicates.
 */
export function listSourceFiles(options: {
    config: CodemapConfigType;
    sourcePackage: ResolvedPackageType;
    project: Project;
}): SourceFileEntryType[] {
    const { config, sourcePackage, project } = options;
    const base = sourcePackage.directory.split(path.sep).join("/");
    const patterns = [
        ...config.include.map((glob) => path.posix.join(base, glob)),
        ...config.exclude.map((glob) => `!${path.posix.join(base, glob)}`),
    ];
    const entries = new Map<string, SourceFile>();
    for (const sourceFile of project.addSourceFilesAtPaths(patterns)) {
        if (sourceFile.isDeclarationFile()) {
            continue;
        }
        const repoPath = toRepoPath({
            root: config.root,
            filePath: sourceFile.getFilePath(),
        });
        if (repoPath !== undefined) {
            entries.set(repoPath, sourceFile);
        }
    }
    const packagePath = toRepoPath({
        root: config.root,
        filePath: sourcePackage.directory,
    });
    return [...entries.keys()].sort(compareCodeUnits).map((repoPath) => {
        const entry: SourceFileEntryType = {
            path: repoPath,
            sourceFile: entries.get(repoPath) as SourceFile,
        };
        if (packagePath !== undefined) {
            entry.packagePath = packagePath;
        }
        return entry;
    });
}
