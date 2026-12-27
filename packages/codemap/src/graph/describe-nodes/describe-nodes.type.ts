import type { GraphNodeType } from "../build-graph/build-graph.type.js";

/** A node with its note and facts, before its colour group is known. */
export type NodeDescriptionType = Omit<GraphNodeType, "group">;
