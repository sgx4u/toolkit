import { describe, expect, it } from "vitest";
import { upsertByKey } from "./upsert-by-key.js";

describe("upsertByKey", () => {
    it("replaces a match in place and appends a new key", () => {
        expect(
            upsertByKey({
                array: [
                    { id: 1, name: "Ann" },
                    { id: 2, name: "Bo" },
                ],
                items: [
                    { id: 2, name: "Bea" },
                    { id: 3, name: "Cy" },
                ],
                by: "id",
            }),
        ).toEqual([
            { id: 1, name: "Ann" },
            { id: 2, name: "Bea" },
            { id: 3, name: "Cy" },
        ]);
    });

    it("replaces only the first item of a repeated key in the array", () => {
        expect(
            upsertByKey({
                array: [
                    { id: 1, n: 1 },
                    { id: 1, n: 2 },
                ],
                items: [{ id: 1, n: 9 }],
                by: "id",
            }),
        ).toEqual([
            { id: 1, n: 9 },
            { id: 1, n: 2 },
        ]);
    });

    it("applies later incoming items with the same key to the earlier result", () => {
        expect(
            upsertByKey({
                array: [{ id: 1, n: 1 }],
                items: [
                    { id: 1, n: 2 },
                    { id: 1, n: 3 },
                ],
                by: "id",
            }),
        ).toEqual([{ id: 1, n: 3 }]);
    });

    it("merges a match with the callback", () => {
        expect(
            upsertByKey({
                array: [{ id: 1, n: 1 }],
                items: [{ id: 1, n: 4 }],
                by: "id",
                merge: (existing, incoming) => ({
                    id: existing.id,
                    n: existing.n + incoming.n,
                }),
            }),
        ).toEqual([{ id: 1, n: 5 }]);
    });

    it("returns a copy of the array when items is empty", () => {
        const array = [{ id: 1 }];
        const result = upsertByKey({ array, items: [], by: "id" });

        expect(result).toEqual(array);
        expect(result).not.toBe(array);
    });

    it("does not mutate the inputs", () => {
        const array = [{ id: 1, n: 1 }];
        const items = [{ id: 1, n: 2 }];
        upsertByKey({ array, items, by: "id" });

        expect(array).toEqual([{ id: 1, n: 1 }]);
        expect(items).toEqual([{ id: 1, n: 2 }]);
    });
});
