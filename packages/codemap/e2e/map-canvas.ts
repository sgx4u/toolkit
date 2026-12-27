import type { Page } from "@playwright/test";

/** A node as the canvas draws it, with its centre in the window. */
type DrawnNodeType = { id: string; x: number; y: number };

/** The part of Cytoscape this test reads. */
type CytoscapeType = {
    nodes: () => {
        map: <Value>(
            read: (node: {
                id: () => string;
                renderedPosition: () => { x: number; y: number };
            }) => Value,
        ) => Value[];
    };
};

/**
 * Lists the nodes on the canvas.
 *
 * The map is one canvas, so its nodes are not elements of the page.
 * Cytoscape keeps its instance on the element it draws in, and that says
 * which nodes there are and where.
 *
 * @param page - The open page.
 * @returns Each node's id and centre.
 */
export async function listDrawnNodes(page: Page): Promise<DrawnNodeType[]> {
    return page.locator("#canvas").evaluate((element) => {
        const box = element.getBoundingClientRect();
        const { cy } = (element as unknown as { _cyreg: { cy: CytoscapeType } })
            ._cyreg;
        return cy.nodes().map((node) => {
            const { x, y } = node.renderedPosition();
            return { id: node.id(), x: box.x + x, y: box.y + y };
        });
    });
}

/**
 * Double-clicks a node, as a reader does to go inside it.
 *
 * @param page - The open page.
 * @param id - The node's id.
 */
export async function openNode(page: Page, id: string): Promise<void> {
    const node = (await listDrawnNodes(page)).find((item) => item.id === id);
    if (node === undefined) {
        throw new Error(`The canvas does not draw the node "${id}".`);
    }
    await page.mouse.dblclick(node.x, node.y);
}
