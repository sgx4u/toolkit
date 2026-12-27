// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
    GraphLayerType,
    GraphNodeType,
} from "../../graph/build-graph/build-graph.type.js";
import { createSearch } from "../create-search/create-search.js";
import type { LayerFilterType } from "../filter-layer/filter-layer.type.js";
import { createLeftSidebar } from "./create-left-sidebar.js";
import type { LeftSidebarType } from "./create-left-sidebar.type.js";

function createNode(
    id: string,
    note: Partial<GraphNodeType> = {},
): GraphNodeType {
    return { id, kind: "file", label: id, group: "a", ...note };
}

const layer: GraphLayerType = {
    nodes: [
        createNode("one", { attention: "missing" }),
        createNode("two", { rules: ["Sorts by age."] }),
        createNode("three", { group: "b" }),
    ],
    edges: [{ from: "one", to: "two", rel: "imports", count: 1 }],
};
const open = vi.fn<(address: string) => void>();
const onFilter = vi.fn<(filter: LayerFilterType) => void>();
let container: HTMLElement;
let sidebar: LeftSidebarType;

beforeEach(() => {
    open.mockClear();
    onFilter.mockClear();
    container = document.createElement("div");
    document.body.replaceChildren(container);
    sidebar = createLeftSidebar({
        container,
        search: createSearch([
            ...layer.nodes,
            ...Array.from({ length: 60 }, (_, index) =>
                createNode(`many${index}`),
            ),
        ]),
        colours: new Map([["a", "#ff0000"]]),
        findNodeAddress: (id) => `#layer&node=${id}`,
        open,
        onFilter,
    });
    sidebar.showLayer(layer);
});

function find<Found extends Element>(selector: string): Found {
    const element = container.querySelector<Found>(selector);
    if (element === null) {
        throw new Error(`no ${selector}`);
    }
    return element;
}

function type(query: string): void {
    const input = find<HTMLInputElement>("#search");
    input.value = query;
    input.dispatchEvent(new Event("input"));
}

function toggle(index: number): LayerFilterType {
    container
        .querySelectorAll<HTMLInputElement>("input[type=checkbox]")
        [index]?.click();
    return onFilter.mock.lastCall?.[0] as LayerFilterType;
}

describe("createLeftSidebar", () => {
    it("lists what a search finds with its path, and Enter opens the first", () => {
        type("age");
        expect(find("[role=status]").textContent).toBe(
            "1 match. Enter opens the first.",
        );
        expect(find(".results a").getAttribute("href")).toBe("#layer&node=two");
        expect(find(".results .path").textContent).toBe("two");

        find("form").dispatchEvent(new Event("submit", { cancelable: true }));
        expect(open).toHaveBeenCalledWith("#layer&node=two");
    });

    it("says when nothing matches, and how many matches are not shown", () => {
        type("nowhere");
        expect(find("[role=status]").textContent).toBe(
            "Nothing matches “nowhere”.",
        );

        find("form").dispatchEvent(new Event("submit", { cancelable: true }));
        expect(open).not.toHaveBeenCalled();

        type("many");
        expect(find("[role=status]").textContent).toBe(
            "60 matches, the best 50 are shown.",
        );
        expect(container.querySelectorAll(".results li")).toHaveLength(50);

        type("");
        expect(find("[role=status]").textContent).toBe("");
    });

    it("filters by group and by attention, and shows the layer's numbers", () => {
        expect(
            [...container.querySelectorAll(".check")].map(
                ({ textContent }) => textContent,
            ),
        ).toEqual(["Needs attention (1)", "a (2)", "b (1)"]);
        expect(container.textContent).toContain(
            "3 nodes · 1 edge · 1 needs attention",
        );
        expect([...toggle(1).hiddenGroups]).toEqual(["a"]);
        expect([...toggle(1).hiddenGroups]).toEqual([]);
        expect(toggle(0).onlyAttention).toBe(true);

        sidebar.showEverything();
        expect(onFilter.mock.lastCall?.[0].onlyAttention).toBe(false);
    });

    it("switches the attention filter off where nothing needs it", () => {
        sidebar.showLayer({ nodes: [createNode("fine")], edges: [] });
        const box = find<HTMLInputElement>("input[type=checkbox]");
        expect(box.disabled).toBe(true);
        expect(container.textContent).toContain("nothing needs attention");
    });
});
