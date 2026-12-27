import { describe, expect, it } from "vitest";
import { sortTopologically } from "./sort-topologically.js";

type Node = { id: string; needs: string[] };

/** Reads ids of items. */
function ids(items: readonly Node[]): string[] {
    return items.map((item) => item.id);
}

describe("sortTopologically", () => {
    it("places each item after the items it depends on", () => {
        const array: Node[] = [
            { id: "app", needs: ["ui", "lib"] },
            { id: "ui", needs: ["lib"] },
            { id: "lib", needs: [] },
        ];
        const result = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(ids(result.sorted)).toEqual(["lib", "ui", "app"]);
        expect(result.cycles).toEqual([]);
    });

    it("keeps input order among items that are ready together", () => {
        const array: Node[] = [
            { id: "c", needs: [] },
            { id: "b", needs: ["a"] },
            { id: "a", needs: [] },
        ];

        expect(
            ids(
                sortTopologically({
                    array,
                    by: "id",
                    dependsOn: (item) => item.needs,
                }).sorted,
            ),
        ).toEqual(["c", "a", "b"]);
    });

    it("takes the earliest ready item each time, as a plain search does", () => {
        // A pseudo-random graph without cycles: an item needs only higher numbers.
        const size = 300;
        const array: Node[] = Array.from({ length: size }, (_, index) => ({
            id: String(index),
            needs: [index * 7 + 13, index * 31 + 5]
                .map((value) => index + 1 + (value % 40))
                .filter((need) => need < size && (index + need) % 3 !== 0)
                .map(String),
        }));
        const expected: string[] = [];
        while (expected.length < size) {
            const next = array.find(
                ({ id, needs }) =>
                    !expected.includes(id) &&
                    needs.every((need) => expected.includes(need)),
            );
            expected.push((next as Node).id);
        }

        const { sorted } = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(ids(sorted)).toEqual(expected);
    });

    it("ignores a dependency key that no item has", () => {
        const array: Node[] = [
            { id: "a", needs: ["missing"] },
            { id: "b", needs: ["a"] },
        ];

        expect(
            ids(
                sortTopologically({
                    array,
                    by: "id",
                    dependsOn: (item) => item.needs,
                }).sorted,
            ),
        ).toEqual(["a", "b"]);
    });

    it("lists a cycle and still orders items around it", () => {
        const array: Node[] = [
            { id: "before", needs: [] },
            { id: "a", needs: ["b"] },
            { id: "b", needs: ["a"] },
            { id: "after", needs: ["a"] },
        ];
        const result = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(ids(result.sorted)).toEqual(["before", "a", "b", "after"]);
        expect(result.cycles.map(ids)).toEqual([["a", "b"]]);
    });

    it("treats an item that depends on itself as a cycle", () => {
        const array: Node[] = [{ id: "a", needs: ["a"] }];
        const result = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(ids(result.sorted)).toEqual(["a"]);
        expect(result.cycles.map(ids)).toEqual([["a"]]);
    });

    it("returns empty lists for an empty array", () => {
        expect(
            sortTopologically({
                array: [],
                by: "id",
                dependsOn: () => [],
            }),
        ).toEqual({ sorted: [], cycles: [] });
    });

    it("names the first item when two items share a key", () => {
        const array = [
            { id: "a", n: 1, needs: [] as string[] },
            { id: "a", n: 2, needs: [] as string[] },
            { id: "b", n: 3, needs: ["a"] },
        ];
        const result = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(result.sorted.map((item) => item.n)).toEqual([1, 2, 3]);
    });

    it("orders a chain of 100,000 items without overflowing the stack", () => {
        const array = Array.from({ length: 100_000 }, (_, id) => ({
            id,
            needs: id === 0 ? [] : [id - 1],
        }));
        const result = sortTopologically({
            array: array.slice().reverse(),
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(result.sorted).toHaveLength(100_000);
        expect(result.sorted[0]?.id).toBe(0);
        expect(result.sorted[99_999]?.id).toBe(99_999);
        expect(result.cycles).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array: Node[] = [
            { id: "b", needs: ["a"] },
            { id: "a", needs: [] },
        ];
        const copy = structuredClone(array);
        sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(array).toEqual(copy);
    });

    it("lists independent cycles in the order they appear in sorted", () => {
        const array: Node[] = [
            { id: "x", needs: ["y"] },
            { id: "p", needs: ["q"] },
            { id: "y", needs: ["x"] },
            { id: "q", needs: ["p"] },
        ];
        const { sorted, cycles } = sortTopologically({
            array,
            by: "id",
            dependsOn: (item) => item.needs,
        });

        expect(cycles).toHaveLength(2);
        expect(cycles.flat()).toEqual(sorted);
    });
});
