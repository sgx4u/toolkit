import path from "node:path";

/**
 * Turns a path into a repository-relative path with `/`, or `undefined` when it lies outside the root.
 *
 * `filePath` may be absolute or relative to `root`, and may use `\` or `/`
 * and `..` segments; every spelling of the same file gives the same result.
 * The root itself is `"."`. Node ids are built from this path, so it is the
 * same on Windows and Linux.
 *
 * @param options - The absolute repository root and the path to convert.
 * @returns The repository-relative path with `/`, or `undefined` when the path leaves the root.
 * @example
 * toRepoPath({ root: "/repo", filePath: "src\\bookmarks\\..\\app.ts" }); // "src/app.ts"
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
