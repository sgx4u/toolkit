import { constants } from "node:fs";
import { access, lstat, stat } from "node:fs/promises";
import path from "node:path";
import { readVariable } from "./environment.util.js";

/** The extensions Windows can start. */
const windowsExtensions = [".com", ".exe", ".bat", ".cmd"];

/** What a search needs. */
type LocateCommandType = {
    command: string;
    /** Absolute. */
    directory: string;
    environment: Readonly<Record<string, string>>;
};

/** Finds the file a command names, or says why none can be started. */
export async function locateCommand({
    command,
    directory,
    environment,
}: LocateCommandType): Promise<
    { path: string } | { reason: "commandNotFound" | "notExecutable" }
> {
    if (command === "") return { reason: "commandNotFound" };
    const isWindows = process.platform === "win32";
    const isPath = isWindows
        ? /[\\/]|^[a-z]:/i.test(command)
        : command.includes("/");
    const candidates = isPath
        ? [path.resolve(directory, command)]
        : listSearchFolders(environment).map((folder) =>
              path.resolve(directory, folder, command),
          );
    const extensions = isWindows ? listExtensions(environment) : [];

    let hasNonExecutable = false;
    for (const candidate of candidates) {
        if (isWindows) {
            for (const file of listWindowsNames(candidate, extensions)) {
                const found = await checkWindowsFile(file);
                if (found === "file") return { path: file };
                if (found === "denied" && isPath) hasNonExecutable = true;
            }

            continue;
        }

        const stats = await stat(candidate).catch((error: unknown) => {
            // A path below a locked folder; a `PATH` search passes it by.
            if (isPath && isDenied(error)) hasNonExecutable = true;
        });
        if (stats?.isFile() !== true) continue;
        try {
            await access(candidate, constants.X_OK);
            return { path: candidate };
        } catch {
            hasNonExecutable = true;
        }
    }

    return { reason: hasNonExecutable ? "notExecutable" : "commandNotFound" };
}

/**
 * Lists the folders of `PATH`. Windows entries that are not absolute are left
 * out, so the current folder is never searched there.
 */
function listSearchFolders(
    environment: Readonly<Record<string, string>>,
): string[] {
    const value = readVariable(environment, "PATH") ?? "";
    if (value === "") return [];
    if (process.platform !== "win32") return value.split(":");

    return value
        .split(";")
        .map((folder) => folder.replaceAll('"', ""))
        .filter((folder) => path.isAbsolute(folder));
}

/** Lists the extensions of `PATHEXT` that Windows can start. */
function listExtensions(
    environment: Readonly<Record<string, string>>,
): string[] {
    const listed = (readVariable(environment, "PATHEXT") ?? "")
        .toLowerCase()
        .split(";")
        .filter((extension) => windowsExtensions.includes(extension));

    return listed.length > 0 ? listed : windowsExtensions;
}

/** Lists the file names Windows may start for one candidate, in order. */
function listWindowsNames(
    candidate: string,
    extensions: readonly string[],
): string[] {
    const lower = candidate.toLowerCase();
    const added = extensions.map((extension) => candidate + extension);

    return windowsExtensions.some((extension) => lower.endsWith(extension))
        ? [candidate, ...added]
        : added;
}

/**
 * Says whether a path is a file, or may not be looked at. An app execution
 * alias of Windows, such as `winget.exe`, is a link that `stat` cannot follow.
 * A link to nothing fails with `ENOENT` and is no file.
 */
async function checkWindowsFile(
    file: string,
): Promise<"file" | "denied" | "none"> {
    try {
        return (await stat(file)).isFile() ? "file" : "none";
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return "none";
        const link = await lstat(file).catch(() => undefined);
        if (link?.isSymbolicLink() === true) return "file";
        return isDenied(error) ? "denied" : "none";
    }
}

/** Whether an error of the file system is a lack of permission. */
function isDenied(error: unknown): boolean {
    const { code } = error as NodeJS.ErrnoException;

    return code === "EACCES" || code === "EPERM";
}
