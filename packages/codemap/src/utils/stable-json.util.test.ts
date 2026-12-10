import { describe, expect, it } from "vitest";
import { toStableJson } from "./stable-json.util.js";

describe("toStableJson", () => {
    it("sorts keys at every depth by code unit and keeps array order", () => {
        expect(
            toStableJson({
                b: 1,
                a: [{ z: 1, Z: 2 }, 3],
                B: { y: null, x: true },
            }),
        ).toBe('{"B":{"x":true,"y":null},"a":[{"Z":2,"z":1},3],"b":1}');
    });

    it("gives the same text whatever order the keys were added in", () => {
        expect(toStableJson({ first: 1, second: 2 })).toBe(
            toStableJson({ second: 2, first: 1 }),
        );
    });

    it("indents with the given string and drops undefined values", () => {
        expect(toStableJson({ b: undefined, a: [1] }, "\t")).toBe(
            '{\n\t"a": [\n\t\t1\n\t]\n}',
        );
    });
});
