import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";

/** A node with its note and facts, and the one layer it is a member of. */
export type MemberType = { node: GraphNodeType; layer: string };
