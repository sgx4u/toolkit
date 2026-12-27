import { describe, expect, it } from "vitest";
import type { UsageGraphType } from "../usage-graph/usage-graph.type.js";
import { listDefaultAliases } from "./list-default-aliases.js";

describe("listDefaultAliases", () => {
    it("names a default export and its members by the declared name", () => {
        const graph = {
            nodes: new Map([
                ["a.ts#default", { file: "a.ts", declaredName: "Button" }],
                ["a.ts#other", { file: "a.ts" }],
            ]),
            declarations: new Map([
                ["a.ts", ["a.ts#default", "a.ts#default.render", "a.ts#other"]],
            ]),
        } as unknown as UsageGraphType;

        expect([...listDefaultAliases(graph)]).toEqual([
            ["a.ts#Button", "a.ts#default"],
            ["a.ts#Button.render", "a.ts#default.render"],
        ]);
    });
});
