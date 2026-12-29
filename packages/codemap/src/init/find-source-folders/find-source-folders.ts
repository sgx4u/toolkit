import { readdir } from "node:fs/promises";
import path from "node:path";

/** The folders that are sources in some layouts and build output in others. */
const OPTIONAL_FOLDERS = ["lib", "components"];

/** A TypeScript file that is not a declaration file. */
const SOURCE_FILE = /(?<!\.d)\.tsx?$/u;

/**
 * Names which of the `lib` and `components` folders at the root of any of the
 * packages hold TypeScript sources, so `init` includes them.
 */
export async function findSourceFolders(
    directories: readonly string[],
): Promise<string[]> {
    const found = await Promise.all(
        OPTIONAL_FOLDERS.map(async (folder) => {
            const holds = await Promise.all(
                directories.map((directory) =>
                    holdsSource(path.join(directory, folder)),
                ),
            );

            return holds.includes(true) ? folder : undefined;
        }),
    );

    return found.filter((folder) => folder !== undefined);
}

/** Whether a folder has a source file at any depth. */
async function holdsSource(directory: string): Promise<boolean> {
    const entries = await readdir(directory, { withFileTypes: true }).catch(
        () => [],
    );
    for (const entry of entries) {
        if (entry.isFile() && SOURCE_FILE.test(entry.name)) {
            return true;
        }
        if (
            entry.isDirectory() &&
            entry.name !== "node_modules" &&
            (await holdsSource(path.join(directory, entry.name)))
        ) {
            return true;
        }
    }

    return false;
}
