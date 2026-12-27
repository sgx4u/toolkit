import { describe, expect, it, vi } from "vitest";
import { joinByKey } from "./join-by-key.js";

const left = [
    { id: 1, name: "Ann" },
    { id: 2, name: "Bo" },
    { id: 1, name: "Ada" },
];
const right = [
    { id: 1, team: "a" },
    { id: 3, team: "c" },
    { id: 1, team: "b" },
];

describe("joinByKey", () => {
    it("returns matching pairs for an inner join", () => {
        expect(joinByKey({ left, right, by: "id" })).toEqual([
            { left: left[0], right: right[0] },
            { left: left[0], right: right[2] },
            { left: left[2], right: right[0] },
            { left: left[2], right: right[2] },
        ]);
    });

    it("keeps unmatched left items on a left join", () => {
        expect(
            joinByKey({ left, right, by: "id", kind: "left" }).map((pair) => [
                pair.left.name,
                pair.right?.team,
            ]),
        ).toEqual([
            ["Ann", "a"],
            ["Ann", "b"],
            ["Bo", undefined],
            ["Ada", "a"],
            ["Ada", "b"],
        ]);
    });

    it("keeps unmatched right items on a right join", () => {
        expect(
            joinByKey({ left, right, by: "id", kind: "right" }).map((pair) => [
                pair.left?.name,
                pair.right.team,
            ]),
        ).toEqual([
            ["Ann", "a"],
            ["Ann", "b"],
            ["Ada", "a"],
            ["Ada", "b"],
            [undefined, "c"],
        ]);
    });

    it("keeps unmatched items of both sides on a full join", () => {
        expect(
            joinByKey({ left, right, by: "id", kind: "full" }).map((pair) => [
                pair.left?.name,
                pair.right?.team,
            ]),
        ).toEqual([
            ["Ann", "a"],
            ["Ann", "b"],
            ["Bo", undefined],
            ["Ada", "a"],
            ["Ada", "b"],
            [undefined, "c"],
        ]);
    });

    it("reads a key per side", () => {
        expect(
            joinByKey({
                left: [{ userId: 1 }],
                right: [{ id: 1, team: "a" }],
                leftBy: "userId",
                rightBy: "id",
            }),
        ).toEqual([{ left: { userId: 1 }, right: { id: 1, team: "a" } }]);
    });

    it("returns an empty array when either side is empty on an inner join", () => {
        expect(joinByKey({ left: [], right, by: "id" })).toEqual([]);
        expect(joinByKey({ left, right: [], by: "id" })).toEqual([]);
    });

    it("keeps the non-empty side of a left or right join", () => {
        expect(joinByKey({ left, right: [], by: "id", kind: "left" })).toEqual(
            left.map((item) => ({ left: item, right: undefined })),
        );
        expect(joinByKey({ left: [], right, by: "id", kind: "right" })).toEqual(
            right.map((item) => ({ left: undefined, right: item })),
        );
    });

    it("throws when the join would create more than 1,000,000 pairs", () => {
        const manyLeft = Array.from({ length: 1001 }, () => ({ id: 1 }));
        const manyRight = Array.from({ length: 1000 }, () => ({ id: 1 }));

        expect(() =>
            joinByKey({ left: manyLeft, right: manyRight, by: "id" }),
        ).toThrow("joinByKey: the call would create more than 1000000 items");
        expect(
            joinByKey({ left: manyLeft.slice(1), right: manyRight, by: "id" }),
        ).toHaveLength(1_000_000);
    });

    it.each([undefined, null])(
        "matches nothing to an item whose key is %s",
        (email) => {
            const input = {
                left: [{ email }, { email: "a" }],
                right: [{ email }, { email: "a" }],
                by: "email",
            };
            const pair = { left: { email: "a" }, right: { email: "a" } };
            const onlyLeft = { left: { email }, right: undefined };
            const onlyRight = { left: undefined, right: { email } };

            expect(joinByKey(input)).toEqual([pair]);
            expect(joinByKey({ ...input, kind: "left" })).toEqual([
                onlyLeft,
                pair,
            ]);
            expect(joinByKey({ ...input, kind: "right" })).toEqual([
                pair,
                onlyRight,
            ]);
            expect(joinByKey({ ...input, kind: "full" })).toEqual([
                onlyLeft,
                pair,
                onlyRight,
            ]);
        },
    );

    it("reads the key of each item once", () => {
        const readLeft = vi.fn((item: number) => item);
        const readRight = vi.fn((item: number) => item);
        joinByKey({
            left: [1, 2],
            right: [2, 3],
            leftBy: readLeft,
            rightBy: readRight,
            kind: "full",
        });

        expect(readLeft).toHaveBeenCalledTimes(2);
        expect(readRight).toHaveBeenCalledTimes(2);
    });

    it("does not mutate the inputs", () => {
        const leftCopy = structuredClone(left);
        const rightCopy = structuredClone(right);
        joinByKey({ left, right, by: "id", kind: "full" });

        expect(left).toEqual(leftCopy);
        expect(right).toEqual(rightCopy);
    });

    it.each(["right", "full"] as const)(
        "counts the unmatched right items of a %s join",
        (kind) => {
            expect(() =>
                joinByKey({
                    left: [-1],
                    right: Array.from({ length: 1_000_001 }, (_, id) => id),
                    by: (id) => id,
                    kind,
                }),
            ).toThrow(
                "joinByKey: the call would create more than 1000000 items",
            );
        },
    );
});
