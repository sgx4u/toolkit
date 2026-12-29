import { readFile, stat } from "node:fs/promises";

/** The text of a file, or `undefined` when there is none. */
export async function readTextIfExists(
    filePath: string,
): Promise<string | undefined> {
    try {
        return await readFile(filePath, "utf8");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return undefined;
        }

        throw error;
    }
}

/** Whether a path is a file that can be reached. */
export async function isFile(filePath: string): Promise<boolean> {
    try {
        return (await stat(filePath)).isFile();
    } catch {
        return false;
    }
}

/** Whether a path is a folder that can be reached. */
export async function isDirectory(directory: string): Promise<boolean> {
    try {
        return (await stat(directory)).isDirectory();
    } catch {
        return false;
    }
}
