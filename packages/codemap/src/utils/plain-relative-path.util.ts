/**
 * Whether a path is a plain repository-relative path with `/`: no
 * backslash, no drive letter or other `:`, and no empty, `.` or `..`
 * segment. Such a path, joined to an output folder, can never leave it.
 *
 * @param relativePath - The path to check.
 * @returns `true` for a plain relative path.
 * @example
 * isPlainRelativePath("src/a.ts"); // true
 * isPlainRelativePath("../a.ts"); // false
 */
export function isPlainRelativePath(relativePath: string): boolean {
    return (
        !relativePath.includes("\\") &&
        !relativePath.includes(":") &&
        relativePath
            .split("/")
            .every(
                (segment) =>
                    segment !== "" && segment !== "." && segment !== "..",
            )
    );
}
