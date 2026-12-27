import { describe, expect, it } from "vitest";
import { isValidJsonPatch } from "./is-valid-json-patch.js";

describe("isValidJsonPatch", () => {
    it.each([
        [[], true],
        [[{ op: "add", path: "/a", value: 1 }], true],
        [[{ op: "remove", path: "" }], true],
        [[{ op: "move", from: "/a", path: "/b", extra: 1 }], true],
        [[{ op: "add", path: "/a" }], false],
        [[{ op: "copy", path: "/a" }], false],
        [[{ op: "remove", path: "a" }], false],
        [[{ op: "nope", path: "/a" }], false],
        [[null], false],
        [{}, false],
        ["[]", false],
    ])("checks %j", (value, expected) => {
        expect(isValidJsonPatch(value)).toBe(expected);
    });
});
