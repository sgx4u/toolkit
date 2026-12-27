import path from "node:path";

/**
 * Whether `target` is `folder` or below it. Both are absolute paths, and only
 * their text is compared.
 */
export function isSameOrBelow(folder: string, target: string): boolean {
    const relative = path.relative(folder, target);

    return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== "..";
}
