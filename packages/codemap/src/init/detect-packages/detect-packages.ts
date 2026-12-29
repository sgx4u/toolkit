import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { createWorkspaceMatcher } from "../create-workspace-matcher/create-workspace-matcher.js";
import type { DetectedPackagesType } from "./detect-packages.type.js";
import { removeBom } from "../../utils/remove-bom.util.js";

type CandidateType = { path: string; name: string; hasTsconfig: boolean };

/**
 * Finds the packages of a repository: the folders `pnpm-workspace.yaml` names,
 * else the ones `workspaces` in the root `package.json` names, else the root
 * itself.
 * @throws {CodemapConfigError} When `pnpm-workspace.yaml` or a `package.json` cannot be parsed.
 */
export async function detectPackages(
    root: string,
): Promise<DetectedPackagesType> {
    const globs = await readWorkspaceGlobs(root);
    const folders =
        globs === undefined ? ["."] : await findFolders(root, globs);
    const candidates = await Promise.all(
        folders.map((folder) => readCandidate(root, folder)),
    );

    const found = candidates.filter((candidate) => candidate !== undefined);
    const usable = found.filter(({ hasTsconfig }) => hasTsconfig);
    const shortNames = new Set(usable.map(({ name }) => removeScope(name)));

    const ids = new Set<string>();

    return {
        packages: usable.map((candidate) => {
            const name =
                shortNames.size === usable.length
                    ? removeScope(candidate.name)
                    : candidate.name;
            // Two folders can share a name, and each id is one node on the map.
            let id = `pkg:${name}`;
            for (let copy = 2; ids.has(id); copy += 1) {
                id = `pkg:${name}-${copy}`;
            }

            ids.add(id);

            return { id, name, path: candidate.path };
        }),
        skipped: found
            .filter(({ hasTsconfig }) => !hasTsconfig)
            .map((candidate) => candidate.path),
    };
}

/** The package globs of the pnpm, npm or Yarn workspace, when there is one. */
async function readWorkspaceGlobs(root: string): Promise<string[] | undefined> {
    const workspace =
        (await readRecord(path.join(root, "pnpm-workspace.yaml"), parse)) ?? {};
    const { workspaces } = (await readPackageJson(root)) ?? {};

    return (
        // pnpm also keeps settings in this file, so it can name no packages.
        toGlobs(workspace["packages"]) ??
        toGlobs(workspaces) ??
        // Yarn's longer form.
        toGlobs(toRecord(workspaces)["packages"])
    );
}

/** Walks every folder once, so overlapping globs list a package once. */
async function findFolders(
    root: string,
    globs: readonly string[],
): Promise<string[]> {
    const folders = globs.includes(".") ? ["."] : [];
    const isWorkspace = createWorkspaceMatcher(globs);

    const walk = async (folder: string): Promise<void> => {
        const entries = await readdir(path.join(root, folder), {
            withFileTypes: true,
        });
        for (const entry of entries) {
            if (
                entry.isDirectory() &&
                entry.name !== "node_modules" &&
                !entry.name.startsWith(".")
            ) {
                const child = path.posix.join(folder, entry.name);
                if (isWorkspace(child)) {
                    folders.push(child);
                }

                await walk(child);
            }
        }
    };

    await walk("");

    return folders.sort(compareCodeUnits);
}

/** A folder with a `package.json`, or `undefined` without one. */
async function readCandidate(
    root: string,
    folder: string,
): Promise<CandidateType | undefined> {
    const directory = path.join(root, folder);
    const packageJson = await readPackageJson(directory);
    if (packageJson === undefined) {
        return undefined;
    }

    const { name } = packageJson;
    const tsconfig = await readText(path.join(directory, "tsconfig.json"));

    return {
        path: folder,
        name:
            typeof name === "string" && name !== ""
                ? name
                : path.basename(directory),
        hasTsconfig: tsconfig !== undefined,
    };
}

/** Reads the `package.json` of a folder. */
async function readPackageJson(
    directory: string,
): Promise<Record<string, unknown> | undefined> {
    return readRecord(path.join(directory, "package.json"), JSON.parse);
}

/** A parsed file, or `undefined` when there is none. */
async function readRecord(
    filePath: string,
    parseText: (text: string) => unknown,
): Promise<Record<string, unknown> | undefined> {
    const text = await readText(filePath);
    if (text === undefined) {
        return undefined;
    }

    try {
        return toRecord(parseText(removeBom(text)));
    } catch (error) {
        throw new CodemapConfigError(
            `${filePath} cannot be read: ${(error as Error).message}`,
            { configPath: filePath, issues: [] },
        );
    }
}

/** The text of a file, or `undefined` when it cannot be read. */
async function readText(filePath: string): Promise<string | undefined> {
    try {
        return await readFile(filePath, "utf8");
    } catch {
        return undefined;
    }
}

/** The strings of a list; `undefined` when the value is not a list. */
function toGlobs(value: unknown): string[] | undefined {
    return Array.isArray(value)
        ? value.filter((glob) => typeof glob === "string")
        : undefined;
}

/** The value when it is an object, else an empty one. */
function toRecord(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null
        ? (value as Record<string, unknown>)
        : {};
}

/** A package name without its `@scope/`. */
function removeScope(name: string): string {
    return name.replace(/^@[^/]+\//u, "");
}
