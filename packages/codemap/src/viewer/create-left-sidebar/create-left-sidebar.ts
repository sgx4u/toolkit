import { KIND_LABELS } from "../../constants/kind-labels.constants.js";
import type {
    GraphLayerType,
    GraphNodeType,
} from "../../graph/build-graph/build-graph.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { createElement } from "../create-element/create-element.js";
import type { SearchType } from "../create-search/create-search.type.js";
import type { LayerFilterType } from "../filter-layer/filter-layer.type.js";
import type { LeftSidebarType } from "./create-left-sidebar.type.js";

/** A longer list would not be read. */
const MAXIMUM_SHOWN_RESULTS = 50;

/**
 * Builds the search, the legend with a checkbox per group, the **Needs
 * attention** switch and the numbers of the current layer.
 */
export function createLeftSidebar(options: {
    container: HTMLElement;
    search: SearchType;
    colours: ReadonlyMap<string, string>;
    findNodeAddress: (nodeId: string) => string | undefined;
    open: (address: string) => void;
    onFilter: (filter: LayerFilterType) => void;
}): LeftSidebarType {
    const { container, colours, onFilter } = options;
    const layerPart = createElement("div");
    container.replaceChildren(createSearchForm(options), layerPart);

    let layer: GraphLayerType = { nodes: [], edges: [] };
    let hiddenGroups = new Set<string>();
    let onlyAttention = false;

    const render = (): void => {
        layerPart.replaceChildren(
            renderAttentionSwitch(layer.nodes, onlyAttention, (isOn) => {
                onlyAttention = isOn;
                onFilter({ hiddenGroups, onlyAttention });
            }),
            renderLegend(layer.nodes, colours, (group, isShown) => {
                if (isShown) {
                    hiddenGroups.delete(group);
                } else {
                    hiddenGroups.add(group);
                }

                onFilter({ hiddenGroups, onlyAttention });
            }),
            createElement("p", { class: "quiet" }, describeLayer(layer)),
        );
        onFilter({ hiddenGroups, onlyAttention });
    };

    return {
        showLayer: (next): void => {
            layer = next;
            hiddenGroups = new Set();
            render();
        },
        showEverything: (): void => {
            hiddenGroups = new Set();
            onlyAttention = false;
            render();
        },
    };
}

/** Builds the search box, its result list and its message. */
function createSearchForm(options: {
    search: SearchType;
    findNodeAddress: (nodeId: string) => string | undefined;
    open: (address: string) => void;
}): HTMLElement {
    const { search, findNodeAddress, open } = options;
    const input = createElement("input", {
        type: "search",
        id: "search",
        autocomplete: "off",
        spellcheck: "false",
        placeholder: "Name, path or rule",
    });

    const message = createElement("p", { class: "quiet", role: "status" });
    const list = createElement("ul", { class: "results" });
    const form = createElement(
        "form",
        { role: "search" },
        createElement("label", { for: "search" }, "Search"),
        input,
        message,
        list,
    );

    input.addEventListener("input", () => {
        const results = search(input.value);
        message.textContent = describeResults(input.value, results.length);
        list.replaceChildren(
            ...results
                .slice(0, MAXIMUM_SHOWN_RESULTS)
                .map(({ id, kind, label }) =>
                    createElement(
                        "li",
                        {},
                        createElement(
                            "a",
                            { href: findNodeAddress(id) ?? "" },
                            label,
                        ),
                        " ",
                        createElement(
                            "span",
                            { class: "quiet" },
                            KIND_LABELS[kind],
                        ),
                        createElement(
                            "div",
                            { class: "quiet path" },
                            id.replace(/^dir:/u, ""),
                        ),
                    ),
                ),
        );
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const best = search(input.value)[0];
        const address = best && findNodeAddress(best.id);
        if (address !== undefined) {
            open(address);
        }
    });

    return form;
}

/** Says how many nodes a search found. */
function describeResults(query: string, count: number): string {
    if (query.trim() === "") {
        return "";
    }
    if (count === 0) {
        return `Nothing matches “${query.trim()}”.`;
    }

    const found = countOf(count, "match", "matches");

    return count > MAXIMUM_SHOWN_RESULTS
        ? `${found}, the best ${MAXIMUM_SHOWN_RESULTS} are shown.`
        : `${found}. Enter opens the first.`;
}

/** Builds the **Needs attention** checkbox, disabled when no node does. */
function renderAttentionSwitch(
    nodes: readonly GraphNodeType[],
    isOn: boolean,
    onChange: (isOn: boolean) => void,
): HTMLElement {
    const count = countAttention(nodes);

    return createCheckbox({
        isChecked: isOn && count > 0,
        isDisabled: count === 0,
        content: [`Needs attention (${count})`],
        onChange,
    });
}

/** Builds the list of groups, each with its colour and a checkbox. */
function renderLegend(
    nodes: readonly GraphNodeType[],
    colours: ReadonlyMap<string, string>,
    onChange: (group: string, isShown: boolean) => void,
): HTMLElement {
    const counts = new Map<string, number>();
    for (const { group } of nodes) {
        counts.set(group, (counts.get(group) ?? 0) + 1);
    }

    return createElement(
        "fieldset",
        {},
        createElement("legend", {}, "Groups"),
        ...[...counts]
            .sort(([left], [right]) => compareCodeUnits(left, right))
            .map(([group, count]) => {
                const swatch = createElement("span", { class: "swatch" });
                swatch.style.background = colours.get(group) ?? "";

                return createCheckbox({
                    isChecked: true,
                    content: [swatch, `${group} (${count})`],
                    onChange: (isShown) => {
                        onChange(group, isShown);
                    },
                });
            }),
    );
}

/** How many nodes have a note that is missing or stale. */
function countAttention(nodes: readonly GraphNodeType[]): number {
    return nodes.filter((node) => node.attention !== undefined).length;
}

/** Builds a checkbox inside its label. */
function createCheckbox(options: {
    isChecked: boolean;
    isDisabled?: boolean;
    content: readonly (Node | string)[];
    onChange: (isChecked: boolean) => void;
}): HTMLElement {
    const box = createElement("input", { type: "checkbox" });
    box.checked = options.isChecked;
    box.disabled = options.isDisabled ?? false;

    box.addEventListener("change", () => {
        options.onChange(box.checked);
    });

    return createElement(
        "label",
        { class: "check" },
        box,
        ...options.content.map((item) =>
            typeof item === "string" ? createElement("span", {}, item) : item,
        ),
    );
}

/** The numbers of a layer, in one line. */
function describeLayer({ nodes, edges }: GraphLayerType): string {
    const attention = countAttention(nodes);

    return [
        countOf(nodes.length, "node", "nodes"),
        countOf(edges.length, "edge", "edges"),
        attention === 0
            ? "nothing needs attention"
            : countOf(attention, "needs attention", "need attention"),
    ].join(" · ");
}

/** A number with its noun in the singular or plural. */
function countOf(count: number, one: string, many: string): string {
    return `${count} ${count === 1 ? one : many}`;
}
