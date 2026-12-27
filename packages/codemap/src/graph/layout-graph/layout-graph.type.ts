import type {
    GraphLayerType,
    GraphNodeType,
    GraphType,
} from "../build-graph/build-graph.type.js";

/** A node with the centre it is drawn at, in whole numbers. */
export type PositionedNodeType = GraphNodeType & { x: number; y: number };

/** A layer whose nodes all have a position. */
export type PositionedLayerType = Omit<GraphLayerType, "nodes"> & {
    nodes: PositionedNodeType[];
};

/** The whole map, ready to draw. */
export type PositionedGraphType = Omit<GraphType, "layers"> & {
    layers: Record<string, PositionedLayerType>;
};
