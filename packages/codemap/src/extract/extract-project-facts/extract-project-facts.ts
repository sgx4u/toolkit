import type { Project } from "ts-morph";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";
import { orderDeclaredTypes } from "../order-declared-types/order-declared-types.js";
import { createProject } from "../create-project/create-project.js";
import { extractFileFacts } from "../extract-file-facts/extract-file-facts.js";
import type { FileFactsType } from "../extract-file-facts/extract-file-facts.type.js";
import { listSourceFiles } from "../list-source-files/list-source-files.js";
import type { SourceFileEntryType } from "../list-source-files/list-source-files.type.js";
import { findNestDtoIds } from "../nest/find-nest-dto-ids/find-nest-dto-ids.js";
import {
    collectUnmappedImports,
    formatUnmappedImports,
} from "../find-unmapped-imports/find-unmapped-imports.js";
import type { UnmappedImportsType } from "../find-unmapped-imports/find-unmapped-imports.type.js";
import { readPackagePaths } from "../read-package-paths/read-package-paths.js";
import type { PathsType } from "../read-package-paths/read-package-paths.type.js";

/**
 * Extracts the facts of every source file of every package in the config, in
 * memory. An import of one package from another is read from its source, and
 * `warn` is told of one that reaches no file on the map.
 *
 * Only one package's project is held at a time, so memory follows the largest
 * package, not the whole repository. A first pass over the packages reads what
 * a file's facts need from other packages: which files are on the map, and
 * which classes are DTOs.
 * @throws {CodemapConfigError} When a package's tsconfig cannot be read, or `include` matches no source file in any package.
 */
export function extractProjectFacts(
    config: CodemapConfigType,
    warn?: (message: string) => void,
): FileFactsType[] {
    const { packageNames, paths } = readPackagePaths(config);
    const { owners, nestDtoIds } = surveyPackages(config, paths);

    // Without this, a wrong folder would remove every facts file.
    if (owners.size === 0) {
        const message = "matches no source file in any package";
        throw new CodemapConfigError(
            `Config ${config.configPath} is invalid:\n  include: ${message}`,
            {
                configPath: config.configPath,
                issues: [{ path: "include", message }],
            },
        );
    }

    const sourcePaths: ReadonlySet<string> = new Set(owners.keys());
    const unmapped: UnmappedImportsType = {
        importers: new Map(),
        unresolvedAliases: new Set(),
    };
    const facts = config.packages.flatMap((sourcePackage) => {
        const { project, entries } = openPackage({
            config,
            sourcePackage,
            paths,
        });
        orderDeclaredTypes(project);
        const owned = entries.filter(
            (entry) => owners.get(entry.path) === sourcePackage,
        );
        collectUnmappedImports({
            root: config.root,
            entries: owned,
            sourcePaths,
            packageNames,
            found: unmapped,
        });

        return owned.map((entry) => {
            try {
                return extractFileFacts({
                    root: config.root,
                    entry,
                    sourcePaths,
                    nestDtoIds,
                });
            } catch (error) {
                // TypeScript can overflow on a file it rejects, naming nothing.
                throw new Error(
                    `Cannot read ${entry.path}: ${(error as Error).message}`,
                    { cause: error },
                );
            }
        });
    });

    for (const message of formatUnmappedImports(unmapped)) {
        warn?.(message);
    }

    return facts;
}

/**
 * The package that owns each source file, the first that lists it, and the ids
 * of the DTO classes. A DTO is known only from the controllers that use it, in
 * any file of any package.
 */
function surveyPackages(
    config: CodemapConfigType,
    paths: PathsType,
): {
    owners: Map<string, ResolvedPackageType>;
    nestDtoIds: Set<string>;
} {
    const owners = new Map<string, ResolvedPackageType>();
    const nestDtoIds = new Set<string>();
    for (const sourcePackage of config.packages) {
        const { entries } = openPackage({
            config,
            sourcePackage,
            paths,
            isListingOnly: true,
        });
        const owned = entries.filter((entry) => !owners.has(entry.path));
        for (const entry of owned) {
            owners.set(entry.path, sourcePackage);
        }
        // An id of a file off the map matches no class on it, so all are kept.
        for (const id of findNestDtoIds({
            root: config.root,
            sourceFiles: owned.map((entry) => entry.sourceFile),
        })) {
            nestDtoIds.add(id);
        }
    }

    return { owners, nestDtoIds };
}

/** One package's project and the source files it lists. */
function openPackage(options: {
    config: CodemapConfigType;
    sourcePackage: ResolvedPackageType;
    paths: PathsType;
    isListingOnly?: boolean;
}): { project: Project; entries: SourceFileEntryType[] } {
    const { config, sourcePackage, paths, isListingOnly } = options;
    const project = createProject({
        config,
        sourcePackage,
        packagePaths: paths,
        isListingOnly,
    });

    return {
        project,
        entries: listSourceFiles({ config, sourcePackage, project }),
    };
}
