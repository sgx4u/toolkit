import { describe, expect, it } from "vitest";
import type { DeclarationNodeFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { formatSignature } from "./format-signature.js";

function format(
    facts: Partial<DeclarationNodeFactType>,
    isShort = false,
): string {
    const node = { kind: "function", ...facts } as DeclarationNodeFactType;
    return formatSignature({ node, name: "item", isShort });
}

describe("formatSignature", () => {
    it.each<[Partial<DeclarationNodeFactType>, string]>([
        [{ params: [], returns: "void" }, "item(): void"],
        [
            {
                params: [
                    { name: "a", type: "string" },
                    { name: "b", type: "number", optional: true },
                    { name: "c", type: "string[]", rest: true },
                ],
                returns: "number",
            },
            "item(a: string, b?: number, ...c: string[]): number",
        ],
        [
            {
                generics: [
                    { name: "T", constraint: "object", default: "Cart" },
                    { name: "U" },
                ],
                params: [],
            },
            "item<T extends object = Cart, U>()",
        ],
        [{ kind: "const", type: "number" }, "item: number"],
        [{ kind: "const" }, "item"],
        [{ kind: "type" }, "item"],
        [{ kind: "class" }, "item"],
        [
            {
                kind: "react-component",
                props: [
                    { name: "title", type: "string" },
                    { name: "isOpen", type: "boolean", optional: true },
                ],
                returns: "Element",
            },
            "item(props: { title: string; isOpen?: boolean }): Element",
        ],
        [{ kind: "react-component", props: [] }, "item(props: {})"],
        [{ kind: "react-component", returns: "Element" }, "item(): Element"],
        [{ kind: "next-page", returns: "null" }, "item(): null"],
        [{ kind: "next-layout", returns: "Element" }, "item(): Element"],
        [{ kind: "next-page" }, "item"],
        [
            { kind: "method", accessor: "get", returns: "number" },
            "get item: number",
        ],
        [
            {
                kind: "method",
                accessor: "set",
                params: [{ name: "value", type: "number" }],
            },
            "set item(value: number)",
        ],
        [
            {
                kind: "method",
                accessor: "get-set",
                params: [{ name: "value", type: "number" }],
                returns: "number",
            },
            "get set item: number",
        ],
        [
            {
                kind: "method",
                visibility: "private",
                static: true,
                params: [],
            },
            "private static item()",
        ],
    ])("writes %j", (facts, expected) => {
        expect(format(facts)).toBe(expected);
    });

    it("shortens a long type and a long signature only with isShort", () => {
        const long = "a".repeat(100);
        const facts = { params: [{ name: "a", type: long }] };

        expect(format(facts)).toBe(`item(a: ${long})`);
        expect(format(facts, true)).toBe(`item(a: ${"a".repeat(59)}…)`);

        const many = {
            params: Array.from({ length: 30 }, (_, index) => ({
                name: `value${index}`,
                type: "string",
            })),
        };
        expect(format(many, true)).toHaveLength(160);
        expect(format(many, true).endsWith("…")).toBe(true);
    });

    it("does not split a character in two", () => {
        const facts = { kind: "const" as const, type: "😀".repeat(80) };

        expect(format(facts, true)).toBe(`item: ${"😀".repeat(59)}…`);
    });
});
