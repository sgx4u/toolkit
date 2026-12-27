import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";

/** One step of the way from the project to a layer. */
export type CrumbType = {
    /** The layer the step opens. */
    id: string;

    label: string;
};

/** What the page shows for an address. */
export type ViewType =
    | {
          kind: "layer";
          id: string;

          /** The way down, from the project to this layer. */
          crumbs: CrumbType[];

          /** The layer the visitor came from through a ghost node. */
          origin?: CrumbType;

          /** The selected node. */
          node?: string;
      }
    | {
          kind: "unknown";

          /** The id the address names, which the map does not have. */
          id: string;
      };

/** The ways through one map. */
export type NavigationType = {
    /** What to show for an address. */
    readAddress: (hash: string) => ViewType;

    /** The address behind a node's **Go inside**, or `undefined` when there is nothing inside it. */
    goInside: (node: GraphNodeType, currentLayer: string) => string | undefined;
};
