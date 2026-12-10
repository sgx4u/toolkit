import { statSync } from "node:fs";
import { Project } from "ts-morph";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import type {
    CodemapConfigType,
    ResolvedPackageType,
} from "../../config/load-config/load-config.type.js";

/**
 * Opens one config package as a ts-morph project, using the package's tsconfig.
 *
 * The project starts with the files that tsconfig lists, so ambient
 * declarations and path aliases resolve as they do for the package itself.
 * The files to map come from `listSourceFiles`.
 *
 * @param options - The loaded config and one of its packages.
 * @returns A ts-morph project for the package.
 * @throws {CodemapConfigError} When the package's tsconfig is missing or not a file. The message names its path, and a command exits `2`.
 */
export function createProject(options: {
    config: CodemapConfigType;
    sourcePackage: ResolvedPackageType;
}): Project {
    const { config, sourcePackage } = options;
    assertTsconfigFile(config, sourcePackage);
    return new Project({ tsConfigFilePath: sourcePackage.tsconfig });
}

function assertTsconfigFile(
    config: CodemapConfigType,
    sourcePackage: ResolvedPackageType,
): void {
    const isFile = statSync(sourcePackage.tsconfig, {
        throwIfNoEntry: false,
    })?.isFile();
    if (isFile === true) {
        return;
    }
    const message = `${sourcePackage.tsconfig} does not exist for package ${sourcePackage.id}`;
    throw new CodemapConfigError(
        `Config ${config.configPath} is invalid:\n  tsconfig: ${message}`,
        {
            configPath: config.configPath,
            issues: [{ path: "tsconfig", message }],
        },
    );
}
