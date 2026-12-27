import { ROUTE_NODE_ID_PREFIX } from "../constants/graph.constants.js";
import { findPackage } from "./find-package.util.js";

/**
 * The node id of an HTTP route, such as `route:GET /health`. With more than one
 * package in the config, two apps can serve the same path, so the id names the
 * package of the handler's file: `route:web GET /health`.
 */
export function buildRouteId(options: {
    method: string;
    path: string | undefined;
    file: string;
    packages: ReadonlyArray<{ id: string; path: string }>;
}): string {
    const { method, path, file, packages } = options;
    const owner = packages.length > 1 ? findPackage(file, packages) : undefined;
    const prefix =
        owner === undefined ? "" : `${owner.id.slice("pkg:".length)} `;
    return `${ROUTE_NODE_ID_PREFIX}${prefix}${method} ${path}`;
}
