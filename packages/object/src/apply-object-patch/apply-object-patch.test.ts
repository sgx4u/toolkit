import { describe, expect, it } from "vitest";
import { diffObjects } from "../diff-objects/diff-objects.js";
import { revertObjectPatch } from "../revert-object-patch/revert-object-patch.js";
import { applyObjectPatch } from "./apply-object-patch.js";

describe("applyObjectPatch", () => {
    it.each([
        [
            { a: 1, b: { c: [1, 2, 3] } },
            { a: 2, b: { c: [1] }, d: {} },
        ],
        [{ list: [1] }, { list: [1, 2, { x: 3 }] }],
        [{ "a.b": 1, 7: 2 }, { "a.b": 2 }],
        [1, { a: 1 }],
    ])("turns %o into %o", (first, second) => {
        const patch = diffObjects({ first, second });

        expect(applyObjectPatch<unknown>({ object: first, patch })).toEqual(
            second,
        );
    });

    it("removes the empty slots at the end of an array", () => {
        const first = { rows: new Array<number>(3) };
        first.rows[0] = 1;
        const second = { rows: [1] };
        const patch = diffObjects({ first, second });

        expect(applyObjectPatch({ object: first, patch })).toStrictEqual(
            second,
        );
    });

    it("leaves the input alone", () => {
        const object = Object.freeze({ a: 1 });

        expect(applyObjectPatch({ object, patch: [] })).toBe(object);
        expect(
            applyObjectPatch({
                object,
                patch: [{ path: ["__proto__", "x"], kind: "added", after: 1 }],
            }),
        ).toBe(object);
    });

    it("applies several changes to one copy and changes no input", () => {
        const added = { n: 1 };
        const object = { a: { list: [1, 2, 3], x: 1 } };
        const result = applyObjectPatch({
            object,
            patch: [
                { path: ["a", "list", 2], kind: "removed" },
                { path: ["a", "list", 0], kind: "removed" },
                { path: ["a", "x"], kind: "removed" },
                { path: ["b"], kind: "added", after: added },
                { path: ["b", "n"], kind: "changed", after: 2 },
                { path: ["no", "path"], kind: "removed" },
            ],
        });

        expect(result).toStrictEqual({ a: { list: [2] }, b: { n: 2 } });
        expect(object).toStrictEqual({ a: { list: [1, 2, 3], x: 1 } });
        expect(added).toStrictEqual({ n: 1 });
    });

    it("leaves a class instance unchanged", () => {
        class User {
            name = "Ann";
        }
        const object = new User();

        expect(
            applyObjectPatch({
                object,
                patch: [{ path: ["name"], kind: "removed" }],
            }),
        ).toBe(object);
    });

    it("applies and reverts every change of an array above the index limit", () => {
        const first = Array.from({ length: 100_010 }, (_, index) => ({
            n: index,
        }));
        const second = first.slice();
        second[100_002] = { n: -1 };
        second[100_009] = { n: -2 };
        const patch = diffObjects({ first, second });

        expect(patch).toHaveLength(2);
        expect(applyObjectPatch({ object: first, patch })).toEqual(second);
        expect(revertObjectPatch({ object: second, patch })).toEqual(first);

        const shorter = second.slice(0, 100_003);
        expect(
            applyObjectPatch({
                object: first,
                patch: diffObjects({ first, second: shorter }),
            }),
        ).toEqual(shorter);
    });
});
