import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_CONFIG_PATH } from "../../constants/config.constants.js";
import { DEFAULT_DOCS_PATH } from "../../constants/docs.constants.js";
import { buildConfig } from "../../init/build-config/build-config.js";
import { detectPackages } from "../../init/detect-packages/detect-packages.js";
import { findSourceFolders } from "../../init/find-source-folders/find-source-folders.js";
import {
    createScripts,
    writeScripts,
} from "../../init/write-scripts/write-scripts.js";
import { isDirectory } from "../../utils/file-system.util.js";
import {
    formatOption,
    toRelativePath,
} from "../../utils/format-option.util.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

type InitArgumentsType = {
    docs?: string;
    isForced: boolean;
    writesScripts: boolean;
};

/**
 * Runs `codemap init [--docs <folder>] [--write-scripts] [--force]`: finds the
 * repository's packages, writes a config for them, and prints the two scripts
 * to add to `package.json`, or adds them with `--write-scripts`. An existing
 * config is replaced only by `--force` without `--write-scripts`.
 * @decision `--write-scripts` keeps an existing config, also with `--force`, because people edit it; `--force` then replaces only the scripts.
 */
export async function runInitCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { argv, stdout, stderr, cwd } = context;
    const fail = (message: string): ExitCodeType => {
        stderr.write(`codemap init: ${message}\n`);

        return 2;
    };

    const options = parseArguments(argv);
    if (options === undefined) {
        return fail(
            `unexpected arguments "${argv.join(" ")}". It takes --docs <folder>, --write-scripts and --force.`,
        );
    }

    const { docs, isForced, writesScripts } = options;
    if (docs !== undefined && context.isConfigPathGiven) {
        return fail(
            "--docs and --config contradict each other: --docs puts the config in its own graph folder. Give one of them.",
        );
    }

    const configPath =
        docs === undefined
            ? context.configPath
            : path.resolve(cwd, docs, "graph/codemap.config.json");
    const shownPath = toRelativePath(cwd, configPath);
    const hasConfig = await exists(configPath);
    if (hasConfig && !isForced && !writesScripts) {
        return fail(
            `${shownPath} exists already. Run it with --force to replace it, or with --write-scripts to keep it and add the scripts.`,
        );
    }

    const keepsConfig = hasConfig && writesScripts;
    const newConfig = keepsConfig
        ? undefined
        : await createConfig(cwd, configPath);
    if (!keepsConfig && newConfig === undefined) {
        return fail(
            "found no package to map. A package needs a package.json and a tsconfig.json. Run it in the repository root.",
        );
    }

    const docsPath =
        docs === undefined
            ? DEFAULT_DOCS_PATH
            : toRelativePath(cwd, path.resolve(cwd, docs));
    const hasBrain = await isDirectory(path.resolve(cwd, docsPath, "brain"));
    const scripts = createScripts({
        configPath: shownPath === DEFAULT_CONFIG_PATH ? undefined : shownPath,
        docsPath: docsPath === DEFAULT_DOCS_PATH ? undefined : docsPath,
        hasBrain,
    });

    // Read and check package.json before the config is written, so a failure leaves nothing half done.
    const packageJsonPath = path.join(cwd, "package.json");
    let packageJsonText: string | undefined;
    if (writesScripts) {
        try {
            packageJsonText = writeScripts(
                await readFile(packageJsonPath, "utf8"),
                scripts,
                isForced,
            );
        } catch (error) {
            return fail(
                (error as NodeJS.ErrnoException).code === undefined
                    ? (error as Error).message
                    : `package.json cannot be read: ${(error as Error).message}`,
            );
        }
    }

    const lines: string[] = [];
    if (newConfig === undefined) {
        lines.push(`codemap init: ${shownPath} kept.`);
    } else {
        await mkdir(path.dirname(configPath), { recursive: true });
        await writeFile(configPath, newConfig.text);
        lines.push(
            `codemap init: ${shownPath} written, ${newConfig.count}.`,
            ...newConfig.details,
        );
    }
    if (!hasBrain) {
        lines.push(
            `No ${docsPath}/brain folder: tasks and docs-check are left out of the scripts.`,
        );
    }
    if (packageJsonText !== undefined) {
        await writeFile(packageJsonPath, packageJsonText);
        lines.push("Scripts codemap and codemap:ci written to package.json.");
    } else {
        // The hint repeats where this run put the config.
        const place =
            docs === undefined
                ? formatOption(
                      "--config",
                      context.isConfigPathGiven ? shownPath : undefined,
                  )
                : formatOption("--docs", docsPath);
        lines.push(
            `Add these scripts to package.json, or run init with${place} --write-scripts:`,
            `    "codemap": ${JSON.stringify(scripts.codemap)},`,
            `    "codemap:ci": ${JSON.stringify(scripts["codemap:ci"])}`,
        );
    }

    stdout.write(`${lines.join("\n")}\n`);

    return 0;
}

/**
 * Reads the options of `init`; `undefined` for an unknown or unfinished one.
 */
function parseArguments(
    argv: readonly string[],
): InitArgumentsType | undefined {
    const options: InitArgumentsType = {
        isForced: false,
        writesScripts: false,
    };
    const rest = [...argv];
    for (
        let argument = rest.shift();
        argument !== undefined;
        argument = rest.shift()
    ) {
        if (argument === "--force") {
            options.isForced = true;
        } else if (argument === "--write-scripts") {
            options.writesScripts = true;
        } else {
            const docs =
                argument === "--docs"
                    ? rest.shift()
                    : /^--docs=(.*)$/u.exec(argument)?.[1];
            if (docs === undefined || docs === "" || docs.startsWith("-")) {
                return undefined;
            }

            options.docs = docs;
        }
    }

    return options;
}

/** Whether there is anything at a path. */
async function exists(filePath: string): Promise<boolean> {
    try {
        await stat(filePath);
        return true;
    } catch {
        return false;
    }
}

/** The text of a config for the packages found under `cwd` and what to print about them, or `undefined` when there is no package. */
async function createConfig(
    cwd: string,
    configPath: string,
): Promise<{ text: string; count: string; details: string[] } | undefined> {
    const { packages, skipped } = await detectPackages(cwd);
    if (packages.length === 0) {
        return undefined;
    }

    const root = toRelativePath(path.dirname(configPath), cwd);
    const extraFolders = await findSourceFolders(
        packages.map((entry) => path.resolve(cwd, entry.path)),
    );
    const config = buildConfig({ packages, root, extraFolders });

    return {
        text: `${JSON.stringify(config, null, "\t")}\n`,
        count: `${packages.length} ${packages.length === 1 ? "package" : "packages"}`,
        details: [
            ...packages.map((entry) => `    ${entry.id} (${entry.path})`),
            ...skipped.map(
                (folder) => `    skipped ${folder}: no tsconfig.json`,
            ),
        ],
    };
}
