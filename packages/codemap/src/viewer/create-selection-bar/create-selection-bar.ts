import type { Core, NodeSingular } from "cytoscape";
import { createElement } from "../create-element/create-element.js";

/**
 * Shows a small bar over the selected node with its **Go inside** link, and
 * keeps it there while the canvas moves.
 */
export function createSelectionBar(options: {
    core: Core;
    container: HTMLElement;
    findAddress: (nodeId: string) => string | undefined;
    open: (address: string) => void;
}): void {
    const { core, container, findAddress, open } = options;
    let bar: HTMLElement | undefined;

    const place = (): void => {
        const node = core.$("node:selected").nodes().first();
        if (bar === undefined || node.empty()) {
            return;
        }

        const { x, y } = node.renderedPosition();
        const top = y - node.renderedHeight() / 2;
        bar.style.left = `${x}px`;
        bar.style.top = `${top}px`;
    };

    const update = (): void => {
        bar?.remove();
        bar = undefined;
        const node = core.$("node:selected").nodes().first();
        const address = node.empty() ? undefined : findAddress(node.id());
        if (address !== undefined) {
            bar = createElement(
                "div",
                { class: "selection-bar" },
                createElement("a", { href: address }, "Go inside"),
            );
            container.append(bar);
            place();
        }
    };

    core.on("select unselect", "node", update);
    core.on("pan zoom resize", place);
    core.on("dbltap", "node", (event) => {
        const address = findAddress((event.target as NodeSingular).id());
        if (address !== undefined) {
            open(address);
        }
    });
}
