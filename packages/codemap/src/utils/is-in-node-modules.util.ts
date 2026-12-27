/**
 * Whether a repository-relative path has a `node_modules` folder in it, so it
 * is a dependency and never part of the map.
 */
export function isInNodeModules(repoPath: string): boolean {
    return repoPath.split("/").includes("node_modules");
}
