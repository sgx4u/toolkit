import type { GraphType } from "../../graph/build-graph/build-graph.type.js";
import type { MemberType } from "./index-members.type.js";

/** Finds every node in the layer it is a member of, where it carries its note and its facts. */
export function indexMembers(graph: GraphType): Map<string, MemberType> {
    const members = new Map<string, MemberType>();
    for (const [layer, { nodes }] of Object.entries(graph.layers)) {
        for (const node of nodes) {
            if (node.ghost !== true && node.opener !== true) {
                members.set(node.id, { node, layer });
            }
        }
    }

    return members;
}
