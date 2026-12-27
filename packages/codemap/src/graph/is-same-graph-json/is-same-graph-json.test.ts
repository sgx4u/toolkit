import { describe, expect, it } from "vitest";
import type { GraphType } from "../build-graph/build-graph.type.js";
import { formatGraphJson } from "../format-graph-json/format-graph-json.js";
import { layoutGraph } from "../layout-graph/layout-graph.js";
import { isSameGraphJson } from "./is-same-graph-json.js";

const graph: GraphType = {
    project: { name: "shelf", root: "project:root" },
    layers: {
        "project:root": {
            nodes: [
                { id: "pkg:api", kind: "package", label: "api", group: "" },
                { id: "pkg:web", kind: "package", label: "web", group: "" },
            ],
            edges: [],
        },
    },
};
const inputsHash = "0123456789ab";
const committed = formatGraphJson({ graph: layoutGraph(graph), inputsHash });

const isSame = (text: string): boolean =>
    isSameGraphJson({ committed: text, graph, inputsHash });

describe("isSameGraphJson", () => {
    it("accepts the built file, and one whose positions were rounded differently", () => {
        expect(isSame(committed)).toBe(true);
        expect(isSame(committed.replace(/"y": -?\d+/u, '"y": 7'))).toBe(true);
    });

    it.each([
        ["text that is not JSON", "{"],
        ["another inputs hash", committed.replace(inputsHash, "ba9876543210")],
        ["another label", committed.replace('"label": "web"', '"label": "x"')],
        ["a node without a position", committed.replace(/\t*"x": .*\n/u, "")],
        ["a fractional position", committed.replace(/"x": -?\d+/u, '"x": 1.5')],
        ["another format", committed.replaceAll("\t", "  ")],
    ])("refuses %s", (_name, text) => {
        expect(text).not.toBe(committed);
        expect(isSame(text)).toBe(false);
    });
});
