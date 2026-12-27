import type { GraphLayerType } from "../../graph/build-graph/build-graph.type.js";

/** The left sidebar below the breadcrumb. */
export type LeftSidebarType = {
    /** Shows the legend and the numbers of a layer, with every group visible. */
    showLayer: (layer: GraphLayerType) => void;

    /** Switches every filter off, for a link to a node the filters hide. */
    showEverything: () => void;
};
