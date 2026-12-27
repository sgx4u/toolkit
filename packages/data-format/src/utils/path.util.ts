/**
 * Whether a path in an archive stays inside the folder it is unpacked into and
 * means the same on every system: no empty, `.` or `..` part, so no leading
 * slash, and no backslash, drive letter or null character. Half of a two-part
 * character is refused too, because it cannot be written as UTF-8.
 */
export function isSafePath(path: string): boolean {
    if (path.includes("\\") || path.includes("\0")) return false;
    if (/\p{Surrogate}/u.test(path)) return false;
    if (/^[a-z]:/i.test(path)) return false;

    return path
        .split("/")
        .every((part) => part !== "" && part !== "." && part !== "..");
}

/**
 * The first path, in sorted order, that is a file and also a folder of another
 * path, such as `a` next to `a/b`: such an archive cannot be unpacked. A path
 * that ends in `/` is a folder.
 */
export function findFileFolderPath(
    paths: Iterable<string>,
): string | undefined {
    // With "/" as the lowest character, what is inside a path sorts right
    // after it, so one pass over the neighbours is enough.
    const keys = Array.from(paths, (path) => path.replaceAll("/", "\0")).sort();

    return keys
        .find((key, index) => keys[index + 1]?.startsWith(`${key}\0`))
        ?.replaceAll("\0", "/");
}
