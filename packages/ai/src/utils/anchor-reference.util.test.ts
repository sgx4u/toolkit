import { describe, expect, it } from "vitest";
import { rewriteAnchorReferences } from "./anchor-reference.util.js";

describe("rewriteAnchorReferences", () => {
    it("points a $ref to an anchor at the schema that declares it", () => {
        const schema = {
            properties: { a: { $ref: "#node" }, b: { $ref: "#other" } },
            $defs: { "x/y": { $anchor: "node" } },
        };
        rewriteAnchorReferences(schema);
        expect(schema.properties).toEqual({
            a: { $ref: "#/$defs/x~1y" },
            b: { $ref: "#other" },
        });
    });
});
