import { describe, expect, it } from "vitest";
import { diffObjects } from "../diff-objects/diff-objects.js";
import { revertObjectPatch } from "./revert-object-patch.js";

describe("revertObjectPatch", () => {
    it.each([
        [
            { a: 1, b: { c: [1, 2, 3] } },
            { a: 2, b: { c: [1] }, d: {} },
        ],
        [{ list: [1] }, { list: [1, 2, 3] }],
        [[1], "text"],
    ])("turns %o back from %o", (first, second) => {
        const patch = diffObjects({ first, second });

        expect(revertObjectPatch<unknown>({ object: second, patch })).toEqual(
            first,
        );
    });

    it("leaves a class instance unchanged", () => {
        class User {
            name = "Bob";
        }
        const object = new User();

        expect(
            revertObjectPatch({
                object,
                patch: [
                    {
                        path: ["name"],
                        kind: "changed",
                        before: "Ann",
                        after: "Bob",
                    },
                ],
            }),
        ).toBe(object);
    });
});
