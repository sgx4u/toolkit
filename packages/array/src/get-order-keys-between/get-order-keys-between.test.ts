import { describe, expect, it } from "vitest";
import { getOrderKeysBetween } from "./get-order-keys-between.js";
import { getOrderKeyBetween } from "../get-order-key-between/get-order-key-between.js";

/** Whether the keys and their bounds are in strictly ascending order. */
function isAscending(keys: readonly (string | undefined)[]): boolean {
    const known = keys.filter((key) => key !== undefined);

    return known.every((key, index) => {
        const previous = known[index - 1];

        return previous === undefined || previous < key;
    });
}

describe("getOrderKeysBetween", () => {
    it("gives a new list its keys", () => {
        expect(getOrderKeysBetween({ count: 3 })).toEqual(["a0", "a1", "a2"]);
    });

    it("spreads keys between two neighbours", () => {
        expect(
            getOrderKeysBetween({ before: "a0", after: "a1", count: 3 }),
        ).toEqual(["a0G", "a0V", "a0l"]);
    });

    it("appends and prepends in ascending order", () => {
        expect(getOrderKeysBetween({ before: "a0", count: 2 })).toEqual([
            "a1",
            "a2",
        ]);
        expect(getOrderKeysBetween({ after: "a0", count: 2 })).toEqual([
            "Zy",
            "Zz",
        ]);
    });

    it.each([
        [undefined, undefined],
        ["a0", undefined],
        [undefined, "a0"],
        ["a0", "a1"],
        ["a0", "a0V"],
        ["Zz", "b00"],
        ["a0", "a01"],
        [`A${"0".repeat(25)}1`, `A${"0".repeat(25)}2`],
    ])(
        "keeps 500 keys between %s and %s strictly ascending",
        (before, after) => {
            const keys = getOrderKeysBetween({
                count: 500,
                ...(before !== undefined && { before }),
                ...(after !== undefined && { after }),
            });

            expect(keys).toHaveLength(500);
            expect(isAscending([before, ...keys, after])).toBe(true);
        },
    );

    it("stays short where repeated single inserts grow", () => {
        const keys = getOrderKeysBetween({
            before: "a0",
            after: "a1",
            count: 1000,
        });
        let single = "a0";
        for (let step = 0; step < 1000; step += 1) {
            single = getOrderKeyBetween({ before: single, after: "a1" });
        }

        expect(Math.max(...keys.map((key) => key.length))).toBeLessThan(6);
        expect(single.length).toBeGreaterThan(50);
    });

    it("makes keys getOrderKeyBetween accepts", () => {
        const [first, second] = getOrderKeysBetween({ count: 2 }) as [
            string,
            string,
        ];
        const middle = getOrderKeyBetween({ before: first, after: second });

        expect(isAscending([first, middle, second])).toBe(true);
    });

    it("returns no keys for a count of 0", () => {
        expect(getOrderKeysBetween({ count: 0 })).toEqual([]);
        expect(
            getOrderKeysBetween({ before: "a0", after: "a1", count: 0 }),
        ).toEqual([]);
    });

    it.each([-1, 1.5, Number.NaN])("throws for a count of %s", (count) => {
        expect(() => getOrderKeysBetween({ count })).toThrow(
            new RangeError(
                `getOrderKeysBetween: count must be a non-negative integer, received ${count}`,
            ),
        );
    });

    it("throws for more than 1,000,000 keys", () => {
        expect(() => getOrderKeysBetween({ count: 1_000_001 })).toThrow(
            new RangeError(
                "getOrderKeysBetween: the call would create more than 1000000 items",
            ),
        );
    });

    it("throws for a wrong bound, whatever the count", () => {
        expect(() => getOrderKeysBetween({ before: "!", count: 0 })).toThrow(
            new RangeError(
                "getOrderKeysBetween: before must be a key made by getOrderKeyBetween, received !",
            ),
        );
        expect(() =>
            getOrderKeysBetween({ before: "a1", after: "a0", count: 1 }),
        ).toThrow(
            new RangeError(
                "getOrderKeysBetween: before must be less than after, received a1",
            ),
        );
    });
});
