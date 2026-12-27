import type { UsageRelationType } from "../usage-graph/usage-graph.type.js";

/** One node that depends on a target. */
export type ImpactType = {
    id: string;

    /** `1` for a direct use, `2` for a use of such a node, and so on. */
    distance: number;

    /** How it uses the node it was reached through. */
    rel: UsageRelationType;

    /** The node it uses on the shortest way to a target. */
    through: string;
};
