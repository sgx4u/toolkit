import type { GraphType } from "../../graph/build-graph/build-graph.type.js";
import type { MemberType } from "../index-members/index-members.type.js";
import { formatHash, parseHash } from "../parse-hash/parse-hash.js";
import type {
    CrumbType,
    NavigationType,
    ViewType,
} from "./create-navigation.type.js";

/**
 * Finds the ways through a map: what an address shows, the steps that lead to
 * it, and where a node leads.
 */
export function createNavigation(
    graph: GraphType,
    members: ReadonlyMap<string, MemberType>,
): NavigationType {
    const listCrumbs = (id: string): CrumbType[] => {
        const home = members.get(id);

        return home === undefined
            ? [{ id: graph.project.root, label: graph.project.name }]
            : [...listCrumbs(home.layer), { id, label: home.node.label }];
    };

    return {
        readAddress: (hash): ViewType => {
            const place = parseHash(hash) ?? { layer: graph.project.root };
            const id = place.layer;

            if (!Object.hasOwn(graph.layers, id)) {
                return { kind: "unknown", id };
            }

            const origin =
                place.from !== undefined &&
                Object.hasOwn(graph.layers, place.from)
                    ? listCrumbs(place.from).at(-1)
                    : undefined;

            return {
                kind: "layer",
                id,
                crumbs: listCrumbs(id),
                ...(origin === undefined ? {} : { origin }),
                ...(place.node === undefined ? {} : { node: place.node }),
            };
        },
        goInside: (node, currentLayer): string | undefined => {
            const id = node.layer ?? node.id;
            // A function nothing calls and that calls nothing has a layer with only itself.
            const hasContent = graph.layers[id]?.nodes.some(
                (inner) => inner.opener !== true,
            );
            if (id === currentLayer || hasContent !== true) {
                return undefined;
            }

            return formatHash({
                layer: id,
                ...(node.ghost === true ? { from: currentLayer } : {}),
            });
        },
    };
}
