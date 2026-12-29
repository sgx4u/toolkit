/** The package that holds a file: of those whose folder does, the deepest one. */
export function findPackage<Package extends { path: string }>(
    file: string,
    packages: readonly Package[],
): Package | undefined {
    let found: Package | undefined;
    for (const candidate of packages) {
        const holds =
            candidate.path === "." || file.startsWith(`${candidate.path}/`);
        if (
            holds &&
            (found === undefined || pathDepth(candidate) > pathDepth(found))
        ) {
            found = candidate;
        }
    }

    return found;
}

/** How many folders deep a package lies; `0` for the root. */
function pathDepth({ path }: { path: string }): number {
    return path === "." ? 0 : path.split("/").length;
}
