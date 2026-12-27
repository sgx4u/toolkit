import type { StylesheetJson } from "cytoscape";
import {
    GRAPH_NODE_HEIGHT,
    GRAPH_NODE_WIDTH,
} from "../../constants/graph.constants.js";

/** The look of the canvas. */
export function createCanvasStyle(): StylesheetJson {
    return [
        {
            selector: "node",
            style: {
                shape: "round-rectangle",
                width: GRAPH_NODE_WIDTH,
                height: GRAPH_NODE_HEIGHT,
                "background-color": "#1b2027",
                "border-width": 2,
                "border-color": "data(colour)",
                "background-image": "data(card)",
                "background-fit": "cover",
            },
        },
        {
            selector: "node[?ghost]",
            style: { "border-style": "dashed", opacity: 0.65 },
        },
        { selector: "node.hidden", style: { display: "none" } },
        { selector: "node[?opener]", style: { "border-width": 4 } },
        {
            selector: "node:selected",
            style: {
                "background-color": "#2a3442",
                opacity: 1,
                "outline-width": 3,
                "outline-color": "#e6e9ee",
                "outline-offset": 3,
            },
        },
        {
            selector: "edge",
            style: {
                width: 1.5,
                "line-color": "#566070",
                "curve-style": "bezier",
                "target-arrow-shape": "triangle",
                "target-arrow-color": "#566070",
                "arrow-scale": 1.1,
            },
        },
    ];
}
