import type { Core, NodeSingular } from "cytoscape";
import { expect, it, vi } from "vitest";
import { bringIntoView } from "./bring-into-view.js";

it("moves the canvas only to a node whose centre is outside it", () => {
    const center = vi.fn();
    const core = {
        extent: () => ({ x1: 0, x2: 100, y1: 0, y2: 50 }),
        center,
    } as unknown as Core;
    const createNode = (x: number, y: number): NodeSingular =>
        ({ position: () => ({ x, y }) }) as unknown as NodeSingular;

    for (const [x, y] of [
        [50, 25],
        [0, 0],
        [100, 50],
    ] as const) {
        bringIntoView(core, createNode(x, y));
    }
    expect(center).not.toHaveBeenCalled();

    for (const [x, y] of [
        [-1, 25],
        [101, 25],
        [50, -1],
        [50, 51],
    ] as const) {
        const node = createNode(x, y);
        bringIntoView(core, node);
        expect(center).toHaveBeenLastCalledWith(node);
    }
    expect(center).toHaveBeenCalledTimes(4);
});
