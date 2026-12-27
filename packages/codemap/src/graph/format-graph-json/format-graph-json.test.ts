import { expect, it } from "vitest";
import { formatGraphJson } from "./format-graph-json.js";

it("sorts the keys at every depth, indents with tabs and ends in one newline", () => {
    const text = formatGraphJson({
        inputsHash: "0123456789ab",
        graph: {
            project: { root: "project:root", name: "shelf" },
            layers: {
                "project:root": {
                    nodes: [
                        {
                            label: "api",
                            group: "",
                            kind: "package",
                            id: "pkg:api",
                            y: 2,
                            x: 1,
                        },
                    ],
                    edges: [],
                },
            },
        },
    });

    expect(text).toBe(
        `{
	"generatedBy": "@sgx4u/codemap",
	"inputsHash": "0123456789ab",
	"layers": {
		"project:root": {
			"edges": [],
			"nodes": [
				{
					"group": "",
					"id": "pkg:api",
					"kind": "package",
					"label": "api",
					"x": 1,
					"y": 2
				}
			]
		}
	},
	"project": {
		"name": "shelf",
		"root": "project:root"
	},
	"schema": 1
}
`,
    );
});
