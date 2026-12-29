import type { Core, NodeSingular } from "cytoscape";
import { KIND_LABELS } from "../../constants/kind-labels.constants.js";
import type { GraphNodeKindType } from "../../graph/build-graph/build-graph.type.js";
import { bringIntoView } from "../bring-into-view/bring-into-view.js";
import { createElement } from "../create-element/create-element.js";

/** Lets a keyboard reach the nodes of the canvas. */
export function createNodeFocus(options: {
    core: Core;
    container: HTMLElement;
    findAddress: (nodeId: string) => string | undefined;
    open: (address: string) => void;
}): void {
    const { core, container, findAddress, open } = options;

    const layer = createElement("div", { class: "node-focus" });
    const buttons = new Map<string, HTMLButtonElement>();

    for (const node of core.nodes()) {
        const button = createElement("button", {
            type: "button",
            tabindex: "-1",
            "aria-pressed": "false",
            "aria-label": `${String(node.data("label"))}, ${
                KIND_LABELS[node.data("kind") as GraphNodeKindType]
            }`,
        });
        button.addEventListener("click", () => {
            activate(node);
        });
        button.addEventListener("keydown", (event) => {
            moveFocus(event, node.id());
        });
        button.addEventListener("focus", () => {
            bringIntoView(core, node);
        });
        buttons.set(node.id(), button);
        layer.append(button);
    }

    container.append(layer);

    const visibleIds = (): string[] =>
        core
            .nodes()
            .filter((node) => !node.hasClass("hidden"))
            .map((node) => node.id());

    /** Selects a node, or goes inside when it is selected already. */
    function activate(node: NodeSingular): void {
        const address = node.selected() ? findAddress(node.id()) : undefined;
        if (address === undefined) {
            core.$(":selected").unselect();
            node.select();
        } else {
            open(address);
        }
    }

    /** Moves the focus with the arrow keys, Home and End. */
    function moveFocus(event: KeyboardEvent, from: string): void {
        const ids = visibleIds();
        const at = ids.indexOf(from);
        const target =
            event.key === "ArrowRight" || event.key === "ArrowDown"
                ? ids[Math.min(at + 1, ids.length - 1)]
                : event.key === "ArrowLeft" || event.key === "ArrowUp"
                  ? ids[Math.max(at - 1, 0)]
                  : event.key === "Home"
                    ? ids[0]
                    : event.key === "End"
                      ? ids.at(-1)
                      : undefined;
        if (target !== undefined) {
            event.preventDefault();
            makeTabStop(target);
            buttons.get(target)?.focus({ preventScroll: true });
        }
    }

    /** Puts one button in the Tab order, and takes every other out. */
    function makeTabStop(id: string | undefined): void {
        for (const [other, button] of buttons) {
            button.tabIndex = other === id ? 0 : -1;
        }
    }

    /** Puts each button over its node. */
    function place(): void {
        for (const node of core.nodes()) {
            const button = buttons.get(node.id());
            if (button === undefined) {
                continue;
            }

            const { x, y } = node.renderedPosition();
            button.hidden = node.hasClass("hidden");
            button.style.left = `${x}px`;
            button.style.top = `${y}px`;
            button.style.width = `${node.renderedWidth()}px`;
            button.style.height = `${node.renderedHeight()}px`;
        }
    }

    /** Follows the selection and the filter. */
    function sync(): void {
        const selected = core.$("node:selected").nodes().first();
        for (const [id, button] of buttons) {
            button.setAttribute(
                "aria-pressed",
                String(!selected.empty() && selected.id() === id),
            );
        }

        const stop =
            selected.empty() || selected.hasClass("hidden")
                ? visibleIds()[0]
                : selected.id();
        makeTabStop(stop);
        place();
    }

    core.on("select unselect class", "node", sync);
    core.on("pan zoom resize", place);
    sync();
}
