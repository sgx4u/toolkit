import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { formatObjectPath } from "@sgx4u/object";
import type * as z from "zod";
import { DEFAULT_CONFIG_PATH } from "../../constants/config.constants.js";
import { toRepoPath } from "../../extract/to-repo-path/to-repo-path.js";
import { CodemapConfigError } from "../codemap-config-error/codemap-config-error.js";
import type { ConfigIssueType } from "../codemap-config-error/codemap-config-error.type.js";
import { configSchema } from "../config-schema/config-schema.js";
import type { ConfigFileOutputType } from "../config-schema/config-schema.type.js";
import type {
    CodemapConfigType,
    LoadConfigOptionsType,
    ResolvedPackageType,
} from "./load-config.type.js";
import { removeBom } from "../../utils/remove-bom.util.js";

/**
 * Reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder.
 *
 * `root` and `out.*` are relative to the config file's folder, each
 * package's `path` is relative to `root`, and `tsconfig` is relative to each
 * package folder. The result is the same whatever folder the process runs
 * in, and a `\` in a config path is read as `/`. `include` and `exclude`
 * stay globs, relative to each package folder.
 *
 * @returns The config with defaults filled and absolute paths.
 * @throws {CodemapConfigError} When the file cannot be read, is not JSON, or breaks the schema. The message names the file and, for each problem, the key path and the rule.
 * @example
 * const config = await loadConfig({ configPath: "docs/graph/codemap.config.json" });
 * config.packages[0].directory;
 */
export async function loadConfig(
    options: LoadConfigOptionsType = {},
): Promise<CodemapConfigType> {
    const { configPath = DEFAULT_CONFIG_PATH, cwd = process.cwd() } = options;
    const absoluteConfigPath = path.resolve(cwd, toSlashes(configPath));
    const text = await readConfigText(absoluteConfigPath);
    const data = parseConfigJson(text, absoluteConfigPath);
    const parsed = validateConfig(data, absoluteConfigPath);

    return resolveConfig(parsed, absoluteConfigPath);
}

/** A path with every `\` written as `/`. */
function toSlashes(value: string): string {
    return value.replaceAll("\\", "/");
}

/** Reads the config file, and names it when it cannot be read. */
async function readConfigText(configPath: string): Promise<string> {
    try {
        return await readFile(configPath, "utf8");
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        const reason =
            code === "ENOENT"
                ? "the file does not exist"
                : `${code ?? "read failed"}`;
        throw new CodemapConfigError(
            `Cannot read config ${configPath}: ${reason}.`,
            { configPath, issues: [] },
        );
    }
}

/** Parses the config's JSON, and names the file when it is not valid. */
function parseConfigJson(text: string, configPath: string): unknown {
    try {
        return JSON.parse(removeBom(text)) as unknown;
    } catch (error) {
        throw new CodemapConfigError(
            `Config ${configPath} is not valid JSON: ${(error as Error).message}`,
            { configPath, issues: [] },
        );
    }
}

/** Checks the config against the schema and fills the defaults. */
function validateConfig(
    data: unknown,
    configPath: string,
): ConfigFileOutputType {
    const result = configSchema.safeParse(data, {
        error: (issue) =>
            issue.code === "invalid_type" && issue.input === undefined
                ? "is required"
                : undefined,
    });
    if (result.success) {
        return result.data;
    }

    const issues = result.error.issues.flatMap(toConfigIssues);
    throw new CodemapConfigError(formatIssues(configPath, issues), {
        configPath,
        issues,
    });
}

/** Turns one problem Zod found into a key path and a rule per key. */
function toConfigIssues(issue: z.core.$ZodIssue): ConfigIssueType[] {
    if (issue.code === "unrecognized_keys") {
        return issue.keys.map((key) => ({
            path: formatKeyPath([...issue.path, key]),
            message: "is not a known key",
        }));
    }
    if (issue.path.length === 0 && issue.code === "invalid_type") {
        return [{ path: "config", message: "must be a JSON object" }];
    }

    return [{ path: formatKeyPath(issue.path), message: issue.message }];
}

/**
 * A key path as text, such as `packages[0].id`; `config` for the whole file.
 */
function formatKeyPath(keys: readonly PropertyKey[]): string {
    return keys.length === 0
        ? "config"
        : formatObjectPath(
              keys.map((key) => (typeof key === "symbol" ? String(key) : key)),
          );
}

/** The message of an invalid config: its file, then a line per problem. */
function formatIssues(
    configPath: string,
    issues: readonly ConfigIssueType[],
): string {
    const lines = issues.map((issue) => `  ${issue.path}: ${issue.message}`);

    return `Config ${configPath} is invalid:\n${lines.join("\n")}`;
}

/** Makes every path of the config absolute. */
function resolveConfig(
    parsed: ConfigFileOutputType,
    configPath: string,
): CodemapConfigType {
    const configDirectory = path.dirname(configPath);
    const root = path.resolve(configDirectory, toSlashes(parsed.root));
    const packages = parsed.packages.map((entry, index) =>
        resolvePackage({
            entry,
            index,
            root,
            tsconfig: parsed.tsconfig,
            configPath,
        }),
    );

    return {
        configPath,
        root,
        packages,
        include: parsed.include.map(toSlashes),
        exclude: parsed.exclude.map(toSlashes),
        out: {
            facts: path.resolve(configDirectory, toSlashes(parsed.out.facts)),
            notes: path.resolve(configDirectory, toSlashes(parsed.out.notes)),
            view: path.resolve(configDirectory, toSlashes(parsed.out.view)),
        },
        require: parsed.require,
        staleness: parsed.staleness,
        cycles: parsed.cycles,
        prose: parsed.prose,
        layout: parsed.layout,
    };
}

/** Resolves the folders of one package, which must lie inside the root. */
function resolvePackage(options: {
    entry: ConfigFileOutputType["packages"][number];
    index: number;
    root: string;
    tsconfig: string;
    configPath: string;
}): ResolvedPackageType {
    const { entry, index, root, tsconfig, configPath } = options;
    const repoPath = toRepoPath({ root, filePath: entry.path });
    if (repoPath === undefined) {
        const issues = [
            {
                path: `packages[${index}].path`,
                message: "must stay inside root",
            },
        ];
        throw new CodemapConfigError(formatIssues(configPath, issues), {
            configPath,
            issues,
        });
    }

    return {
        id: entry.id,
        name: entry.name,
        path: repoPath,
        directory: path.resolve(root, repoPath),
        tsconfig: path.resolve(root, repoPath, toSlashes(tsconfig)),
    };
}
