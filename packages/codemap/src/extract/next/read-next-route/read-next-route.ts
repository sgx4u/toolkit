import type { NextKindType } from "../../extract-file-facts/extract-file-facts.type.js";

/** App Router file names and the kind their file gives. */
const NEXT_FILE_KINDS: ReadonlyMap<string, NextKindType> = new Map([
    ["page", "next-page"],
    ["layout", "next-layout"],
    ["route", "next-route-handler"],
]);

/** The extensions an App Router file can have. */
const NEXT_FILE_EXTENSION = /\.(?:[jt]sx?)$/u;

/** What an App Router file is, and the route its folder serves. */
export type NextRouteType = {
    kind: NextKindType;

    /** Such as `/bookmarks/[id]`; `/` for the root. */
    route: string;
};

/**
 * The App Router role of a file: a `page`, `layout` or `route` file under
 * the package's `app/` or `src/app/` folder, with the route its folder
 * serves. Route groups such as `(marketing)` and parallel-route slots such
 * as `@modal` leave no segment, and a file under a private folder such as
 * `_components` serves no route. The Pages Router is not read.
 *
 * @param options - The file's repository path, and its package folder (`.` or absent for the root).
 * @returns The role and route, or `undefined` for any other file.
 * @example
 * readNextRoute({ filePath: "src/app/(shop)/bookmarks/[id]/page.tsx" });
 * // { kind: "next-page", route: "/bookmarks/[id]" }
 */
export function readNextRoute(options: {
    filePath: string;
    packagePath?: string | undefined;
}): NextRouteType | undefined {
    const { filePath, packagePath } = options;
    let packageRelativePath = filePath;
    if (packagePath !== undefined && packagePath !== ".") {
        if (!filePath.startsWith(`${packagePath}/`)) {
            return undefined;
        }
        packageRelativePath = filePath.slice(packagePath.length + 1);
    }
    const segments = packageRelativePath.split("/");
    const appIndex =
        segments[0] === "app"
            ? 1
            : segments[0] === "src" && segments[1] === "app"
              ? 2
              : 0;
    const fileName = segments.at(-1) ?? "";
    const kind = NEXT_FILE_KINDS.get(fileName.replace(NEXT_FILE_EXTENSION, ""));
    if (
        appIndex === 0 ||
        kind === undefined ||
        !NEXT_FILE_EXTENSION.test(fileName)
    ) {
        return undefined;
    }
    const folders = segments.slice(appIndex, -1);
    if (folders.some((folder) => folder.startsWith("_"))) {
        return undefined;
    }
    const routeSegments = folders.filter(
        (folder) =>
            !(folder.startsWith("(") && folder.endsWith(")")) &&
            !folder.startsWith("@"),
    );
    return { kind, route: `/${routeSegments.join("/")}` };
}
