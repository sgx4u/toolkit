import path from "node:path";
import { isDirectory, isFile } from "../../utils/file-system.util.js";

/**
 * The path of the docs folder from the repository root, with `/`, such as
 * `packages/web/docs`; empty when it is the root. The root is the nearest folder
 * with a `.git`, or the folder that holds the docs folder when there is none.
 */
export async function findDocsPath(docsDirectory: string): Promise<string> {
    let directory = docsDirectory;
    while (!(await hasGit(directory))) {
        const parent = path.dirname(directory);
        if (parent === directory) {
            return path.basename(docsDirectory);
        }

        directory = parent;
    }

    return path.relative(directory, docsDirectory).split(path.sep).join("/");
}

/** Whether a folder has a `.git`: a folder, or a file in a worktree or submodule. */
async function hasGit(directory: string): Promise<boolean> {
    const gitPath = path.join(directory, ".git");

    return (await isDirectory(gitPath)) || (await isFile(gitPath));
}
