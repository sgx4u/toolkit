import cytoscape from "cytoscape";
import type { Core, NodeDefinition } from "cytoscape";
import type {
    PositionedLayerType,
    PositionedNodeType,
} from "../../graph/layout-graph/layout-graph.type.js";
import { assignGroupColours } from "../assign-group-colours/assign-group-colours.js";
import { drawNodeCard } from "../draw-node-card/draw-node-card.js";
import { createCanvasStyle } from "../create-canvas-style/create-canvas-style.js";

/** A layer with one node should not fill the screen with it. */
const MAXIMUM_START_ZOOM = 1.1;

/** Draws one layer, each node at the position stored in the map. */
export function renderLayer(
    container: HTMLElement | undefined,
    layer: PositionedLayerType,
    colours: ReadonlyMap<string, string> = assignGroupColours([
        layer.nodes.map((node) => node.group),
    ]),
): Core {
    const core = cytoscape({
        ...(container === undefined
            ? { headless: true }
            : { container, style: createCanvasStyle() }),
        elements: {
            nodes: layer.nodes.map((node) => toElement(node, colours)),
            edges: layer.edges.map((edge) => ({
                data: {
                    id: `${edge.from} ${edge.rel} ${edge.to}`,
                    source: edge.from,
                    target: edge.to,
                    rel: edge.rel,
                    count: edge.count,
                },
            })),
        },
        layout: { name: "preset", padding: 48 },
        minZoom: 0.05,
        maxZoom: 3,
        boxSelectionEnabled: false,
        autoungrabify: true,
    });

    if (core.zoom() > MAXIMUM_START_ZOOM) {
        core.zoom(MAXIMUM_START_ZOOM);
        core.center();
    }

    return core;
}

/** A node with its colour, card and position, as Cytoscape takes it. */
function toElement(
    { x, y, ...node }: PositionedNodeType,
    colours: ReadonlyMap<string, string>,
): NodeDefinition {
    return {
        data: {
            ...node,
            colour: colours.get(node.group) ?? "",
            card: drawNodeCard(node),
        },
        position: { x, y },
    };
}
