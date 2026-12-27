import { buildRouteId } from "../../utils/route-id.util.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { GraphRouteType } from "./derive-routes.type.js";

/**
 * Lists the HTTP routes the facts name: one per method and path of every NestJS
 * route and Next.js route handler, and per package when there is more than one.
 */
export function deriveRoutes(
    facts: readonly FileFactsType[],
    packages: ReadonlyArray<{ id: string; path: string }>,
): GraphRouteType[] {
    const routes = new Map<string, GraphRouteType>();
    for (const { file, nodes } of facts) {
        for (const node of nodes) {
            if (node.kind === "file" || node.http === undefined) {
                continue;
            }
            const { otherMethods = [], ...first } = node.http;
            for (const method of [first.method, ...otherMethods]) {
                const http = { ...first, method };
                const id = buildRouteId({
                    method,
                    path: http.path,
                    file,
                    packages,
                });
                const route = routes.get(id);
                if (route === undefined) {
                    routes.set(id, { id, http, file, handlers: [node.id] });
                } else {
                    route.handlers.push(node.id);
                }
            }
        }
    }
    return [...routes.values()];
}
