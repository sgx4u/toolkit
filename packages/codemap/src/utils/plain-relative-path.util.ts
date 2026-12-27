/**
 * Whether a path is a plain repository-relative path with `/`: no backslash, no
 * drive letter or other `:`, and no empty, `.` or `..` segment.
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
