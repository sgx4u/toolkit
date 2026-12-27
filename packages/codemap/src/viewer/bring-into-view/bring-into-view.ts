import type { Core, NodeSingular } from "cytoscape";

/** Moves the canvas to a node whose centre is outside it. */
export function bringIntoView(core: Core, node: NodeSingular): void {
    const { x1, x2, y1, y2 } = core.extent();
    const { x, y } = node.position();
    if (x < x1 || x > x2 || y < y1 || y > y2) {
        core.center(node);
    }
}
