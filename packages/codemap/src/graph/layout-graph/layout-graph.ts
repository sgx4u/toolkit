import cytoscape from "cytoscape";
import fcose from "cytoscape-fcose";
import type { FcoseLayoutOptions } from "cytoscape-fcose";
import {
    GRAPH_NODE_HEIGHT,
    GRAPH_NODE_WIDTH,
} from "../../constants/graph.constants.js";
import type {
    GraphLayerType,
    GraphType,
} from "../build-graph/build-graph.type.js";
import { separateNodes } from "../separate-nodes/separate-nodes.js";
import type { PointType } from "../separate-nodes/separate-nodes.type.js";
import type {
    PositionedGraphType,
    PositionedLayerType,
} from "./layout-graph.type.js";

/** The free space kept around a node. */
const NODE_GAP = 40;

/**
 * How far the forces' picture is drawn together before cards are pushed apart.
 * fcose leaves room a small web does not need, and the page then shows every
 * card too small to read.
 */
const TIGHTEN = 0.6;

/** Forces that suit cards of this size. */
const LAYOUT_OPTIONS = {
    name: "fcose",
    quality: "default",
    randomize: false,
    animate: false,
    fit: false,
    idealEdgeLength: () => 200,
    nodeRepulsion: () => 60_000,
} satisfies FcoseLayoutOptions;

/** The turn that spreads any number of steps evenly around a circle, in radians. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

let isLayoutRegistered = false;

/**
 * Gives every node of every layer a position, so the page never has to lay
 * anything out and the map looks the same on every visit.
 */
export function layoutGraph(graph: GraphType): PositionedGraphType {
    if (!isLayoutRegistered) {
        cytoscape.use(fcose);
        isLayoutRegistered = true;
    }

    return {
        ...graph,
        layers: Object.fromEntries(
            Object.entries(graph.layers).map(([id, layer]) => [
                id,
                layoutLayer(layer),
            ]),
        ),
    };
}

/** Places the nodes of one layer. */
function layoutLayer(layer: GraphLayerType): PositionedLayerType {
    const points = centrePoints(
        separateNodes(
            runForces(layer).map(({ x, y }) => ({
                x: x * TIGHTEN,
                y: y * TIGHTEN,
            })),
            {
                width: GRAPH_NODE_WIDTH + NODE_GAP,
                height: GRAPH_NODE_HEIGHT + NODE_GAP,
            },
        ),
    );

    return {
        ...layer,
        nodes: layer.nodes.map((node, index) => ({
            ...node,
            ...(points[index] ?? { x: 0, y: 0 }),
        })),
    };
}

/** Runs fcose on one layer and reads each node's centre, in the layer's order. */
function runForces({ nodes, edges }: GraphLayerType): PointType[] {
    const core = cytoscape({
        headless: true,
        styleEnabled: true,
        // Without it, Cytoscape first puts the nodes on a grid and the start below is lost.
        layout: { name: "preset" },
        style: [
            {
                selector: "node",
                style: {
                    width: GRAPH_NODE_WIDTH,
                    height: GRAPH_NODE_HEIGHT,
                    shape: "round-rectangle",
                },
            },
        ],
        elements: {
            nodes: nodes.map((node, index) => ({
                data: { id: node.id },
                position: createStart(index, nodes.length),
            })),
            edges: edges.map((edge, index) => ({
                // Node ids never start with a space, so an edge cannot take one's id.
                data: { id: ` ${index}`, source: edge.from, target: edge.to },
            })),
        },
    });

    try {
        core.layout(LAYOUT_OPTIONS).run();
        return nodes.map((node) => ({
            ...core.getElementById(node.id).position(),
        }));
    } finally {
        // A styled core keeps a timer alive, which would keep the process running.
        core.destroy();
    }
}

/** A place on a ring large enough for every node. */
function createStart(index: number, count: number): PointType {
    const radius = (count * GRAPH_NODE_WIDTH) / Math.PI;
    const angle = index * GOLDEN_ANGLE;

    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

/** Moves the points so their box is centred on zero, in whole numbers. */
function centrePoints(points: readonly PointType[]): PointType[] {
    const findMiddle = (values: number[]): number => {
        let low = Infinity;
        let high = -Infinity;
        for (const value of values) {
            low = Math.min(low, value);
            high = Math.max(high, value);
        }

        return (low + high) / 2;
    };

    const middleX = findMiddle(points.map((point) => point.x));
    const middleY = findMiddle(points.map((point) => point.y));

    return points.map(({ x, y }) => ({
        // Adding zero turns -0 into 0.
        x: Math.round(x - middleX) + 0,
        y: Math.round(y - middleY) + 0,
    }));
}
