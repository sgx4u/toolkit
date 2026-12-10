import path from "node:path";

/**
 * Where the facts file of a source file goes: `<factsDirectory>/<file>.json`.
 *
 * `file` must be a repository-relative path with `/`, as `listSourceFiles`
 * gives it. Anything else (an absolute path, a drive letter, a backslash,
 * an empty, `.` or `..` segment) throws, so a facts file can never be
 * written outside `factsDirectory`.
 *
 * @param options - The absolute facts folder (`out.facts`) and the source file's repository path.
 * @returns The absolute facts file path.
 * @throws {Error} When `file` is not a plain repository-relative path.
 * @example
 * toFactsFilePath({ factsDirectory: "/repo/docs/graph/facts", file: "src/a.ts" });
 * // "/repo/docs/graph/facts/src/a.ts.json"
 */
export function toFactsFilePath(options: {
    factsDirectory: string;
    file: string;
}): string {
    const { factsDirectory, file } = options;
    const segments = file.split("/");
    const isPlainRelativePath =
        !file.includes("\\") &&
        !file.includes(":") &&
        segments.every(
            (segment) => segment !== "" && segment !== "." && segment !== "..",
        );
    const factsFilePath = path.join(factsDirectory, ...segments) + ".json";
    const relative = path.relative(factsDirectory, factsFilePath);
    if (
        !isPlainRelativePath ||
        relative === ".." ||
        relative.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relative)
    ) {
        throw new Error(
            `Refusing to write facts for "${file}": it is not a repository-relative path.`,
        );
    }
    return factsFilePath;
}
