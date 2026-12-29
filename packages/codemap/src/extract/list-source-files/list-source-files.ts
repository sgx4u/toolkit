import { readdirSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { createGlobMatcher, splitGlob } from "@sgx4u/code";
import type { Project, SourceFile } from "ts-morph";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { isInNodeModules } from "../../utils/is-in-node-modules.util.js";
import type { SourceFileEntryType } from "./list-source-files.type.js";

/** Lists the source files one package contributes to the map, sorted by repository path. */
export function listSourceFiles(options: {
    config: CodemapConfigType;
    sourcePackage: ResolvedPackageType;
    project: Project;
}): SourceFileEntryType[] {
    const { config, sourcePackage, project } = options;

    const entries = new Map<string, SourceFile>();
    for (const filePath of findFilePaths(config, sourcePackage.directory)) {
        const sourceFile = project.addSourceFileAtPath(filePath);
        if (sourceFile.isDeclarationFile()) {
            continue;
        }

        const repoPath = toRepoPath({
            root: config.root,
            filePath: sourceFile.getFilePath(),
        });
        if (repoPath !== undefined && !isInNodeModules(repoPath)) {
            entries.set(repoPath, sourceFile);
        }
    }

    // Without it TypeScript reads a JavaScript file but resolves none of its
    // names, whatever the tsconfig is for.
    if (!project.compilerOptions.get().allowJs) {
        const hasJavaScript = [...entries.keys()].some((name) =>
            /\.[cm]?jsx?$/.test(name),
        );
        if (hasJavaScript) project.compilerOptions.set({ allowJs: true });
    }

    return [...entries]
        .sort(([left], [right]) => compareCodeUnits(left, right))
        .map(([repoPath, sourceFile]) => ({
            path: repoPath,
            sourceFile,
            packagePath: sourcePackage.path,
        }));
}

/**
 * The files the config's globs match, from the package folder. ts-morph can
 * match globs only from the folder the command runs in, where the same config
 * would give other files.
 */
function findFilePaths(config: CodemapConfigType, directory: string): string[] {
    const include = config.include.map((glob) => path.posix.normalize(glob));
    const isIncluded = createNameMatcher(include);
    const isExcluded = createNameMatcher(
        config.exclude.map((glob) => path.posix.normalize(glob)),
    );
    const folders = new Set(
        include.map((glob) => {
            const { base, glob: rest } = splitGlob(glob);

            return rest === undefined ? path.posix.dirname(base) : base;
        }),
    );

    return [...folders].flatMap((folder) =>
        listFiles(path.join(directory, folder))
            .map((file) => path.posix.join(folder, file))
            .filter((file) => isIncluded(file) && !isExcluded(file))
            .map((file) => path.join(directory, file)),
    );
}

/**
 * Tests a path against globs. Brackets also match as plain text, because the
 * folder of a Next.js route is named `[id]`.
 */
function createNameMatcher(
    globs: readonly string[],
): (file: string) => boolean {
    return createGlobMatcher([
        ...globs,
        // A bracket that is escaped already stays as it is.
        ...globs.map((glob) =>
            glob.replaceAll(/\\.|[[\]]/gsu, (part) =>
                part.startsWith("\\") ? part : `\\${part}`,
            ),
        ),
    ]);
}

/**
 * Every file below a folder, with `/`, but those of `node_modules` and `.git`.
 * A linked folder is entered, unless it leads back to a folder it is in.
 */
function listFiles(
    directory: string,
    parents: readonly string[] = [],
): string[] {
    if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
        return [];
    }

    const realPath = realpathSync(directory);
    if (parents.includes(realPath)) {
        return [];
    }

    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const { name } = entry;
        if (entry.isFile()) {
            return [name];
        }
        if (name === "node_modules" || name === ".git") {
            return [];
        }

        const child = path.join(directory, name);
        if (statSync(child, { throwIfNoEntry: false })?.isFile()) {
            return [name];
        }

        return listFiles(child, [...parents, realPath]).map(
            (file) => `${name}/${file}`,
        );
    });
}
