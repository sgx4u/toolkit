import path from "node:path";
import { getCompilerOptionsFromTsConfig, Project, ts } from "ts-morph";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";
import type { PathsType } from "../read-package-paths/read-package-paths.type.js";

/** The codes of TypeScript's errors for an `extends` that names no file. */
const MISSING_FILE_CODES: ReadonlySet<number> = new Set([5083, 6053]);

/**
 * Opens one config package as a ts-morph project, using the package's tsconfig
 * and, for imports of other packages, `packagePaths`. The tsconfig's own
 * `paths` win over them. A tsconfig without `paths` takes those of the
 * tsconfigs it lists under `references`, as in a Vite setup. With
 * `isListingOnly`, the files the tsconfig includes are not read up front, for a
 * pass that looks only at the files it adds itself.
 * @throws {CodemapConfigError} When the package's tsconfig, one it `extends`, or one it references for its `paths`, is missing, not a file or not a JSON object. The message names its path, and a command exits `2`.
 */
export function createProject(options: {
    config: CodemapConfigType;
    sourcePackage: ResolvedPackageType;
    packagePaths?: PathsType | undefined;
    isListingOnly?: boolean | undefined;
}): Project {
    const {
        config,
        sourcePackage,
        packagePaths = {},
        isListingOnly = false,
    } = options;
    assertTsconfigFile(config, sourcePackage);
    const tsConfigFilePath = sourcePackage.tsconfig;
    // Read before ts-morph does, which fails on broken JSON with an assertion.
    const { paths: ownPaths, referencedPaths } = readTsconfigPaths(
        config,
        tsConfigFilePath,
    );
    const paths = { ...packagePaths, ...referencedPaths, ...ownPaths };
    const { options: compilerOptions } =
        getCompilerOptionsFromTsConfig(tsConfigFilePath);
    // Not opened with `tsConfigFilePath`: ts-morph would then pass on the
    // tsconfig's `references`, and TypeScript looks for the built files of a
    // referenced project, so an import of its source would reach no file.
    const project = new Project({
        compilerOptions:
            Object.keys(packagePaths).length === 0 &&
            Object.keys(referencedPaths).length === 0
                ? compilerOptions
                : { ...compilerOptions, paths },
    });
    if (!isListingOnly) {
        project.addSourceFilesFromTsConfig(tsConfigFilePath);
        project.resolveSourceFileDependencies();
    }

    return project;
}

/** Throws when the package's tsconfig is not a file. */
function assertTsconfigFile(
    config: CodemapConfigType,
    sourcePackage: ResolvedPackageType,
): void {
    if (ts.sys.fileExists(sourcePackage.tsconfig)) {
        return;
    }

    throw tsconfigError(
        config,
        `${sourcePackage.tsconfig} does not exist for package ${sourcePackage.id}`,
    );
}

/**
 * A tsconfig's own `paths`, and, when it has none, those of the tsconfigs it
 * references, each substitution made absolute.
 */
function readTsconfigPaths(
    config: CodemapConfigType,
    tsconfig: string,
    seen: Set<string> = new Set(),
): { paths: PathsType; referencedPaths: PathsType } {
    seen.add(tsconfig);
    const {
        options,
        errors,
        projectReferences = [],
    } = ts.parseJsonConfigFileContent(
        readTsconfig(config, tsconfig),
        { ...ts.sys, readDirectory: () => [] },
        path.dirname(tsconfig),
    );
    const missing = errors.find(({ code }) => MISSING_FILE_CODES.has(code));
    if (missing !== undefined) {
        const reason = ts.flattenDiagnosticMessageText(
            missing.messageText,
            " ",
        );
        throw tsconfigError(config, `${tsconfig} is not valid: ${reason}`);
    }

    const base = String(options.baseUrl ?? options["pathsBasePath"] ?? "");
    const paths: PathsType = Object.fromEntries(
        Object.entries(options.paths ?? {}).map(([pattern, targets]) => [
            pattern,
            targets.map((target) =>
                path.resolve(base, target).split(path.sep).join("/"),
            ),
        ]),
    );
    const referencedPaths: PathsType = {};
    if (Object.keys(paths).length > 0) {
        return { paths, referencedPaths };
    }

    for (const reference of projectReferences) {
        const referenced = path.resolve(
            ts.resolveProjectReferencePath(reference),
        );
        // A reference to a folder or file that is not there gives no paths.
        if (!seen.has(referenced) && ts.sys.fileExists(referenced)) {
            const found = readTsconfigPaths(config, referenced, seen);
            Object.assign(referencedPaths, found.referencedPaths, found.paths);
        }
    }

    return { paths, referencedPaths };
}

/** The JSON of a tsconfig, with its comments and trailing commas allowed. */
function readTsconfig(config: CodemapConfigType, tsconfig: string): object {
    const { config: json, error } = ts.readConfigFile(
        // TypeScript asserts, rather than reports, when the path has `\`.
        tsconfig.split(path.sep).join("/"),
        ts.sys.readFile,
    );
    if (
        error === undefined &&
        typeof json === "object" &&
        json !== null &&
        !Array.isArray(json)
    ) {
        return json as object;
    }

    const reason =
        error === undefined
            ? "it must be a JSON object"
            : ts.flattenDiagnosticMessageText(error.messageText, " ");
    throw tsconfigError(config, `${tsconfig} is not valid: ${reason}`);
}

/** The error for a bad tsconfig, which names the config file too. */
function tsconfigError(
    config: CodemapConfigType,
    message: string,
): CodemapConfigError {
    return new CodemapConfigError(
        `Config ${config.configPath} is invalid:\n  tsconfig: ${message}`,
        {
            configPath: config.configPath,
            issues: [{ path: "tsconfig", message }],
        },
    );
}
