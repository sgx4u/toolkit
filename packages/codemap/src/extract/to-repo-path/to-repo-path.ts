import path from "node:path";

/**
 * Turns a path into a repository-relative path with `/`, or `undefined` when it
 * lies outside the root.
 */
export function toRepoPath(options: {
    root: string;
    filePath: string;
}): string | undefined {
    const { root, filePath } = options;
    const absolutePath = path.resolve(root, filePath.replaceAll("\\", "/"));
    const relativePath = path.relative(root, absolutePath);
    if (
        relativePath === ".." ||
        relativePath.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativePath)
    ) {
        return undefined;
    }

    return relativePath === "" ? "." : relativePath.split(path.sep).join("/");
}
