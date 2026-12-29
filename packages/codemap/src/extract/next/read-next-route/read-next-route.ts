import type { NextRouteType } from "./read-next-route.type.js";
import type { NextKindType } from "../../extract-file-facts/extract-file-facts.type.js";

/** App Router file names and the kind their file gives. */
const NEXT_FILE_KINDS: ReadonlyMap<string, NextKindType> = new Map([
    ["page", "next-page"],
    ["layout", "next-layout"],
    ["route", "next-route-handler"],
]);

/** The extensions an App Router file can have. */
const NEXT_FILE_EXTENSION = /\.(?:[jt]sx?)$/u;

/**
 * The App Router role of a file: a `page`, `layout` or `route` file under the
 * package's `app/` or `src/app/` folder, with the route its folder serves.
 * @decision An intercepting folder such as `(..)photos` stays in the route as written, so the page never shares a route with the page it intercepts.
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
