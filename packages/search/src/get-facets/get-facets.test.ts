import { describe, expect, it } from "vitest";
import { getFacets } from "./get-facets.js";
import type { GetFacetsResultType } from "./get-facets.type.js";

type ProductType = {
    id: number;
    brand?: string | null;
    color: string;
    size?: number;
    tags?: string[];
    inStock: boolean;
};

const products: ProductType[] = [
    { id: 1, brand: "Zenith", color: "red", size: 40, inStock: true },
    { id: 2, brand: "Acme", color: "red", size: 41, inStock: false },
    { id: 3, brand: "Acme", color: "blue", size: 41, inStock: true },
    { id: 4, brand: "Acme", color: "red", size: 42, inStock: true },
];

const facets = [
    { name: "brand", by: "brand" },
    { name: "color", by: "color" },
] as const;

/** The values of one facet as `[value, count, isSelected]`. */
function listValues<Item, Name extends string>(
    result: GetFacetsResultType<Item, Name>,
    name: Name,
): [string | number, number, boolean][] {
    const facet = result.facets.find((entry) => entry.name === name)!;

    return facet.values.map((entry) => [
        entry.value,
        entry.count,
        entry.isSelected,
    ]);
}

describe("getFacets", () => {
    it("counts every value when nothing is selected, highest first", () => {
        const result = getFacets({ items: products, facets });

        expect(result.items).toEqual(products);
        expect(result.items).not.toBe(products);
        expect(result.items[0]).toBe(products[0]);
        expect(result.facets.map((facet) => facet.name)).toEqual([
            "brand",
            "color",
        ]);
        expect(listValues(result, "brand")).toEqual([
            ["Acme", 3, false],
            ["Zenith", 1, false],
        ]);
    });

    it("counts a facet under the selections of the other facets only", () => {
        const result = getFacets({
            items: products,
            facets,
            selected: { brand: ["Acme"], color: ["red"] },
        });

        expect(result.items.map((item) => item.id)).toEqual([2, 4]);
        expect(listValues(result, "brand")).toEqual([
            ["Acme", 2, true],
            ["Zenith", 1, false],
        ]);
        expect(listValues(result, "color")).toEqual([
            ["red", 2, true],
            ["blue", 1, false],
        ]);
    });

    it("takes the values of one facet as alternatives", () => {
        const result = getFacets({
            items: products,
            facets,
            selected: { brand: ["Zenith", "Acme"], color: [] },
        });

        expect(result.items).toHaveLength(4);
    });

    it("leaves out an unselected value that would show nothing", () => {
        const result = getFacets({
            items: products,
            facets,
            selected: { color: ["blue"] },
        });

        expect(listValues(result, "brand")).toEqual([["Acme", 1, false]]);
    });

    it("keeps a selected value that would show nothing", () => {
        const result = getFacets({
            items: products,
            facets,
            selected: { brand: ["Gone", "Zenith"], color: ["blue"] },
        });

        expect(result.items).toEqual([]);
        expect(listValues(result, "brand")).toEqual([
            ["Acme", 1, false],
            ["Zenith", 0, true],
            ["Gone", 0, true],
        ]);
    });

    it("keeps ties in the order the values are first seen", () => {
        const result = getFacets({
            items: ["b", "c", "a"],
            facets: [{ name: "letter", by: (letter) => letter }],
        });

        expect(listValues(result, "letter").map(([value]) => value)).toEqual([
            "b",
            "c",
            "a",
        ]);
    });

    it("counts an item once for each different value of a list", () => {
        const result = getFacets({
            items: [
                { tags: ["bug", "bug", "ui"] },
                { tags: ["ui"] },
                { tags: [] },
            ],
            facets: [{ name: "tag", by: "tags" }],
        });

        expect(listValues(result, "tag")).toEqual([
            ["ui", 2, false],
            ["bug", 1, false],
        ]);
    });

    it("gives no value for null, undefined and an empty list", () => {
        const items = [{ brand: null }, { brand: undefined }, {}];
        const result = getFacets({
            items: items as ProductType[],
            facets: [facets[0]],
        });

        expect(listValues(result, "brand")).toEqual([]);
        expect(result.items).toHaveLength(3);
    });

    it("compares values as text and keeps the first form", () => {
        const result = getFacets({
            items: [{ size: 41 }, { size: "41" }, { size: 40 }],
            facets: [{ name: "size", by: "size" }],
            selected: { size: ["41"] },
        });

        expect(result.items).toEqual([{ size: 41 }, { size: "41" }]);
        expect(listValues(result, "size")).toEqual([
            [41, 2, true],
            [40, 1, false],
        ]);
    });

    it("compares case and spaces exactly", () => {
        const result = getFacets({
            items: products,
            facets,
            selected: { brand: ["acme"] },
        });

        expect(result.items).toEqual([]);
    });

    it("lists a selected value once however often it is selected", () => {
        const result = getFacets({
            items: [],
            facets: [{ name: "size", by: String }],
            selected: { size: [1, "1"] },
        });

        expect(listValues(result, "size")).toEqual([[1, 0, true]]);
    });

    it("does not count a property of another type", () => {
        const byName = getFacets({
            items: products,
            facets: [{ name: "stock", by: "inStock" }],
        });
        const byFunction = getFacets({
            items: products,
            facets: [{ name: "stock", by: (item) => String(item.inStock) }],
        });

        expect(listValues(byName, "stock")).toEqual([]);
        expect(listValues(byFunction, "stock")).toEqual([
            ["true", 3, false],
            ["false", 1, false],
        ]);
    });

    it("ignores a selection for a name that is not a facet", () => {
        const fromUrl: Record<string, string[]> = { material: ["wood"] };
        const result = getFacets({
            items: products,
            facets,
            selected: fromUrl,
        });

        expect(result.items).toHaveLength(4);
        expect(result.facets).toHaveLength(2);
    });

    it("reads any facet name", () => {
        const result = getFacets({
            items: ["a"],
            facets: [
                { name: "__proto__", by: (item) => item },
                { name: "constructor", by: (item) => item },
            ],
        });
        const selected: Record<string, string[]> = {};
        const withSelected = getFacets({
            items: ["a"],
            facets: [{ name: "toString" as string, by: (item) => item }],
            selected,
        });

        expect(withSelected.items).toEqual(["a"]);
        expect(result.items).toEqual(["a"]);
        expect(listValues(result, "__proto__")).toEqual([["a", 1, false]]);
    });

    it("calls the function of a facet once for each item", () => {
        const seen: number[] = [];
        getFacets({
            items: [1, 2],
            facets: [
                {
                    name: "a",
                    by: (item) => {
                        seen.push(item);
                        return "x";
                    },
                },
            ],
            selected: { a: ["v"] },
        });

        expect(seen).toEqual([1, 2]);
    });

    it("returns the items when there is no facet", () => {
        expect(getFacets({ items: products, facets: [] })).toEqual({
            items: products,
            facets: [],
        });
    });
});
