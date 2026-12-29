import { readdir } from "node:fs/promises";
import path from "node:path";

/** Makes a function that says whether a file or folder exists, with its name spelled exactly. */
export function createPathFinder(
    baseDirectory: string,
): (relativePath: string) => Promise<boolean> {
    const listings = new Map<string, Promise<ReadonlySet<string>>>();

    const list = (directory: string): Promise<ReadonlySet<string>> => {
        const known = listings.get(directory);
        if (known !== undefined) {
            return known;
        }

        const listing = listNames(directory);
        listings.set(directory, listing);

        return listing;
    };

    return async (relativePath) => {
        const names = path.posix
            .normalize(relativePath)
            .split("/")
            .filter((name) => name !== "" && name !== ".");

        let directory = baseDirectory;
        for (const name of names) {
            if (name !== ".." && !(await list(directory)).has(name)) {
                return false;
            }

            directory = path.join(directory, name);
        }

        return true;
    };
}

/** The names in a folder. */
async function listNames(directory: string): Promise<ReadonlySet<string>> {
    try {
        return new Set(await readdir(directory));
    } catch {
        // A file, or a folder that cannot be read, holds nothing.
        return new Set();
    }
}
