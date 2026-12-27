import { describe, expect, it } from "vitest";
import { readPathPattern } from "./path-pattern.util.js";

describe("readPathPattern", () => {
    it("reads each kind of segment", () => {
        expect(
            readPathPattern({
                pattern: "/a:b//:c?/*",
                functionName: "f",
            }),
        ).toEqual([
            { kind: "static", value: "a:b" },
            { kind: "parameter", name: "c", isOptional: true },
            { kind: "wildcard" },
        ]);
    });

    it.each([
        "/:",
        "/:?",
        "/:1a",
        "/:id.json",
        "/:a/:a",
        "/*/a",
        "/a*",
        "/edit?",
        "/a?b=1",
        "/a#b",
        "https://a.com/:id",
    ])("refuses %j", (pattern) => {
        expect(() => readPathPattern({ pattern, functionName: "f" })).toThrow(
            `f: pattern must be a path such as /users/:id/:tab?/*, received ${pattern}`,
        );
    });
});
