import type { Core } from "cytoscape";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import type {
    PositionedGraphType,
    PositionedLayerType,
} from "../../graph/layout-graph/layout-graph.type.js";
import { assignGroupColours } from "../assign-group-colours/assign-group-colours.js";
import { bringIntoView } from "../bring-into-view/bring-into-view.js";
import { createDetails } from "../create-details/create-details.js";
import { createElement } from "../create-element/create-element.js";
import { createLeftSidebar } from "../create-left-sidebar/create-left-sidebar.js";
import { createNodeFocus } from "../create-node-focus/create-node-focus.js";
import { createNavigation } from "../create-navigation/create-navigation.js";
import { createSearch } from "../create-search/create-search.js";
import { createSelectionBar } from "../create-selection-bar/create-selection-bar.js";
import { filterLayer } from "../filter-layer/filter-layer.js";
import { indexMembers } from "../index-members/index-members.js";
import { listUses } from "../list-uses/list-uses.js";
import { formatHash, parseHash } from "../parse-hash/parse-hash.js";
import { renderBreadcrumb } from "../render-breadcrumb/render-breadcrumb.js";
import { renderDetails } from "../render-details/render-details.js";
import { renderLayer } from "../render-layer/render-layer.js";

/**
 * Starts the page: reads the map from the `graph-data` element, shows the layer
 * and the node the address names, and follows every later change of the
 * address.
 * @throws {Error} When the page lacks one of its elements.
 */
export function startViewer(page: Window): void {
    const graph = JSON.parse(
        findElement(page, "graph-data").textContent,
    ) as PositionedGraphType;

    const canvas = findElement(page, "canvas");
    const breadcrumb = findElement(page, "breadcrumb");
    const details = findElement(page, "right-sidebar");

    const colours = assignGroupColours(
        Object.values(graph.layers).map((layer) =>
            layer.nodes.map((node) => node.group),
        ),
    );
    const members = indexMembers(graph);
    const navigation = createNavigation(graph, members);
    let drawn:
        { core: Core; layerId: string; layer: PositionedLayerType } | undefined;

    const findNode = (id: string, layerId: string): GraphNodeType | undefined =>
        graph.layers[layerId]?.nodes.find((node) => node.id === id);

    const findInsideAddress = (
        id: string,
        layerId: string,
    ): string | undefined => {
        const node = findNode(id, layerId);

        return node && navigation.goInside(node, layerId);
    };

    /** The address that selects a node: in this layer when it is here, else where it belongs. */
    const findNodeAddress = (
        id: string,
        layerId: string,
    ): string | undefined => {
        const layer =
            findNode(id, layerId) === undefined
                ? members.get(id)?.layer
                : layerId;

        return layer === undefined
            ? undefined
            : formatHash({ layer, node: id });
    };

    /** Shows the selected node. */
    const showDetails = (layerId: string, selectedId?: string): void => {
        const id = selectedId ?? layerId;
        const node = members.get(id)?.node ?? findNode(id, layerId);
        details.replaceChildren(
            node === undefined
                ? createElement(
                      "p",
                      { class: "quiet" },
                      "Select a node to see what it does.",
                  )
                : renderDetails(
                      createDetails(node, listUses({ graph, members, id })),
                      {
                          insideAddress:
                              selectedId === undefined
                                  ? undefined
                                  : findInsideAddress(id, layerId),
                          findNodeAddress: (other) =>
                              findNodeAddress(other, layerId),
                      },
                  ),
        );

        details.scrollTop = 0;
    };

    const open = (address: string): void => {
        page.location.hash = address;
    };

    const sidebar = createLeftSidebar({
        container: findElement(page, "find"),
        search: createSearch([...members.values()].map(({ node }) => node)),
        colours,
        findNodeAddress: (id) =>
            findNodeAddress(id, drawn?.layerId ?? graph.project.root),
        open,
        onFilter: (filter) => {
            if (drawn !== undefined) {
                hideNodes(drawn.core, filterLayer(drawn.layer, filter));
            }
        },
    });

    const draw = (layerId: string, layer: PositionedLayerType): Core => {
        const core = renderLayer(canvas, layer, colours);

        createSelectionBar({
            core,
            container: canvas,
            findAddress: (id) => findInsideAddress(id, layerId),
            open,
        });

        createNodeFocus({
            core,
            container: canvas,
            findAddress: (id) => findInsideAddress(id, layerId),
            open,
        });

        core.on("select unselect", "node", () => {
            const id = findSelectedId(core);
            const from = parseHash(page.location.hash)?.from;
            // A link can hold the selection, but it is not a step for Back.
            page.history.replaceState(
                null,
                "",
                formatHash({
                    layer: layerId,
                    ...(from === undefined ? {} : { from }),
                    ...(id === undefined ? {} : { node: id }),
                }),
            );
            showDetails(layerId, id);
        });

        return core;
    };

    const show = (): void => {
        const view = navigation.readAddress(page.location.hash);
        const layer = graph.layers[view.id];

        if (drawn?.layerId !== view.id) {
            drawn?.core.destroy();
            drawn = undefined;
            canvas.replaceChildren();
        }

        breadcrumb.replaceChildren();

        if (view.kind === "unknown" || layer === undefined) {
            details.replaceChildren();
            canvas.replaceChildren(renderUnknown(view.id, graph));
            return;
        }

        breadcrumb.append(renderBreadcrumb(view));

        if (drawn === undefined) {
            drawn = { core: draw(view.id, layer), layerId: view.id, layer };
            sidebar.showLayer(layer);
        }

        if (
            view.node !== undefined &&
            drawn.core.getElementById(view.node).hasClass("hidden")
        ) {
            sidebar.showEverything();
        }

        selectNode(drawn.core, view.node);
        showDetails(view.id, findSelectedId(drawn.core));
    };
    page.addEventListener("hashchange", show);
    show();
}

/** An element of the page, which must be there. */
function findElement(page: Window, id: string): HTMLElement {
    const element = page.document.getElementById(id);
    if (element === null) {
        throw new Error(`The page has no element with the id "${id}".`);
    }

    return element;
}

/** Hides every node that is not in the set. */
function hideNodes(core: Core, visible: ReadonlySet<string>): void {
    for (const node of core.nodes()) {
        const isHidden = !visible.has(node.id());
        node.toggleClass("hidden", isHidden);
        if (isHidden) {
            node.unselect();
        }
    }
}

/** The id of the selected node, when there is one. */
function findSelectedId(core: Core): string | undefined {
    const selected = core.$("node:selected").nodes().first();

    return selected.empty() ? undefined : selected.id();
}

/** What the canvas shows for an address the map does not have. */
function renderUnknown(id: string, graph: PositionedGraphType): HTMLElement {
    return createElement(
        "div",
        { class: "notice", role: "alert" },
        createElement("p", {}, `The map has no place called “${id}”.`),
        createElement(
            "p",
            { class: "quiet" },
            "It may have been renamed or removed since the link was made.",
        ),
        createElement(
            "a",
            { href: formatHash({ layer: graph.project.root }) },
            `Go to ${graph.project.name}`,
        ),
    );
}

/** Selects one node, and brings it into view when it is outside. */
function selectNode(core: Core, id: string | undefined): void {
    core.$(":selected").unselect();
    if (id === undefined) {
        return;
    }

    const node = core.getElementById(id);
    node.select();
    if (!node.empty()) {
        bringIntoView(core, node);
    }
}
