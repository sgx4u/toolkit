import { describe, expect, it } from "vitest";
import { diffArraysByKey } from "./diff-arrays-by-key.js";

type Row = { id: number; name: string };

describe("diffArraysByKey", () => {
    it("sorts items into added, removed, updated and moved", () => {
        const diff = diffArraysByKey({
            first: [
                { id: 1, name: "kept" },
                { id: 2, name: "moved" },
                { id: 3, name: "old" },
                { id: 4, name: "gone" },
            ],
            second: [
                { id: 5, name: "new" },
                { id: 1, name: "kept" },
                { id: 3, name: "new name" },
                { id: 2, name: "moved" },
            ],
            by: "id",
            equals: byName,
        });

        expect(diff).toEqual({
            added: [{ id: 5, name: "new" }],
            removed: [{ id: 4, name: "gone" }],
            updated: [
                {
                    previous: { id: 3, name: "old" },
                    next: { id: 3, name: "new name" },
                },
            ],
            moved: [
                { item: { id: 1, name: "kept" }, from: 0, to: 1 },
                { item: { id: 2, name: "moved" }, from: 1, to: 3 },
            ],
            unchanged: [],
        });
    });

    it("reports an equal item at the same index as unchanged", () => {
        expect(
            diffArraysByKey({
                first: [{ id: 1, name: "a" }],
                second: [{ id: 1, name: "a" }],
                by: "id",
                equals: byName,
            }),
        ).toEqual({
            added: [],
            removed: [],
            updated: [],
            moved: [],
            unchanged: [{ id: 1, name: "a" }],
        });
    });

    it("reports a changed item as updated only, even when it moved", () => {
        const diff = diffArraysByKey({
            first: [
                { id: 1, name: "a" },
                { id: 2, name: "b" },
            ],
            second: [
                { id: 2, name: "B" },
                { id: 1, name: "a" },
            ],
            by: "id",
            equals: byName,
        });

        expect(diff.updated).toEqual([
            { previous: { id: 2, name: "b" }, next: { id: 2, name: "B" } },
        ]);
        expect(diff.moved).toEqual([
            { item: { id: 1, name: "a" }, from: 0, to: 1 },
        ]);
    });

    it("compares items by SameValueZero when equals is omitted", () => {
        const shared = { id: 1, name: "a" };
        const diff = diffArraysByKey({
            first: [shared, { id: 2, name: "b" }],
            second: [shared, { id: 2, name: "b" }],
            by: "id",
        });

        expect(diff.unchanged).toEqual([shared]);
        expect(diff.updated).toEqual([
            {
                previous: { id: 2, name: "b" },
                next: { id: 2, name: "b" },
            },
        ]);
    });

    it("passes the item of first as left and the item of second as right", () => {
        const first = [{ id: 1, name: "a" }];
        const second = [{ id: 1, name: "b" }];
        diffArraysByKey({
            first,
            second,
            by: "id",
            equals: ({ left, right }) => {
                expect(left).toBe(first[0]);
                expect(right).toBe(second[0]);
                return true;
            },
        });
        expect.assertions(2);
    });

    it("accepts a function key with the item, index and array", () => {
        const first = [{ id: 1, name: "a" }];
        const second = [{ id: 1, name: "a" }];
        const seen: [number, readonly Row[]][] = [];
        const diff = diffArraysByKey({
            first,
            second,
            by: (item, index, array) => {
                seen.push([index, array]);
                return item.id;
            },
            equals: byName,
        });

        expect(diff.unchanged).toHaveLength(1);
        expect(seen).toEqual([
            [0, first],
            [0, second],
        ]);
    });

    it("matches keys by SameValueZero, so NaN matches NaN", () => {
        const diff = diffArraysByKey({
            first: [{ id: Number.NaN, name: "a" }],
            second: [{ id: Number.NaN, name: "a" }],
            by: "id",
            equals: byName,
        });

        expect(diff.unchanged).toHaveLength(1);
    });

    it("reads a dotted string as one property name", () => {
        const diff = diffArraysByKey({
            first: [{ "a.b": 1 }],
            second: [{ "a.b": 2 }],
            by: "a.b",
        });

        expect(diff.added).toEqual([{ "a.b": 2 }]);
        expect(diff.removed).toEqual([{ "a.b": 1 }]);
    });

    it("treats a later duplicate key as extra added or removed", () => {
        const diff = diffArraysByKey({
            first: [
                { id: 1, name: "a" },
                { id: 1, name: "a2" },
            ],
            second: [
                { id: 1, name: "a" },
                { id: 1, name: "a3" },
                { id: 2, name: "b" },
            ],
            by: "id",
            equals: byName,
        });

        expect(diff).toEqual({
            added: [
                { id: 1, name: "a3" },
                { id: 2, name: "b" },
            ],
            removed: [{ id: 1, name: "a2" }],
            updated: [],
            moved: [],
            unchanged: [{ id: 1, name: "a" }],
        });
    });

    it("uses the index of the first occurrence of a key", () => {
        const diff = diffArraysByKey({
            first: [{ id: 0 }, { id: 1 }, { id: 1 }],
            second: [{ id: 1 }, { id: 0 }],
            by: "id",
            equals: ({ left, right }) => left.id === right.id,
        });

        expect(diff.moved).toEqual([
            { item: { id: 1 }, from: 1, to: 0 },
            { item: { id: 0 }, from: 0, to: 1 },
        ]);
        expect(diff.removed).toEqual([{ id: 1 }]);
    });

    it("handles empty arrays", () => {
        const empty = {
            added: [],
            removed: [],
            updated: [],
            moved: [],
            unchanged: [],
        };

        expect(diffArraysByKey({ first: [], second: [], by: "id" })).toEqual(
            empty,
        );
        expect(
            diffArraysByKey({ first: [], second: [{ id: 1 }], by: "id" }).added,
        ).toEqual([{ id: 1 }]);
        expect(
            diffArraysByKey({ first: [{ id: 1 }], second: [], by: "id" })
                .removed,
        ).toEqual([{ id: 1 }]);
    });

    it("does not mutate the inputs", () => {
        const first = [{ id: 1, name: "a" }];
        const second = [{ id: 2, name: "b" }];
        diffArraysByKey({ first, second, by: "id" });

        expect(first).toEqual([{ id: 1, name: "a" }]);
        expect(second).toEqual([{ id: 2, name: "b" }]);
    });
});

/** Treats two rows as equal when their names match. */
function byName({ left, right }: { left: Row; right: Row }): boolean {
    return left.name === right.name;
}
